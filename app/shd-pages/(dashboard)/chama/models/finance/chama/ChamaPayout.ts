import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChamaPayout extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  cycleId: Types.ObjectId;
  cycleMemberId: Types.ObjectId;
  recipientId: Types.ObjectId;
  scheduledAmountMinor: number;
  approvedAmountMinor?: number;
  scheduledDate: Date;
  status:
    | "scheduled"
    | "eligible"
    | "pending_approval"
    | "approved"
    | "processing"
    | "paid"
    | "failed"
    | "cancelled";
  approvalVoteId?: Types.ObjectId;
  transactionId?: Types.ObjectId;
  payoutReference?: string;
  requestedAt?: Date;
  approvedAt?: Date;
  paidAt?: Date;
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ChamaPayoutSchema = new Schema<IChamaPayout>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, required: true, index: true },
    cycleId: { type: Schema.Types.ObjectId, ref: "ChamaCycle", required: true, index: true },
    cycleMemberId: { type: Schema.Types.ObjectId, ref: "ChamaCycleMember", required: true, index: true },
    recipientId: { type: Schema.Types.ObjectId, required: true, index: true },
    scheduledAmountMinor: { type: Number, required: true },
    approvedAmountMinor: { type: Number },
    scheduledDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["scheduled", "eligible", "pending_approval", "approved", "processing", "paid", "failed", "cancelled"],
      default: "scheduled",
    },
    approvalVoteId: { type: Schema.Types.ObjectId, ref: "GroupVote" },
    transactionId: { type: Schema.Types.ObjectId, index: true },
    payoutReference: { type: String },
    requestedAt: { type: Date },
    approvedAt: { type: Date },
    paidAt: { type: Date },
    failureReason: { type: String },
  },
  { timestamps: true }
);

ChamaPayoutSchema.index({ cycleId: 1, recipientId: 1 });
ChamaPayoutSchema.index({ organizationId: 1, status: 1, scheduledDate: 1 });

export const ChamaPayout =
  mongoose.models.ChamaPayout ||
  mongoose.model<IChamaPayout>("ChamaPayout", ChamaPayoutSchema);