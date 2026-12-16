
import { Types } from "mongoose";
import { FinanceGroup, IFinanceGroup } from "../../models/finance/FinanceGroup";
import { connectDB, withTransaction } from "../../lib/finance/db";
import { FinanceGroupMember } from "../../models/finance/FinanceGroupMember";

export interface CreateGroupInput {
  organizationId: string;
  name: string;
  description?: string;
  createdBy: string;
  settings?: Partial<IFinanceGroup["settings"]>;
  products?: Partial<IFinanceGroup["products"]>;
}

function generateGroupCode(name: string): string {
  const prefix = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${suffix}`;
}

export const GroupService = {
  async createGroup(input: CreateGroupInput): Promise<IFinanceGroup> {
    await connectDB();

    return withTransaction(async (session) => {
      const groupCode = generateGroupCode(input.name);

      const [group] = await FinanceGroup.create(
        [
          {
            organizationId: new Types.ObjectId(input.organizationId),
            name: input.name,
            description: input.description,
            groupCode,
            createdBy: new Types.ObjectId(input.createdBy),
            settings: {
              visibility: "private",
              requireApproval: true,
              allowInvitations: true,
              currency: "KES",
              ...input.settings,
            },
            products: {
              rotationalSavings: true,
              collectiveInvestment: false,
              ...input.products,
            },
          },
        ],
        { session }
      );

      // Creator becomes owner
      await FinanceGroupMember.create(
        [
          {
            organizationId: new Types.ObjectId(input.organizationId),
            groupId: group._id,
            userId: new Types.ObjectId(input.createdBy),
            role: "owner",
            status: "active",
            joinedAt: new Date(),
          },
        ],
        { session }
      );

      return group;
    });
  },

  async getGroup(organizationId: string, groupId: string) {
    await connectDB();
    return FinanceGroup.findOne({
      _id: groupId,
      organizationId,
    }).lean();
  },

  async listGroups(organizationId: string, userId: string) {
    await connectDB();
    const memberships = await FinanceGroupMember.find({
      organizationId,
      userId,
      status: { $in: ["active", "invited"] },
    }).lean();

    const groupIds = memberships.map((m) => m.groupId);
    const groups = await FinanceGroup.find({
      _id: { $in: groupIds },
      organizationId,
    }).lean();

    return groups.map((g) => ({
      ...g,
      memberRole: memberships.find((m) => m.groupId.toString() === g.id.toString())?.role,
    }));
  },

  async updateGroup(
    organizationId: string,
    groupId: string,
    updates: Partial<Pick<IFinanceGroup, "name" | "description" | "settings" | "status">>
  ) {
    await connectDB();
    return FinanceGroup.findOneAndUpdate(
      { _id: groupId, organizationId },
      { $set: updates },
      { new: true }
    ).lean();
  },
};