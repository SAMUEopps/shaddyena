// import { notFound, redirect } from "next/navigation";
// import { auth } from "@/lib/auth";

// import Link from "next/link";
// import { GroupService } from "../services/finance/GroupService";
// import { ChamaService } from "../services/chama/ChamaService";
// import { formatKES } from "../lib/finance/money";


// export default async function ChamaDetailPage({
//   params,
// }: {
//   params: { groupId: string };
// }) {
//   const session = await auth();
//   if (!session?.user) redirect("/login");

//   const group = await GroupService.getGroup(
//     session.user.organizationId,
//     params.groupId
//   );
//   if (!group) notFound();

//   const cycles = await ChamaService.listCycles(
//     session.user.organizationId,
//     params.groupId
//   );

//   return (
//     <div className="container py-8">
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-secondary">{group.name}</h1>
//         <p className="mt-1 text-sm text-muted">{group.description}</p>
//       </div>

//       <section>
//         <div className="mb-4 flex items-center justify-between">
//           <h2 className="text-lg font-semibold text-secondary">Cycles</h2>
//           <Link
//             href={`/chama/${params.groupId}/cycles/new`}
//             className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark"
//           >
//             + New Cycle
//           </Link>
//         </div>

//         {cycles.length === 0 ? (
//           <div className="rounded-2xl border border-dashed border-gray-200 p-12 text-center">
//             <p className="text-muted">No cycles yet. Create one to start saving together.</p>
//           </div>
//         ) : (
//           <div className="space-y-3">
//             {cycles.map((c) => (
//               <Link
//                 key={c.id.toString()}
//                 href={`/chama/${params.groupId}/cycles/${c._id}`}
//                 className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm hover:shadow-md"
//               >
//                 <div>
//                   <p className="font-semibold text-secondary">{c.name}</p>
//                   <p className="mt-1 text-sm text-muted">
//                     {formatKES(c.contributionAmountMinor)} / {c.frequency}
//                   </p>
//                 </div>
//                 <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
//                   {c.status}
//                 </span>
//               </Link>
//             ))}
//           </div>
//         )}
//       </section>
//     </div>
//   );
// }

// shd-pages/chama/[groupId]/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatKES } from "../lib/finance/money";
import { useAuth } from "@/shd-contexts/AuthContext";


interface GroupDTO {
  _id: string;
  name: string;
  description?: string;
}
interface CycleDTO {
  _id: string;
  name: string;
  contributionAmountMinor: number;
  frequency: string;
  status: string;
}

export default function ChamaDetailPage({ params }: { params: { groupId: string } }) {
  const { token, organizationId, isAuthenticated, isLoading } = useAuth();
  const [group, setGroup] = useState<GroupDTO | null>(null);
  const [cycles, setCycles] = useState<CycleDTO[]>([]);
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
        const [gRes, cRes] = await Promise.all([
          fetch(`/api/shd-api/api/chama/groups/${params.groupId}`, { headers }),
          fetch(`/api/shd-api/api/chama/groups/${params.groupId}/cycles`, { headers }),
        ]);

        if (!gRes.ok) throw new Error("Group not found");
        setGroup(await gRes.json());
        setCycles(cRes.ok ? (await cRes.json()).cycles ?? [] : []);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token, organizationId, isAuthenticated, isLoading, params.groupId]);

  if (isLoading || loading) return <p className="container py-8">Loading…</p>;
  if (error) return <p className="container py-8 text-red-600">{error}</p>;
  if (!group) return null;

  return (
    <div className="container py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-secondary">{group.name}</h1>
        {group.description && (
          <p className="mt-1 text-sm text-muted">{group.description}</p>
        )}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-secondary">Cycles</h2>
          <Link
            href={`/chama/${params.groupId}/cycles/new`}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark"
          >
            + New Cycle
          </Link>
        </div>

        {cycles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 p-12 text-center">
            <p className="text-muted">No cycles yet. Create one to start saving together.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {cycles.map((c) => (
              <Link
                key={c._id}
                href={`/chama/${params.groupId}/cycles/${c._id}`}
                className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm hover:shadow-md"
              >
                <div>
                  <p className="font-semibold text-secondary">{c.name}</p>
                  <p className="mt-1 text-sm text-muted">
                    {formatKES(c.contributionAmountMinor)} / {c.frequency}
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {c.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}