import mongoose, { Schema, Document, Types } from "mongoose";

export interface IInvestmentAgreement extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  participationId: Types.ObjectId;
  agreementNumber: string;
  investmentType: "equity" | "debt" | "revenue_share" | "project_participation";
  principalAmountMinor: number;
  terms: {
    durationMonths: number;
    distributionFrequency?: string;
    profitSharingRatio?: number;
    repaymentTerms?: string;
    riskDisclosure?: string;
    exitConditions?: string;
  };
  documentUrl?: string;
  status: "draft" | "pending_signature" | "active" | "completed" | "terminated";
  effectiveDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InvestmentAgreementSchema = new Schema<IInvestmentAgreement>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, required: true, index: true },
    participationId: { type: Schema.Types.ObjectId, required: true, index: true },
    agreementNumber: { type: String, required: true, unique: true },
    investmentType: {
      type: String,
      enum: ["equity", "debt", "revenue_share", "project_participation"],
      required: true,
    },
    principalAmountMinor: { type: Number, required: true },
    terms: {
      durationMonths: { type: Number, required: true },
      distributionFrequency: { type: String },
      profitSharingRatio: { type: Number },
      repaymentTerms: { type: String },
      riskDisclosure: { type: String },
      exitConditions: { type: String },
    },
    documentUrl: { type: String },
    status: {
      type: String,
      enum: ["draft", "pending_signature", "active", "completed", "terminated"],
      default: "draft",
    },
    effectiveDate: { type: Date },
  },
  { timestamps: true }
);

export const InvestmentAgreement =
  mongoose.models.InvestmentAgreement ||
  mongoose.model<IInvestmentAgreement>("InvestmentAgreement", InvestmentAgreementSchema);