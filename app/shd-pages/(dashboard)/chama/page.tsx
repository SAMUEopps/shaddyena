// import { redirect } from "next/navigation";
// import { auth } from "@/lib/auth";

// import Link from "next/link";
// import { GroupService } from "./services/finance/GroupService";
// import { ChamaCard } from "./components/chama/ChamaCard";

// export default async function ChamaListPage() {
//   const session = await auth();
//   if (!session?.user) redirect("/login");

//   const groups = await GroupService.listGroups(
//     session.user.organizationId,
//     session.user.id
//   );

//   return (
//     <div className="container py-8">
//       <div className="mb-6 flex items-center justify-between">
//         <div>
//           <h1 className="text-2xl font-bold text-secondary">My Chamas</h1>
//           <p className="mt-1 text-sm text-muted">
//             Manage your rotational savings and collective investments
//           </p>
//         </div>
//         <Link
//           href="/chama/new"
//           className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-accent-dark"
//         >
//           + New Chama
//         </Link>
//       </div>

//       {groups.length === 0 ? (
//         <div className="rounded-2xl border border-dashed border-gray-200 p-12 text-center">
//           <p className="text-muted">You haven't joined any chamas yet.</p>
//         </div>
//       ) : (
//         <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//           {groups.map((g) => (
//             <ChamaCard key={g._id.toString()} group={{ ...g, _id: g._id.toString() }} />
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }
// shd-pages/chama/page.tsx
"use client";

import { useAuth } from "@/shd-contexts/AuthContext";
import { useEffect, useState } from "react";
import { ChamaGroup } from "./types/chama";
import { ChamaCard } from "./components/chama/ChamaCard";

export default function ChamaPage() {          // ✅ default export
  const { token, isAuthenticated, isLoading } = useAuth();
  const [groups, setGroups] = useState<ChamaGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !token) {
      setLoading(false);
      return;
    }

    const fetchGroups = async () => {
      try {
        const res = await fetch("/api/shd-api/api/chama/groups", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setGroups((data.groups ?? []) as ChamaGroup[]);
      } catch (err) {
        console.error("Failed to fetch groups:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, [token, isAuthenticated, isLoading]);

  if (loading) return <p>Loading groups…</p>;
  if (!groups.length) return <p>No groups found.</p>;

  return (
    <div className="grid gap-4">
      {groups.map((g) => (
        <ChamaCard key={g._id} group={g} />
      ))}
    </div>
  );
}