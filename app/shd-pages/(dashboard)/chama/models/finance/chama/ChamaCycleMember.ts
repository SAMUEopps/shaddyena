import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChamaCycleMember extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  cycleId: Types.ObjectId;
  userId: Types.ObjectId;
  contributionAmountMinor: number;
  payoutPosition: number;
  scheduledPayoutDate: Date;
  totalContributedMinor: number;
  totalReceivedMinor: number;
  status: "active" | "completed" | "defaulted" | "withdrawn";
  createdAt: Date;
  updatedAt: Date;
}

const ChamaCycleMemberSchema = new Schema<IChamaCycleMember>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, required: true, index: true },
    cycleId: { type: Schema.Types.ObjectId, ref: "ChamaCycle", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    contributionAmountMinor: { type: Number, required: true },
    payoutPosition: { type: Number, required: true },
    scheduledPayoutDate: { type: Date, required: true },
    totalContributedMinor: { type: Number, default: 0 },
    totalReceivedMinor: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "completed", "defaulted", "withdrawn"],
      default: "active",
    },
  },
  { timestamps: true }
);

ChamaCycleMemberSchema.index({ cycleId: 1, userId: 1 }, { unique: true });
ChamaCycleMemberSchema.index({ cycleId: 1, payoutPosition: 1 }, { unique: true });

export const ChamaCycleMember =
  mongoose.models.ChamaCycleMember ||
  mongoose.model<IChamaCycleMember>("ChamaCycleMember", ChamaCycleMemberSchema);