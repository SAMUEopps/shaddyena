import mongoose, { Schema, Document, Types } from "mongoose";

export interface IFinancialObligation extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  sourceType:
    | "chama_schedule"
    | "investment_commitment"
    | "chama_payout"
    | "investment_distribution";
  sourceId: Types.ObjectId;
  userId: Types.ObjectId;
  groupId?: Types.ObjectId;
  direction: "inflow" | "outflow";
  amountMinor: number;
  settledAmountMinor: number;
  currency: "KES";
  status: "pending" | "partially_settled" | "settled" | "cancelled";
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const FinancialObligationSchema = new Schema<IFinancialObligation>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    sourceType: {
      type: String,
      enum: ["chama_schedule", "investment_commitment", "chama_payout", "investment_distribution"],
      required: true,
    },
    sourceId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, index: true },
    direction: { type: String, enum: ["inflow", "outflow"], required: true },
    amountMinor: { type: Number, required: true },
    settledAmountMinor: { type: Number, default: 0 },
    currency: { type: String, default: "KES" },
    status: {
      type: String,
      enum: ["pending", "partially_settled", "settled", "cancelled"],
      default: "pending",
    },
    dueDate: { type: Date },
  },
  { timestamps: true }
);

FinancialObligationSchema.index({ organizationId: 1, userId: 1, status: 1 });
FinancialObligationSchema.index({ sourceType: 1, sourceId: 1 });

export const FinancialObligation =
  mongoose.models.FinancialObligation ||
  mongoose.model<IFinancialObligation>("FinancialObligation", FinancialObligationSchema);