
// import { Types } from "mongoose";
// import { connectDB } from "../../lib/finance/db";
// import { FinanceGroupMember } from "../../models/finance/FinanceGroupMember";

// export const GroupMemberService = {
//   async addMember(input: {
//     organizationId: string;
//     groupId: string;
//     userId: string;
//     role?: "admin" | "treasurer" | "secretary" | "member";
//   }) {
//     await connectDB();
//     return FinanceGroupMember.findOneAndUpdate(
//       {
//         organizationId: input.organizationId,
//         groupId: input.groupId,
//         userId: input.userId,
//       },
//       {
//         $setOnInsert: {
//           organizationId: new Types.ObjectId(input.organizationId),
//           groupId: new Types.ObjectId(input.groupId),
//           userId: new Types.ObjectId(input.userId),
//           role: input.role ?? "member",
//           status: "invited",
//         },
//       },
//       { upsert: true, new: true }
//     ).lean();
//   },

//   async activateMember(organizationId: string, groupId: string, userId: string) {
//     await connectDB();
//     return FinanceGroupMember.findOneAndUpdate(
//       { organizationId, groupId, userId },
//       { $set: { status: "active", joinedAt: new Date() } },
//       { new: true }
//     ).lean();
//   },

//   async updateMember(
//     organizationId: string,
//     groupId: string,
//     userId: string,
//     updates: { role?: string; status?: string; permissions?: Record<string, boolean> }
//   ) {
//     await connectDB();
//     return FinanceGroupMember.findOneAndUpdate(
//       { organizationId, groupId, userId },
//       { $set: updates },
//       { new: true }
//     ).lean();
//   },

//   async listMembers(organizationId: string, groupId: string) {
//     await connectDB();
//     return FinanceGroupMember.find({
//       organizationId,
//       groupId,
//       status: { $in: ["active", "invited", "suspended"] },
//     }).lean();
//   },

//   async getMember(organizationId: string, groupId: string, userId: string) {
//     await connectDB();
//     return FinanceGroupMember.findOne({ organizationId, groupId, userId }).lean();
//   },

//   async isAdmin(organizationId: string, groupId: string, userId: string) {
//     const member = await this.getMember(organizationId, groupId, userId);
//     return member && ["owner", "admin", "treasurer"].includes(member.role);
//   },
// };


// services/finance/GroupMemberService.ts
import { Types } from "mongoose";
import { connectDB } from "../../lib/finance/db";
import {
  FinanceGroupMember,
  IFinanceGroupMember,
  GroupMemberRole,
  GroupMemberStatus,
} from "../../models/finance/FinanceGroupMember";

export type FinanceGroupMemberDTO = Omit<
  IFinanceGroupMember,
  "_id" | "organizationId" | "groupId" | "userId"
> & {
  _id: string;
  organizationId: string;
  groupId: string;
  userId: string;
};

const toDTO = (m: IFinanceGroupMember): FinanceGroupMemberDTO => ({
  ...m,
  _id: m._id.toString(),
  organizationId: m.organizationId.toString(),
  groupId: m.groupId.toString(),
  userId: m.userId.toString(),
});

export const GroupMemberService = {
  async addMember(input: {
    organizationId: string;
    groupId: string;
    userId: string;
    role?: Exclude<GroupMemberRole, "owner">;
  }): Promise<FinanceGroupMemberDTO | null> {
    await connectDB();
    const member = await FinanceGroupMember.findOneAndUpdate(
      {
        organizationId: input.organizationId,
        groupId: input.groupId,
        userId: input.userId,
      },
      {
        $setOnInsert: {
          organizationId: new Types.ObjectId(input.organizationId),
          groupId: new Types.ObjectId(input.groupId),
          userId: new Types.ObjectId(input.userId),
          role: input.role ?? "member",
          status: "invited",
          permissions: {
            manageMembers: false,
            manageContributions: false,
            approvePayouts: false,
            approveInvestments: false,
            viewFinancials: true,
          },
        },
      },
      { upsert: true, new: true }
    ).lean<IFinanceGroupMember>();

    return member ? toDTO(member) : null;
  },

  async activateMember(
    organizationId: string,
    groupId: string,
    userId: string
  ): Promise<FinanceGroupMemberDTO | null> {
    await connectDB();
    const member = await FinanceGroupMember.findOneAndUpdate(
      { organizationId, groupId, userId },
      { $set: { status: "active", joinedAt: new Date() } },
      { new: true }
    ).lean<IFinanceGroupMember>();

    return member ? toDTO(member) : null;
  },

  async updateMember(
    organizationId: string,
    groupId: string,
    userId: string,
    updates: {
      role?: GroupMemberRole;
      status?: GroupMemberStatus;
      permissions?: Partial<IFinanceGroupMember["permissions"]>;
    }
  ): Promise<FinanceGroupMemberDTO | null> {
    await connectDB();
    const member = await FinanceGroupMember.findOneAndUpdate(
      { organizationId, groupId, userId },
      { $set: updates },
      { new: true }
    ).lean<IFinanceGroupMember>();

    return member ? toDTO(member) : null;
  },

  async listMembers(organizationId: string, groupId: string): Promise<FinanceGroupMemberDTO[]> {
    await connectDB();
    const members = await FinanceGroupMember.find({
      organizationId,
      groupId,
      status: { $in: ["active", "invited", "suspended"] },
    }).lean<IFinanceGroupMember[]>();

    return members.map(toDTO);
  },

  async getMember(
    organizationId: string,
    groupId: string,
    userId: string
  ): Promise<FinanceGroupMemberDTO | null> {
    await connectDB();
    const member = await FinanceGroupMember.findOne({
      organizationId,
      groupId,
      userId,
    }).lean<IFinanceGroupMember>();

    return member ? toDTO(member) : null;
  },

  async isAdmin(organizationId: string, groupId: string, userId: string): Promise<boolean> {
    const member = await this.getMember(organizationId, groupId, userId);
    if (!member) return false;
    return (["owner", "admin", "treasurer"] as GroupMemberRole[]).includes(member.role);
  },
};