import mongoose, { Schema, Document, Types } from "mongoose";

export interface IFinanceGroup extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  name: string;
  description?: string;
  avatar?: string;
  groupCode: string;
  createdBy: Types.ObjectId;
  status: "active" | "suspended" | "closed";
  settings: {
    visibility: "private" | "public";
    requireApproval: boolean;
    allowInvitations: boolean;
    currency: "KES";
  };
  products: {
    rotationalSavings: boolean;
    collectiveInvestment: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const FinanceGroupSchema = new Schema<IFinanceGroup>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String },
    avatar: { type: String },
    groupCode: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, required: true },
    status: {
      type: String,
      enum: ["active", "suspended", "closed"],
      default: "active",
    },
    settings: {
      visibility: { type: String, enum: ["private", "public"], default: "private" },
      requireApproval: { type: Boolean, default: true },
      allowInvitations: { type: Boolean, default: true },
      currency: { type: String, default: "KES" },
    },
    products: {
      rotationalSavings: { type: Boolean, default: true },
      collectiveInvestment: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

FinanceGroupSchema.index({ organizationId: 1, groupCode: 1 }, { unique: true });
FinanceGroupSchema.index({ organizationId: 1, status: 1 });

export const FinanceGroup =
  mongoose.models.FinanceGroup ||
  mongoose.model<IFinanceGroup>("FinanceGroup", FinanceGroupSchema);