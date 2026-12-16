// import { notFound, redirect } from "next/navigation";
// import { auth } from "@/lib/auth";
// import { ChamaService } from "../../../services/chama/ChamaService";
// import { FinanceGroupMember } from "../../../models/finance/FinanceGroupMember";
// import { CycleProgress } from "../../../components/chama/CycleProgress";
// import { PayoutScheduleTable } from "../../../components/chama/PayoutScheduleTable";


// export default async function CycleDetailPage({
//   params,
// }: {
//   params: { groupId: string; cycleId: string };
// }) {
//   const session = await auth();
//   if (!session?.user) redirect("/login");

//   const data = await ChamaService.getCycle(
//     session.user.organizationId,
//     params.cycleId
//   );
//   if (!data) notFound();

//   const { cycle, members, payouts } = data;
//   const financials = await ChamaService.getCycleFinancials(
//     session.user.organizationId,
//     params.cycleId
//   );

//   const groupMembers = await FinanceGroupMember.find({
//     organizationId: session.user.organizationId,
//     groupId: params.groupId,
//     status: "active",
//   }).lean();

//   const memberNames: Record<string, string> = {};
//   for (const m of groupMembers) {
//     // In a real app, populate user names via User model
//     memberNames[m.userId.toString()] = m.userId.toString().slice(0, 8);
//   }

//   const expectedTotalMinor =
//     cycle.contributionAmountMinor * members.length * members.length;

//   return (
//     <div className="container space-y-6 py-8">
//       <div>
//         <h1 className="text-2xl font-bold text-secondary">{cycle.name}</h1>
//         <p className="mt-1 text-sm text-muted">
//           {cycle.frequency} contributions · {members.length} members
//         </p>
//       </div>

//       <CycleProgress
//         financials={financials}
//         expectedTotalMinor={expectedTotalMinor}
//       />

//       <div>
//         <h2 className="mb-3 text-lg font-semibold text-secondary">
//           Payout Schedule
//         </h2>
//         <PayoutScheduleTable
//           payouts={payouts.map((p) => ({
//             _id: p._id.toString(),
//             recipientId: p.recipientId.toString(),
//             scheduledAmountMinor: p.scheduledAmountMinor,
//             scheduledDate: p.scheduledDate.toString(),
//             status: p.status,
//           }))}
//           memberNames={memberNames}
//         />
//       </div>
//     </div>
//   );
// }


// shd-pages/chama/[groupId]/cycles/[cycleId]/page.tsx
"use client";

import { useAuth } from "@/shd-contexts/AuthContext";
import { use, useEffect, useState } from "react";
import { CycleProgress } from "../../../components/chama/CycleProgress";
import { PayoutScheduleTable } from "../../../components/chama/PayoutScheduleTable";


interface CycleDTO {
  _id: string;
  name: string;
  frequency: "daily" | "weekly" | "monthly";
  contributionAmountMinor: number;
  status: string;
}
interface PayoutDTO {
  _id: string;
  recipientId: string;
  scheduledAmountMinor: number;
  scheduledDate: string;
  status: string;
}
interface Financials {
  confirmedTotalMinor: number;
  paidOutMinor: number;
  reservedMinor: number;
  availableMinor: number;
}
interface CycleBundle {
  cycle: CycleDTO;
  members: { _id: string; userId: string }[];
  payouts: PayoutDTO[];
  schedules: unknown[];
  financials: Financials;
}

export default function CycleDetailPage({
  params,
}: {
  params: Promise<{ groupId: string; cycleId: string }>;
}) {
  const { groupId, cycleId } = use(params);
  const { token, organizationId, isAuthenticated, isLoading } = useAuth();

  const [bundle, setBundle] = useState<CycleBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !token || !organizationId) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await fetch(
          `/api/shd-api/api/chama/groups/${groupId}/cycles/${cycleId}`,
          { headers }
        );
        if (!res.ok) throw new Error("Cycle not found");
        setBundle(await res.json());
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [groupId, cycleId, token, organizationId, isAuthenticated, isLoading]);

  if (isLoading || loading) return <p className="container py-8">Loading…</p>;
  if (error) return <p className="container py-8 text-red-600">{error}</p>;
  if (!bundle) return null;

  const { cycle, members, payouts, financials } = bundle;
  const memberNames: Record<string, string> = {};
  for (const m of members) {
    memberNames[m.userId] = m.userId.slice(0, 8);
  }

  const expectedTotalMinor =
    cycle.contributionAmountMinor * members.length * members.length;

  return (
    <div className="container space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-secondary">{cycle.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {cycle.frequency} contributions · {members.length} members
        </p>
      </div>

      <CycleProgress
        financials={financials}
        expectedTotalMinor={expectedTotalMinor}
      />

      <div>
        <h2 className="mb-3 text-lg font-semibold text-secondary">
          Payout Schedule
        </h2>
        <PayoutScheduleTable
          payouts={payouts.map((p) => ({
            _id: p._id,
            recipientId: p.recipientId,
            scheduledAmountMinor: p.scheduledAmountMinor,
            scheduledDate: p.scheduledDate,
            status: p.status,
          }))}
          memberNames={memberNames}
        />
      </div>
    </div>
  );
}