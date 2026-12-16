import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChamaCycle extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  name: string;
  contributionAmountMinor: number;
  currency: "KES";
  frequency: "daily" | "weekly" | "monthly";
  startDate: Date;
  endDate?: Date;
  expectedMembers: number;
  payoutMethod: "equal_rotation";
  rules: {
    allowLatePayments: boolean;
    allowPartialPayments: boolean;
    payoutRequiresApproval: boolean;
    minimumCollectionPercentage: number; // 0-100
  };
  status: "draft" | "pending_approval" | "active" | "completed" | "cancelled";
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ChamaCycleSchema = new Schema<IChamaCycle>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, ref: "FinanceGroup", required: true, index: true },
    name: { type: String, required: true },
    contributionAmountMinor: { type: Number, required: true },
    currency: { type: String, default: "KES" },
    frequency: { type: String, enum: ["daily", "weekly", "monthly"], required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    expectedMembers: { type: Number, required: true },
    payoutMethod: { type: String, default: "equal_rotation" },
    rules: {
      allowLatePayments: { type: Boolean, default: true },
      allowPartialPayments: { type: Boolean, default: false },
      payoutRequiresApproval: { type: Boolean, default: true },
      minimumCollectionPercentage: { type: Number, default: 80 },
    },
    status: {
      type: String,
      enum: ["draft", "pending_approval", "active", "completed", "cancelled"],
      default: "draft",
    },
    createdBy: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

ChamaCycleSchema.index({ organizationId: 1, groupId: 1, status: 1 });

export const ChamaCycle =
  mongoose.models.ChamaCycle ||
  mongoose.model<IChamaCycle>("ChamaCycle", ChamaCycleSchema);