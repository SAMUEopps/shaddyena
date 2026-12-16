
import { Types } from "mongoose";
import { connectDB, withTransaction } from "../../lib/finance/db";
import { FinanceGroupMember } from "../../models/finance/FinanceGroupMember";
import { GroupVote } from "../../models/finance/GroupVote";
import { GroupVoteResponse } from "../../models/finance/GroupVoteResponse";

export const GroupVotingService = {
  async createVote(input: {
    organizationId: string;
    groupId: string;
    targetType: "payout" | "investment" | "project" | "other";
    targetId?: string;
    title: string;
    description?: string;
    votingRule?: "simple_majority" | "unanimous" | "quorum";
    durationHours?: number;
    createdBy: string;
  }) {
    await connectDB();

    const activeCount = await FinanceGroupMember.countDocuments({
      organizationId: input.organizationId,
      groupId: input.groupId,
      status: "active",
    });

    if (activeCount === 0) {
      throw new Error("No active members in group");
    }

    const votingRule = input.votingRule ?? "simple_majority";
    let requiredApprovals: number;
    if (votingRule === "unanimous") {
      requiredApprovals = activeCount;
    } else if (votingRule === "quorum") {
      requiredApprovals = Math.ceil(activeCount * 0.6);
    } else {
      requiredApprovals = Math.floor(activeCount / 2) + 1;
    }

    const now = new Date();
    const endsAt = new Date(now.getTime() + (input.durationHours ?? 48) * 60 * 60 * 1000);

    return GroupVote.create({
      organizationId: new Types.ObjectId(input.organizationId),
      groupId: new Types.ObjectId(input.groupId),
      targetType: input.targetType,
      targetId: input.targetId ? new Types.ObjectId(input.targetId) : undefined,
      title: input.title,
      description: input.description,
      votingRule,
      eligibleMembers: activeCount,
      requiredApprovals,
      startsAt: now,
      endsAt,
      status: "open",
      createdBy: new Types.ObjectId(input.createdBy),
    });
  },

  async castVote(input: {
    organizationId: string;
    groupId: string;
    voteId: string;
    userId: string;
    decision: "approve" | "reject" | "abstain";
  }) {
    await connectDB();

    return withTransaction(async (session) => {
      const vote = await GroupVote.findOne({
        _id: input.voteId,
        organizationId: input.organizationId,
        groupId: input.groupId,
      }).session(session);

      if (!vote) throw new Error("Vote not found");
      if (vote.status !== "open") throw new Error("Vote is not open");
      if (new Date() > vote.endsAt) throw new Error("Vote has expired");

      // Verify membership
      const member = await FinanceGroupMember.findOne({
        organizationId: input.organizationId,
        groupId: input.groupId,
        userId: input.userId,
        status: "active",
      }).session(session);

      if (!member) throw new Error("User is not an active member");

      // Upsert response
      await GroupVoteResponse.findOneAndUpdate(
        {
          voteId: vote._id,
          userId: input.userId,
        },
        {
          organizationId: vote.organizationId,
          groupId: vote.groupId,
          voteId: vote._id,
          userId: input.userId,
          decision: input.decision,
          votedAt: new Date(),
        },
        { upsert: true, session }
      );

      // Tally
      const responses = await GroupVoteResponse.find({
        voteId: vote._id,
      }).session(session);

      const approvals = responses.filter((r) => r.decision === "approve").length;
      const rejections = responses.filter((r) => r.decision === "reject").length;

      if (approvals >= vote.requiredApprovals) {
        vote.status = "approved";
        await vote.save({ session });
      } else if (rejections > vote.eligibleMembers - vote.requiredApprovals) {
        vote.status = "rejected";
        await vote.save({ session });
      }

      return { vote, approvals, rejections };
    });
  },

  async getVote(organizationId: string, groupId: string, voteId: string) {
    await connectDB();
    const vote = await GroupVote.findOne({ _id: voteId, organizationId, groupId }).lean();
    if (!vote) return null;
    const responses = await GroupVoteResponse.find({ voteId }).lean();
    return { ...vote, responses };
  },

  async expireStaleVotes() {
    await connectDB();
    await GroupVote.updateMany(
      { status: "open", endsAt: { $lt: new Date() } },
      { $set: { status: "expired" } }
    );
  },
};