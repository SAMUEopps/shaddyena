
import { Types } from "mongoose";
import { connectDB, withTransaction } from "../../lib/finance/db";
import { ChamaContribution } from "../../models/finance/chama/ChamaContribution";
import { ChamaPayout } from "../../models/finance/chama/ChamaPayout";
import { ChamaCycle } from "../../models/finance/chama/ChamaCycle";
import { GroupVotingService } from "../finance/GroupVotingService";
import { ChamaCycleMember } from "../../models/finance/chama/ChamaCycleMember";

export const ChamaPayoutService = {
  /**
   * Compute available funds for a cycle.
   */
  async computeAvailableFunds(cycleId: string): Promise<number> {
    await connectDB();
    const [contributions, payouts] = await Promise.all([
      ChamaContribution.find({ cycleId, status: "confirmed" }).lean(),
      ChamaPayout.find({
        cycleId,
        status: { $in: ["paid", "processing", "approved"] },
      }).lean(),
    ]);

    const confirmed = contributions.reduce((s, c) => s + c.amountMinor, 0);
    const paid = payouts
      .filter((p) => p.status === "paid")
      .reduce((s, p) => s + (p.approvedAmountMinor ?? p.scheduledAmountMinor), 0);
    const reserved = payouts
      .filter((p) => ["approved", "processing"].includes(p.status))
      .reduce((s, p) => s + (p.approvedAmountMinor ?? p.scheduledAmountMinor), 0);

    return confirmed - paid - reserved;
  },

  /**
   * Request payout (recipient triggers this when their date arrives).
   */
  async requestPayout(organizationId: string, payoutId: string, userId: string) {
    await connectDB();

    const payout = await ChamaPayout.findOne({
      _id: payoutId,
      organizationId,
      recipientId: userId,
    });

    if (!payout) throw new Error("Payout not found");
    if (payout.status !== "scheduled" && payout.status !== "eligible") {
      throw new Error(`Payout not eligible. Status: ${payout.status}`);
    }

    const now = new Date();
    if (now < payout.scheduledDate) {
      throw new Error("Payout date not yet reached");
    }

    const available = await this.computeAvailableFunds(payout.cycleId.toString());
    if (available < payout.scheduledAmountMinor) {
      throw new Error(
        `Insufficient funds. Available: ${available}, required: ${payout.scheduledAmountMinor}`
      );
    }

    const cycle = await ChamaCycle.findById(payout.cycleId);
    if (!cycle) throw new Error("Cycle not found");

    // Determine if approval required
    if (cycle.rules.payoutRequiresApproval) {
      const vote = await GroupVotingService.createVote({
        organizationId,
        groupId: payout.groupId.toString(),
        targetType: "payout",
        targetId: payout._id.toString(),
        title: `Payout approval for member`,
        description: `Approve payout of ${payout.scheduledAmountMinor / 100} KES`,
        votingRule: "simple_majority",
        createdBy: userId,
      });

      payout.status = "pending_approval";
      payout.approvalVoteId = vote._id;
      payout.requestedAt = now;
      await payout.save();

      return payout;
    }

    // Auto-approve if no approval required
    payout.status = "approved";
    payout.approvedAmountMinor = payout.scheduledAmountMinor;
    payout.requestedAt = now;
    payout.approvedAt = now;
    await payout.save();

    return payout;
  },

  /**
   * Mark payout as processing (after initiating B2C).
   */
  async markProcessing(organizationId: string, payoutId: string, payoutReference: string) {
    await connectDB();
    return ChamaPayout.findOneAndUpdate(
      { _id: payoutId, organizationId, status: "approved" },
      { $set: { status: "processing", payoutReference } },
      { new: true }
    );
  },

  /**
   * Mark payout as paid (after B2C confirmation).
   */
  async markPaid(
    organizationId: string,
    payoutId: string,
    transactionId: string
  ) {
    await connectDB();

    return withTransaction(async (session) => {
      const payout = await ChamaPayout.findOne({
        _id: payoutId,
        organizationId,
      }).session(session);

      if (!payout) throw new Error("Payout not found");

      payout.status = "paid";
      payout.paidAt = new Date();
      payout.transactionId = new Types.ObjectId(transactionId);
      await payout.save({ session });

      // Update cycle member
      await ChamaCycleMember.updateOne(
        { _id: payout.cycleMemberId },
        { $inc: { totalReceivedMinor: payout.approvedAmountMinor ?? payout.scheduledAmountMinor } },
        { session }
      );

      return payout;
    });
  },

  async markFailed(organizationId: string, payoutId: string, reason: string) {
    await connectDB();
    return ChamaPayout.findOneAndUpdate(
      { _id: payoutId, organizationId },
      { $set: { status: "failed", failureReason: reason } },
      { new: true }
    );
  },

  async listPayouts(organizationId: string, cycleId: string) {
    await connectDB();
    return ChamaPayout.find({ organizationId, cycleId }).sort({ scheduledDate: 1 }).lean();
  },
};