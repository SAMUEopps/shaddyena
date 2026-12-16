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
// "use client";

// import { useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";

// import { ChamaCard } from "./components/chama/ChamaCard";
// import { GroupService } from "./services/finance/GroupService";
// import type { ChamaGroup } from "./types/chama";
// import { useAuth } from "@/shd-contexts/AuthContext";

// export default function ChamaListPage() {
//   const router = useRouter();
//   const { user, organizationId, isLoading, isAuthenticated } = useAuth();
//   const [groups, setGroups] = useState<ChamaGroup[]>([]);
//   const [loadingGroups, setLoadingGroups] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   useEffect(() => {
//     if (!isLoading && !isAuthenticated) {
//       router.replace("/login");
//     }
//   }, [isLoading, isAuthenticated, router]);

//   useEffect(() => {
//     if (isLoading || !user || !organizationId) return;

//     let cancelled = false;

//     async function loadGroups() {
//       setLoadingGroups(true);
//       setError(null);
//       try {
//         const result = await GroupService.listGroups(organizationId!, user!.id);
//         if (!cancelled) setGroups(result);
//       } catch (err: any) {
//         if (!cancelled) setError(err?.message || "Failed to load chamas");
//       } finally {
//         if (!cancelled) setLoadingGroups(false);
//       }
//     }

//     loadGroups();
//     return () => {
//       cancelled = true;
//     };
//   }, [isLoading, user, organizationId]);


"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { ChamaCard } from "./components/chama/ChamaCard";
import { listGroupsAction } from "./actions";       // ← server action, not GroupService
import type { ChamaGroup } from "./types/chama";
import { useAuth } from "@/shd-contexts/AuthContext";

export default function ChamaListPage() {
  const router = useRouter();
  const { user, organizationId, isLoading, isAuthenticated } = useAuth();
  const [groups, setGroups] = useState<ChamaGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/shd-pages/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isLoading || !user || !organizationId) return;

    let cancelled = false;

    async function loadGroups() {
      setLoadingGroups(true);
      setError(null);
      try {
        const result = await listGroupsAction(organizationId!, user!.id);
        if (!cancelled) setGroups(result);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Failed to load chamas");
      } finally {
        if (!cancelled) setLoadingGroups(false);
      }
    }

    loadGroups();
    return () => {
      cancelled = true;
    };
  }, [isLoading, user, organizationId]);

  if (isLoading || loadingGroups) {
    return (
      <div className="container py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-secondary">My Chamas</h1>
            <p className="mt-1 text-sm text-muted">
              Manage your rotational savings and collective investments
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (error) {
    return (
      <div className="container py-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary">My Chamas</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your rotational savings and collective investments
          </p>
        </div>
        <Link
          href="/shd-pages/chama/new"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-accent-dark"
        >
          + New Chama
        </Link>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 p-12 text-center">
          <p className="text-muted">You haven't joined any chamas yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <ChamaCard key={g._id} group={g} />
          ))}
        </div>
      )}
    </div>
  );
}