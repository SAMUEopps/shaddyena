import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInvestmentDistributionAllocation extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  distributionId: Types.ObjectId;
  projectId: Types.ObjectId;
  participationId: Types.ObjectId;
  groupId: Types.ObjectId;
  userId: Types.ObjectId;
  grossAmountMinor: number;
  feesMinor: number;
  netAmountMinor: number;
  transactionId?: Types.ObjectId;
  status: "pending" | "processing" | "paid" | "failed";
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InvestmentDistributionAllocationSchema = new Schema<IInvestmentDistributionAllocation>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    distributionId: { type: Schema.Types.ObjectId, required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, required: true },
    participationId: { type: Schema.Types.ObjectId, required: true },
    groupId: { type: Schema.Types.ObjectId, required: true },
    userId: { type: Schema.Types.ObjectId, required: true },
    grossAmountMinor: { type: Number, required: true },
    feesMinor: { type: Number, default: 0 },
    netAmountMinor: { type: Number, required: true },
    transactionId: { type: Schema.Types.ObjectId },
    status: {
      type: String,
      enum: ["pending", "processing", "paid", "failed"],
      default: "pending",
    },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

InvestmentDistributionAllocationSchema.index({ distributionId: 1, userId: 1 }, { unique: true });

export const InvestmentDistributionAllocation =
  mongoose.models.InvestmentDistributionAllocation ||
  mongoose.model<IInvestmentDistributionAllocation>(
    "InvestmentDistributionAllocation",
    InvestmentDistributionAllocationSchema
  );