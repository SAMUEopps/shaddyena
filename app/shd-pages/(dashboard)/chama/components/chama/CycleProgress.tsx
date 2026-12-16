"use client";

import { formatKES } from "../../lib/finance/money";



interface CycleProgressProps {
  financials: {
    confirmedTotalMinor: number;
    paidOutMinor: number;
    reservedMinor: number;
    availableMinor: number;
  };
  expectedTotalMinor: number;
}

export function CycleProgress({
  financials,
  expectedTotalMinor,
}: CycleProgressProps) {
  const progress =
    expectedTotalMinor > 0
      ? Math.min(100, (financials.confirmedTotalMinor / expectedTotalMinor) * 100)
      : 0;

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="text-sm font-medium text-muted">Collection Progress</h3>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-secondary">
          {formatKES(financials.confirmedTotalMinor)}
        </span>
        <span className="text-sm text-muted">
          / {formatKES(expectedTotalMinor)}
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-gray-100 pt-4">
        <div>
          <p className="text-xs text-muted">Paid Out</p>
          <p className="mt-1 font-semibold text-secondary">
            {formatKES(financials.paidOutMinor)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted">Reserved</p>
          <p className="mt-1 font-semibold text-secondary">
            {formatKES(financials.reservedMinor)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted">Available</p>
          <p className="mt-1 font-semibold text-primary">
            {formatKES(financials.availableMinor)}
          </p>
        </div>
      </div>
    </div>
  );
}