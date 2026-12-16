
import { Types } from "mongoose";
import { connectDB } from "../../lib/finance/db";
import { ChamaSchedule } from "../../models/finance/chama/ChamaSchedule";
import { ChamaPayout } from "../../models/finance/chama/ChamaPayout";
import { FinancialObligation } from "../../models/finance/FinancialObligation";

export const ChamaSchedulerService = {
  /**
   * Transition schedules from upcoming → due → overdue based on date.
   * Call periodically (e.g. cron every hour).
   */
  async updateScheduleStatuses() {
    await connectDB();
    const now = new Date();
    const results = { dueUpdated: 0, overdueUpdated: 0 };

    // Upcoming → due
    const dueResult = await ChamaSchedule.updateMany(
      { status: "upcoming", dueDate: { $lte: now } },
      { $set: { status: "due" } }
    );
    results.dueUpdated = dueResult.modifiedCount;

    // Due/partially_paid → overdue (past due date)
    const overdueResult = await ChamaSchedule.updateMany(
      {
        status: { $in: ["due", "partially_paid"] },
        dueDate: { $lt: new Date(now.getTime() - 86400000) }, // 1 day grace
      },
      { $set: { status: "overdue" } }
    );
    results.overdueUpdated = overdueResult.modifiedCount;

    return results;
  },

  /**
   * Mark payouts as eligible when their date arrives.
   */
  async markEligiblePayouts() {
    await connectDB();
    const now = new Date();
    const result = await ChamaPayout.updateMany(
      { status: "scheduled", scheduledDate: { $lte: now } },
      { $set: { status: "eligible" } }
    );
    return result.modifiedCount;
  },

  /**
   * Create FinancialObligation records for due schedules (idempotent by sourceId).
   */
  async syncObligations() {
    await connectDB();
    const schedules = await ChamaSchedule.find({
      status: { $in: ["due", "overdue", "partially_paid"] },
    }).lean();

    for (const s of schedules) {
      await FinancialObligation.findOneAndUpdate(
        { sourceType: "chama_schedule", sourceId: s._id },
        {
          $setOnInsert: {
            organizationId: s.organizationId,
            sourceType: "chama_schedule",
            sourceId: s._id,
            userId: s.userId,
            groupId: s.groupId,
            direction: "inflow",
            amountMinor: s.amountDueMinor,
            settledAmountMinor: s.amountPaidMinor,
            currency: "KES",
            status:
              s.amountPaidMinor === 0
                ? "pending"
                : s.amountPaidMinor >= s.amountDueMinor
                ? "settled"
                : "partially_settled",
            dueDate: s.dueDate,
          },
        },
        { upsert: true }
      );
    }
  },
};