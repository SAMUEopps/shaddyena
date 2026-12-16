import mongoose, { Schema, Document, Types } from "mongoose";

export interface IAgreementSignature extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  agreementId: Types.ObjectId;
  userId: Types.ObjectId;
  agreementVersion: string;
  signedAt: Date;
  ipAddress?: string;
}

const AgreementSignatureSchema = new Schema<IAgreementSignature>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    agreementId: { type: Schema.Types.ObjectId, ref: "InvestmentAgreement", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true },
    agreementVersion: { type: String, required: true },
    signedAt: { type: Date, default: Date.now },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

AgreementSignatureSchema.index({ agreementId: 1, userId: 1, agreementVersion: 1 }, { unique: true });

export const AgreementSignature =
  mongoose.models.AgreementSignature ||
  mongoose.model<IAgreementSignature>("AgreementSignature", AgreementSignatureSchema);