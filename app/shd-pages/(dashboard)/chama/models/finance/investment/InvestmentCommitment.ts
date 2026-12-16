import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInvestmentCommitment extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  participationId: Types.ObjectId;
  groupId: Types.ObjectId;
  userId: Types.ObjectId;
  committedAmountMinor: number;
  paidAmountMinor: number;
  currency: "KES";
  ownershipUnits?: number;
  status: "pending" | "approved" | "partially_funded" | "funded" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
}

const InvestmentCommitmentSchema = new Schema<IInvestmentCommitment>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "InvestmentProject", required: true, index: true },
    participationId: { type: Schema.Types.ObjectId, ref: "InvestmentParticipation", required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    committedAmountMinor: { type: Number, required: true },
    paidAmountMinor: { type: Number, default: 0 },
    currency: { type: String, default: "KES" },
    ownershipUnits: { type: Number },
    status: {
      type: String,
      enum: ["pending", "approved", "partially_funded", "funded", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true }
);

InvestmentCommitmentSchema.index({ participationId: 1, userId: 1 }, { unique: true });

export const InvestmentCommitment =
  mongoose.models.InvestmentCommitment ||
  mongoose.model<IInvestmentCommitment>("InvestmentCommitment", InvestmentCommitmentSchema);