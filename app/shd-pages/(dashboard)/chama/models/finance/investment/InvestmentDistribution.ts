import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInvestmentDistribution extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  participationId: Types.ObjectId;
  distributionType: "profit" | "dividend" | "repayment" | "revenue_share" | "capital_return";
  totalAmountMinor: number;
  currency: "KES";
  distributionDate: Date;
  status: "draft" | "approved" | "processing" | "completed" | "failed";
  transactionIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const InvestmentDistributionSchema = new Schema<IInvestmentDistribution>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, required: true, index: true },
    participationId: { type: Schema.Types.ObjectId, required: true, index: true },
    distributionType: {
      type: String,
      enum: ["profit", "dividend", "repayment", "revenue_share", "capital_return"],
      required: true,
    },
    totalAmountMinor: { type: Number, required: true },
    currency: { type: String, default: "KES" },
    distributionDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["draft", "approved", "processing", "completed", "failed"],
      default: "draft",
    },
    transactionIds: [{ type: Schema.Types.ObjectId }],
  },
  { timestamps: true }
);

export const InvestmentDistribution =
  mongoose.models.InvestmentDistribution ||
  mongoose.model<IInvestmentDistribution>("InvestmentDistribution", InvestmentDistributionSchema);