
import { Types } from "mongoose";
import { connectDB, withTransaction } from "../../lib/finance/db";
import { ChamaCycleMember } from "../../models/finance/chama/ChamaCycleMember";
import { ChamaSchedule } from "../../models/finance/chama/ChamaSchedule";
import { ChamaContribution } from "../../models/finance/chama/ChamaContribution";
import { FinancialObligation } from "../../models/finance/FinancialObligation";

export const ChamaContributionService = {
  /**
   * Record a confirmed contribution (called from M-Pesa C2B callback handler).
   */
  async recordConfirmedContribution(input: {
    organizationId: string;
    cycleId: string;
    userId: string;
    amountMinor: number;
    paymentMethod: "mpesa" | "wallet" | "bank";
    paymentReference: string;
    transactionId?: string;
    paidAt?: Date;
  }) {
    await connectDB();

    return withTransaction(async (session) => {
      // Find the cycle member for this user
      const cycleMember = await ChamaCycleMember.findOne({
        cycleId: input.cycleId,
        userId: input.userId,
        organizationId: input.organizationId,
      }).session(session);

      if (!cycleMember) throw new Error("User not part of this cycle");

      // Find earliest unpaid schedule for this member
      const schedule = await ChamaSchedule.findOne({
        cycleId: input.cycleId,
        userId: input.userId,
        status: { $in: ["upcoming", "due", "overdue", "partially_paid"] },
      })
        .sort({ dueDate: 1 })
        .session(session);

      // Create contribution
      const [contribution] = await ChamaContribution.create(
        [
          {
            organizationId: new Types.ObjectId(input.organizationId),
            groupId: cycleMember.groupId,
            cycleId: cycleMember.cycleId,
            cycleMemberId: cycleMember._id,
            userId: cycleMember.userId,
            scheduleId: schedule?._id,
            amountMinor: input.amountMinor,
            paymentMethod: input.paymentMethod,
            paymentReference: input.paymentReference,
            transactionId: input.transactionId ? new Types.ObjectId(input.transactionId) : undefined,
            status: "confirmed",
            paidAt: input.paidAt ?? new Date(),
          },
        ],
        { session }
      );

      // Update cycle member total
      await ChamaCycleMember.updateOne(
        { _id: cycleMember._id },
        { $inc: { totalContributedMinor: input.amountMinor } },
        { session }
      );

      // Apply to schedule(s) — FIFO allocation
      let remaining = input.amountMinor;
      let cursor = schedule;

      while (remaining > 0 && cursor) {
        const applied = Math.min(remaining, cursor.amountOutstandingMinor);
        const newPaid = cursor.amountPaidMinor + applied;
        const newOutstanding = cursor.amountOutstandingMinor - applied;

        let newStatus: typeof cursor.status = cursor.status;
        if (newOutstanding === 0) {
          newStatus = "paid";
        } else if (newPaid > 0) {
          newStatus = "partially_paid";
        }

        await ChamaSchedule.updateOne(
          { _id: cursor._id },
          {
            $set: {
              amountPaidMinor: newPaid,
              amountOutstandingMinor: newOutstanding,
              status: newStatus,
            },
          },
          { session }
        );

        // Also update obligation
        await FinancialObligation.findOneAndUpdate(
          { sourceType: "chama_schedule", sourceId: cursor._id },
          {
            $inc: { settledAmountMinor: applied },
            $set: {
              status: newOutstanding === 0 ? "settled" : "partially_settled",
            },
          },
          { session }
        );

        remaining -= applied;

        if (remaining > 0) {
          cursor = await ChamaSchedule.findOne({
            cycleId: input.cycleId,
            userId: input.userId,
            dueDate: { $gt: cursor.dueDate },
            status: { $in: ["upcoming", "due", "overdue", "partially_paid"] },
          })
            .sort({ dueDate: 1 })
            .session(session);
        }
      }

      return contribution;
    });
  },

  /**
   * Initiate an unverified (pending) contribution when user triggers M-Pesa payment.
   */
  async createPendingContribution(input: {
    organizationId: string;
    cycleId: string;
    userId: string;
    amountMinor: number;
    paymentReference: string;
  }) {
    await connectDB();
    const cycleMember = await ChamaCycleMember.findOne({
      cycleId: input.cycleId,
      userId: input.userId,
    });
    if (!cycleMember) throw new Error("User not part of this cycle");

    return ChamaContribution.create({
      organizationId: new Types.ObjectId(input.organizationId),
      groupId: cycleMember.groupId,
      cycleId: cycleMember.cycleId,
      cycleMemberId: cycleMember._id,
      userId: cycleMember.userId,
      amountMinor: input.amountMinor,
      paymentMethod: "mpesa",
      paymentReference: input.paymentReference,
      status: "pending",
    });
  },

  async listContributions(organizationId: string, cycleId: string, userId?: string) {
    await connectDB();
    const filter: Record<string, unknown> = { organizationId, cycleId };
    if (userId) filter.userId = userId;
    return ChamaContribution.find(filter).sort({ createdAt: -1 }).lean();
  },
};