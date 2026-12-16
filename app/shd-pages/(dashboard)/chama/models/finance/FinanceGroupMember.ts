// import mongoose, { Schema, Document, Types } from "mongoose";

// export interface IFinanceGroupMember extends Document {
//   _id: Types.ObjectId;
//   organizationId: Types.ObjectId;
//   groupId: Types.ObjectId;
//   userId: Types.ObjectId;
//   role: "owner" | "admin" | "treasurer" | "secretary" | "member";
//   status: "invited" | "active" | "suspended" | "left";
//   joinedAt?: Date;
//   permissions: {
//     manageMembers: boolean;
//     manageContributions: boolean;
//     approvePayouts: boolean;
//     approveInvestments: boolean;
//     viewFinancials: boolean;
//   };
//   createdAt: Date;
//   updatedAt: Date;
// }

// const FinanceGroupMemberSchema = new Schema<IFinanceGroupMember>(
//   {
//     organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
//     groupId: { type: Schema.Types.ObjectId, ref: "FinanceGroup", required: true, index: true },
//     userId: { type: Schema.Types.ObjectId, required: true, index: true },
//     role: {
//       type: String,
//       enum: ["owner", "admin", "treasurer", "secretary", "member"],
//       default: "member",
//     },
//     status: {
//       type: String,
//       enum: ["invited", "active", "suspended", "left"],
//       default: "invited",
//     },
//     joinedAt: { type: Date },
//     permissions: {
//       manageMembers: { type: Boolean, default: false },
//       manageContributions: { type: Boolean, default: false },
//       approvePayouts: { type: Boolean, default: false },
//       approveInvestments: { type: Boolean, default: false },
//       viewFinancials: { type: Boolean, default: true },
//     },
//   },
//   { timestamps: true }
// );

// FinanceGroupMemberSchema.index(
//   { organizationId: 1, groupId: 1, userId: 1 },
//   { unique: true }
// );
// FinanceGroupMemberSchema.index({ groupId: 1, status: 1 });

// // Set default permissions based on role before saving
// FinanceGroupMemberSchema.pre("save", function (next) {
//   if (this.isNew || this.isModified("role")) {
//     const roleDefaults: Record<string, Partial<IFinanceGroupMember["permissions"]>> = {
//       owner: { manageMembers: true, manageContributions: true, approvePayouts: true, approveInvestments: true, viewFinancials: true },
//       admin: { manageMembers: true, manageContributions: true, approvePayouts: true, approveInvestments: true, viewFinancials: true },
//       treasurer: { manageMembers: false, manageContributions: true, approvePayouts: true, approveInvestments: false, viewFinancials: true },
//       secretary: { manageMembers: true, manageContributions: false, approvePayouts: false, approveInvestments: false, viewFinancials: true },
//       member: { manageMembers: false, manageContributions: false, approvePayouts: false, approveInvestments: false, viewFinancials: true },
//     };
//     Object.assign(this.permissions, roleDefaults[this.role] ?? {});
//   }
//   next();
// });

// export const FinanceGroupMember =
//   mongoose.models.FinanceGroupMember ||
//   mongoose.model<IFinanceGroupMember>("FinanceGroupMember", FinanceGroupMemberSchema);


// models/finance/FinanceGroupMember.ts
import mongoose, { Schema, Types } from "mongoose";

export type GroupMemberRole = "owner" | "admin" | "treasurer" | "secretary" | "member";
export type GroupMemberStatus = "invited" | "active" | "suspended" | "left";

export interface IFinanceGroupMember {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  groupId: Types.ObjectId;
  userId: Types.ObjectId;
  role: GroupMemberRole;
  status: GroupMemberStatus;
  joinedAt?: Date;
  permissions: {
    manageMembers: boolean;
    manageContributions: boolean;
    approvePayouts: boolean;
    approveInvestments: boolean;
    viewFinancials: boolean;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const FinanceGroupMemberSchema = new Schema<IFinanceGroupMember>(
  {
    organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, ref: "FinanceGroup", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    role: {
      type: String,
      enum: ["owner", "admin", "treasurer", "secretary", "member"],
      default: "member",
    },
    status: {
      type: String,
      enum: ["invited", "active", "suspended", "left"],
      default: "invited",
    },
    joinedAt: { type: Date },
    permissions: {
      manageMembers: { type: Boolean, default: false },
      manageContributions: { type: Boolean, default: false },
      approvePayouts: { type: Boolean, default: false },
      approveInvestments: { type: Boolean, default: false },
      viewFinancials: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

FinanceGroupMemberSchema.index(
  { organizationId: 1, groupId: 1, userId: 1 },
  { unique: true }
);
FinanceGroupMemberSchema.index({ groupId: 1, status: 1 });

FinanceGroupMemberSchema.pre("save", function (next) {
  if (this.isNew || this.isModified("role")) {
    const roleDefaults: Record<GroupMemberRole, IFinanceGroupMember["permissions"]> = {
      owner: { manageMembers: true, manageContributions: true, approvePayouts: true, approveInvestments: true, viewFinancials: true },
      admin: { manageMembers: true, manageContributions: true, approvePayouts: true, approveInvestments: true, viewFinancials: true },
      treasurer: { manageMembers: false, manageContributions: true, approvePayouts: true, approveInvestments: false, viewFinancials: true },
      secretary: { manageMembers: true, manageContributions: false, approvePayouts: false, approveInvestments: false, viewFinancials: true },
      member: { manageMembers: false, manageContributions: false, approvePayouts: false, approveInvestments: false, viewFinancials: true },
    };
    Object.assign(this.permissions, roleDefaults[this.role]);
  }
  next();
});

export const FinanceGroupMember =
  mongoose.models.FinanceGroupMember ||
  mongoose.model<IFinanceGroupMember>("FinanceGroupMember", FinanceGroupMemberSchema);