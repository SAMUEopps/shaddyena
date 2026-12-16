import mongoose, { Schema, Document, Types } from "mongoose";

export interface IGroupVote extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  targetType: "payout" | "investment" | "project" | "other";
  targetId?: Types.ObjectId;
  title: string;
  description?: string;
  votingRule: "simple_majority" | "unanimous" | "quorum";
  eligibleMembers: number;
  requiredApprovals: number;
  startsAt: Date;
  endsAt: Date;
  status: "open" | "approved" | "rejected" | "expired";
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const GroupVoteSchema = new Schema<IGroupVote>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, ref: "FinanceGroup", required: true, index: true },
    targetType: {
      type: String,
      enum: ["payout", "investment", "project", "other"],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId },
    title: { type: String, required: true },
    description: { type: String },
    votingRule: {
      type: String,
      enum: ["simple_majority", "unanimous", "quorum"],
      default: "simple_majority",
    },
    eligibleMembers: { type: Number, required: true },
    requiredApprovals: { type: Number, required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["open", "approved", "rejected", "expired"],
      default: "open",
    },
    createdBy: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

GroupVoteSchema.index({ groupId: 1, status: 1 });
GroupVoteSchema.index({ targetType: 1, targetId: 1 });

export const GroupVote =
  mongoose.models.GroupVote ||
  mongoose.model<IGroupVote>("GroupVote", GroupVoteSchema);