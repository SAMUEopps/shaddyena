"use client";

import Link from "next/link";

interface ChamaCardProps {
  group: {
    _id: string;
    name: string;
    description?: string;
    groupCode: string;
    status: string;
    memberRole?: string;
  };
}

export function ChamaCard({ group }: ChamaCardProps) {
  return (
    <Link
      href={`/chama/${group._id}`}
      className="block rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-secondary">{group.name}</h3>
            <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-primary">
              {group.groupCode}
            </span>
          </div>
          {group.description && (
            <p className="mt-1 line-clamp-2 text-sm text-muted">
              {group.description}
            </p>
          )}
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          {group.memberRole ?? "member"}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            group.status === "active" ? "bg-green-500" : "bg-gray-400"
          }`}
        />
        <span className="capitalize">{group.status}</span>
      </div>
    </Link>
  );
}