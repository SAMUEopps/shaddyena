"use client";

import { formatKES } from "../../lib/finance/money";

interface Payout {
  _id: string;
  recipientId: string;
  scheduledAmountMinor: number;
  scheduledDate: string;
  status: string;
}

interface PayoutScheduleTableProps {
  payouts: Payout[];
  memberNames: Record<string, string>;
}

export function PayoutScheduleTable({
  payouts,
  memberNames,
}: PayoutScheduleTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-background text-muted">
          <tr>
            <th className="px-6 py-3 font-medium">Recipient</th>
            <th className="px-6 py-3 font-medium">Amount</th>
            <th className="px-6 py-3 font-medium">Date</th>
            <th className="px-6 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {payouts.map((p) => (
            <tr key={p._id} className="border-t border-gray-100">
              <td className="px-6 py-4 font-medium text-secondary">
                {memberNames[p.recipientId] ?? p.recipientId.slice(0, 8)}
              </td>
              <td className="px-6 py-4 text-secondary">
                {formatKES(p.scheduledAmountMinor)}
              </td>
              <td className="px-6 py-4 text-muted">
                {new Date(p.scheduledDate).toLocaleDateString("en-KE", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td className="px-6 py-4">
                <StatusBadge status={p.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    scheduled: "bg-gray-100 text-gray-700",
    eligible: "bg-blue-100 text-blue-700",
    pending_approval: "bg-amber-100 text-amber-700",
    approved: "bg-indigo-100 text-indigo-700",
    processing: "bg-purple-100 text-purple-700",
    paid: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
    cancelled: "bg-gray-100 text-gray-500",
  };
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {status.replace("_", " ")}
    </span>
  );
}