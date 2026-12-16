import mongoose, { Schema, Document, Types } from "mongoose";

export interface IGroupVoteResponse extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  voteId: Types.ObjectId;
  userId: Types.ObjectId;
  decision: "approve" | "reject" | "abstain";
  votedAt: Date;
}

const GroupVoteResponseSchema = new Schema<IGroupVoteResponse>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, required: true, index: true },
    voteId: { type: Schema.Types.ObjectId, ref: "GroupVote", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true },
    decision: { type: String, enum: ["approve", "reject", "abstain"], required: true },
    votedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

GroupVoteResponseSchema.index({ voteId: 1, userId: 1 }, { unique: true });

export const GroupVoteResponse =
  mongoose.models.GroupVoteResponse ||
  mongoose.model<IGroupVoteResponse>("GroupVoteResponse", GroupVoteResponseSchema);