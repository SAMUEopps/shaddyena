import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChamaContribution extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  cycleId: Types.ObjectId;
  cycleMemberId: Types.ObjectId;
  userId: Types.ObjectId;
  scheduleId?: Types.ObjectId;
  amountMinor: number;
  currency: "KES";
  paymentMethod: "mpesa" | "wallet" | "bank";
  paymentReference?: string;
  transactionId?: Types.ObjectId;
  status: "pending" | "confirmed" | "failed" | "reversed";
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ChamaContributionSchema = new Schema<IChamaContribution>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, required: true, index: true },
    cycleId: { type: Schema.Types.ObjectId, ref: "ChamaCycle", required: true, index: true },
    cycleMemberId: { type: Schema.Types.ObjectId, ref: "ChamaCycleMember", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    scheduleId: { type: Schema.Types.ObjectId, ref: "ChamaSchedule", index: true },
    amountMinor: { type: Number, required: true },
    currency: { type: String, default: "KES" },
    paymentMethod: { type: String, enum: ["mpesa", "wallet", "bank"], required: true },
    paymentReference: { type: String },
    transactionId: { type: Schema.Types.ObjectId, index: true },
    status: {
      type: String,
      enum: ["pending", "confirmed", "failed", "reversed"],
      default: "pending",
    },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

ChamaContributionSchema.index({ organizationId: 1, cycleId: 1, userId: 1 });
ChamaContributionSchema.index({ paymentReference: 1 }, { unique: true, sparse: true });
ChamaContributionSchema.index({ status: 1, createdAt: 1 });

export const ChamaContribution =
  mongoose.models.ChamaContribution ||
  mongoose.model<IChamaContribution>("ChamaContribution", ChamaContributionSchema);