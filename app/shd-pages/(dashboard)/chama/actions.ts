"use server";

import { GroupService } from "./services/finance/GroupService";
import type { ChamaGroup } from "./types/chama";

export async function listGroupsAction(
  organizationId: string,
  userId: string
): Promise<ChamaGroup[]> {
  return GroupService.listGroups(organizationId, userId);
}