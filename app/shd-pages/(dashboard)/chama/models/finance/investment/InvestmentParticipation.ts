import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInvestmentProject extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  title: string;
  description: string;
  category: "transport" | "marketing" | "technology" | "startup";
  projectOwnerId: Types.ObjectId;
  businessName: string;
  funding: {
    targetAmountMinor: number;
    minimumAmountMinor: number;
    maximumAmountMinor?: number;
    currency: "KES";
    raisedAmountMinor: number;
  };
  investmentTerms: {
    investmentType: "equity" | "debt" | "revenue_share" | "project_participation";
    durationMonths: number;
    minimumContributionMinor: number;
    profitDistributionMethod: "ownership_percentage" | "agreed_ratio" | "contractual";
  };
  riskLevel: "low" | "medium" | "high" | "unrated";
  documents: { name: string; url: string; type: string }[];
  status:
    | "draft"
    | "under_review"
    | "approved"
    | "funding"
    | "funded"
    | "active"
    | "completed"
    | "cancelled"
    | "suspended";
  fundingDeadline?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InvestmentProjectSchema = new Schema<IInvestmentProject>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ["transport", "marketing", "technology", "startup"],
      required: true,
    },
    projectOwnerId: { type: Schema.Types.ObjectId, required: true },
    businessName: { type: String, required: true },
    funding: {
      targetAmountMinor: { type: Number, required: true },
      minimumAmountMinor: { type: Number, required: true },
      maximumAmountMinor: { type: Number },
      currency: { type: String, default: "KES" },
      raisedAmountMinor: { type: Number, default: 0 },
    },
    investmentTerms: {
      investmentType: {
        type: String,
        enum: ["equity", "debt", "revenue_share", "project_participation"],
        required: true,
      },
      durationMonths: { type: Number, required: true },
      minimumContributionMinor: { type: Number, required: true },
      profitDistributionMethod: {
        type: String,
        enum: ["ownership_percentage", "agreed_ratio", "contractual"],
        default: "ownership_percentage",
      },
    },
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high", "unrated"],
      default: "unrated",
    },
    documents: [{ name: String, url: String, type: String }],
    status: {
      type: String,
      enum: ["draft", "under_review", "approved", "funding", "funded", "active", "completed", "cancelled", "suspended"],
      default: "draft",
    },
    fundingDeadline: { type: Date },
  },
  { timestamps: true }
);

InvestmentProjectSchema.index({ organizationId: 1, status: 1 });
InvestmentProjectSchema.index({ category: 1, status: 1 });

export const InvestmentProject =
  mongoose.models.InvestmentProject ||
  mongoose.model<IInvestmentProject>("InvestmentProject", InvestmentProjectSchema);