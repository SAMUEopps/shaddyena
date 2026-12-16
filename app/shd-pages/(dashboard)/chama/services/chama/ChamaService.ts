
import { Types } from "mongoose";
import { connectDB, withTransaction } from "../../lib/finance/db";
import { ChamaCycle } from "../../models/finance/chama/ChamaCycle";
import { FinanceGroupMember } from "../../models/finance/FinanceGroupMember";
import { ChamaCycleMember } from "../../models/finance/chama/ChamaCycleMember";
import { ChamaPayout } from "../../models/finance/chama/ChamaPayout";
import { ChamaSchedule } from "../../models/finance/chama/ChamaSchedule";

export const ChamaService = {
  async createCycle(input: {
    organizationId: string;
    groupId: string;
    name: string;
    contributionAmountMinor: number;
    frequency: "daily" | "weekly" | "monthly";
    startDate: Date;
    expectedMembers: number;
    createdBy: string;
  }) {
    await connectDB();

    const cycle = await ChamaCycle.create({
      organizationId: new Types.ObjectId(input.organizationId),
      groupId: new Types.ObjectId(input.groupId),
      name: input.name,
      contributionAmountMinor: input.contributionAmountMinor,
      frequency: input.frequency,
      startDate: input.startDate,
      expectedMembers: input.expectedMembers,
      createdBy: new Types.ObjectId(input.createdBy),
      status: "draft",
    });

    return cycle;
  },

  /**
   * Activate a cycle: snapshot members, assign positions, generate schedules & payouts.
   */
  async activateCycle(organizationId: string, cycleId: string) {
    await connectDB();

    return withTransaction(async (session) => {
      const cycle = await ChamaCycle.findOne({
        _id: cycleId,
        organizationId,
      }).session(session);

      if (!cycle) throw new Error("Cycle not found");
      if (cycle.status !== "draft") throw new Error("Cycle already activated");

      const members = await FinanceGroupMember.find({
        organizationId,
        groupId: cycle.groupId,
        status: "active",
      })
        .session(session)
        .lean();

      if (members.length === 0) {
        throw new Error("No active members in group");
      }

      if (members.length > cycle.expectedMembers) {
        throw new Error(
          `More active members (${members.length}) than expected (${cycle.expectedMembers})`
        );
      }

      // Shuffle for fair rotation
      const shuffled = [...members].sort(() => Math.random() - 0.5);

      // Determine number of rounds
      const rounds = shuffled.length;

      // Compute interval in ms
      const intervalMs =
        cycle.frequency === "daily"
          ? 86400000
          : cycle.frequency === "weekly"
          ? 7 * 86400000
          : 30 * 86400000;

      // Update cycle
      cycle.status = "active";
      cycle.endDate = new Date(cycle.startDate.getTime() + rounds * intervalMs);
      await cycle.save({ session });

      // Create cycle members + schedules + payouts
      for (let i = 0; i < shuffled.length; i++) {
        const member = shuffled[i];

        // Payout position: 1-indexed, member i gets payout at end of round i+1
        const payoutPosition = i + 1;
        const scheduledPayoutDate = new Date(
          cycle.startDate.getTime() + payoutPosition * intervalMs
        );

        const cycleMember = await ChamaCycleMember.create(
          [
            {
              organizationId: cycle.organizationId,
              groupId: cycle.groupId,
              cycleId: cycle._id,
              userId: member.userId,
              contributionAmountMinor: cycle.contributionAmountMinor,
              payoutPosition,
              scheduledPayoutDate,
              status: "active",
            },
          ],
          { session }
        ).then((r) => r[0]);

        // Create payout record
        await ChamaPayout.create(
          [
            {
              organizationId: cycle.organizationId,
              groupId: cycle.groupId,
              cycleId: cycle._id,
              cycleMemberId: cycleMember._id,
              recipientId: member.userId,
              scheduledAmountMinor: cycle.contributionAmountMinor * shuffled.length,
              scheduledDate: scheduledPayoutDate,
              status: "scheduled",
            },
          ],
          { session }
        );

        // Create schedules for every round
        for (let round = 0; round < rounds; round++) {
          const dueDate = new Date(cycle.startDate.getTime() + round * intervalMs);
          await ChamaSchedule.create(
            [
              {
                organizationId: cycle.organizationId,
                groupId: cycle.groupId,
                cycleId: cycle._id,
                cycleMemberId: cycleMember._id,
                userId: member.userId,
                amountDueMinor: cycle.contributionAmountMinor,
                dueDate,
                amountOutstandingMinor: cycle.contributionAmountMinor,
                status: round === 0 ? "due" : "upcoming",
              },
            ],
            { session }
          );
        }
      }

      return cycle;
    });
  },

  async getCycle(organizationId: string, cycleId: string) {
    await connectDB();
    const cycle = await ChamaCycle.findOne({ _id: cycleId, organizationId }).lean();
    if (!cycle) return null;

    const [members, payouts, schedules] = await Promise.all([
      ChamaCycleMember.find({ cycleId }).lean(),
      ChamaPayout.find({ cycleId }).sort({ scheduledDate: 1 }).lean(),
      ChamaSchedule.find({ cycleId }).sort({ dueDate: 1 }).lean(),
    ]);

    return { cycle, members, payouts, schedules };
  },

  async listCycles(organizationId: string, groupId: string) {
    await connectDB();
    return ChamaCycle.find({ organizationId, groupId }).sort({ createdAt: -1 }).lean();
  },

  /**
   * Compute available funds for a cycle.
   */
  async getCycleFinancials(organizationId: string, cycleId: string) {
    await connectDB();
    const { ChamaContribution } = await import("../../models/finance/chama/ChamaContribution");

    const [contributions, payouts] = await Promise.all([
      ChamaContribution.find({ cycleId, status: "confirmed" }).lean(),
      ChamaPayout.find({ cycleId, status: { $in: ["paid", "processing", "approved"] } }).lean(),
    ]);

    const confirmedTotal = contributions.reduce((s, c) => s + c.amountMinor, 0);
    const paidOut = payouts
      .filter((p) => p.status === "paid")
      .reduce((s, p) => s + (p.approvedAmountMinor ?? p.scheduledAmountMinor), 0);
    const reserved = payouts
      .filter((p) => ["approved", "processing"].includes(p.status))
      .reduce((s, p) => s + (p.approvedAmountMinor ?? p.scheduledAmountMinor), 0);

    return {
      confirmedTotalMinor: confirmedTotal,
      paidOutMinor: paidOut,
      reservedMinor: reserved,
      availableMinor: confirmedTotal - paidOut - reserved,
    };
  },
};