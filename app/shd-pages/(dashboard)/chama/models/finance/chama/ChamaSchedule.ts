import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChamaSchedule extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  cycleId: Types.ObjectId;
  cycleMemberId: Types.ObjectId;
  userId: Types.ObjectId;
  amountDueMinor: number;
  dueDate: Date;
  amountPaidMinor: number;
  amountOutstandingMinor: number;
  status: "upcoming" | "due" | "partially_paid" | "paid" | "overdue" | "waived";
  createdAt: Date;
  updatedAt: Date;
}

const ChamaScheduleSchema = new Schema<IChamaSchedule>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, required: true, index: true },
    cycleId: { type: Schema.Types.ObjectId, ref: "ChamaCycle", required: true, index: true },
    cycleMemberId: { type: Schema.Types.ObjectId, ref: "ChamaCycleMember", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    amountDueMinor: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    amountPaidMinor: { type: Number, default: 0 },
    amountOutstandingMinor: { type: Number, required: true },
    status: {
      type: String,
      enum: ["upcoming", "due", "partially_paid", "paid", "overdue", "waived"],
      default: "upcoming",
    },
  },
  { timestamps: true }
);

ChamaScheduleSchema.index({ cycleId: 1, userId: 1, dueDate: 1 }, { unique: true });
ChamaScheduleSchema.index({ organizationId: 1, status: 1, dueDate: 1 });

export const ChamaSchedule =
  mongoose.models.ChamaSchedule ||
  mongoose.model<IChamaSchedule>("ChamaSchedule", ChamaScheduleSchema);