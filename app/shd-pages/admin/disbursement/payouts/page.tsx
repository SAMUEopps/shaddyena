'use client';

import { useAuth } from '@/shd-contexts/AuthContext';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  RATE_PER_REFERRAL,
  MIN_REFERRALS_FOR_PAYOUT,
  computeEligibility,
  PayoutEligibility,
} from '@/shd-lib/lib/referralPayout';
import Link from 'next/link';


type ReferralUser = {
  _id: string;
  name: string;
  email: string;
  phoneNumber: string;
  referralCode: string;
  referrals: string[];
  createdAt: string;
};

type Payout = {
  _id: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  method: 'MPESA' | 'BANK';
  reference: string;
  transactionId?: string;
  errorMessage?: string;
  createdAt: string;
  marketerId?: { _id: string; name: string; email: string; phoneNumber: string } | string;
};

type Row = ReferralUser & {
  eligibility: PayoutEligibility;
  hasPending: boolean;
};

export default function AdminPayoutsPage() {
  const { user, token, organizationId, isLoading: authLoading } = useAuth();
  const adminUserId = user?.id ?? null;
  const activeOrganizationId = organizationId ?? user?.organizationId ?? null;

  const [rows, setRows] = useState<Row[]>([]);
  const [walletAvailable, setWalletAvailable] = useState(0);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [showOnlyEligible, setShowOnlyEligible] = useState(true);
  const [search, setSearch] = useState('');

  // Selection & payout state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [overrides, setOverrides] = useState<Record<string, { amount?: string; phone?: string; remarks?: string }>>({});
  const [paying, setPaying] = useState(false);

  // Recent payouts for the "history" panel
  const [payouts, setPayouts] = useState<Payout[]>([]);

  const tokenRef = useRef<string | null>(token);
  useEffect(() => { tokenRef.current = token; }, [token]);
  const orgRef = useRef<string | null>(activeOrganizationId);
  useEffect(() => { orgRef.current = activeOrganizationId; }, [activeOrganizationId]);

  /* ---------- Load wallet ---------- */
  const loadWallet = useCallback(async () => {
    const t = tokenRef.current;
    const orgId = orgRef.current;
    if (authLoading || !t || !orgId) return;
    const res = await fetch(
      `/api/admin/wallet/summary?organizationId=${encodeURIComponent(orgId)}`,
      { headers: { Authorization: `Bearer ${t}` }, cache: 'no-store' }
    );
    const data = await res.json();
    if (res.ok) setWalletAvailable(data.wallet?.availableBalance ?? 0);
  }, [authLoading]);

  /* ---------- Load payouts (all, recent) ---------- */
  const loadPayouts = useCallback(async () => {
    const t = tokenRef.current;
    if (!t) return;
    const res = await fetch(`/api/admin/wallet/payouts?limit=100`, {
      headers: { Authorization: `Bearer ${t}` },
      cache: 'no-store',
    });
    const data = await res.json();
    if (res.ok) setPayouts(data.payouts || []);
  }, []);

  /* ---------- Load referral users + merge eligibility ---------- */
  const loadRows = useCallback(async () => {
    const t = tokenRef.current;
    if (authLoading || !t) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        hasReferred: 'true',
        sortBy: 'referrals',
        sortOrder: 'desc',
      });
      const [usersRes, payoutsRes] = await Promise.all([
        fetch(`/api/shd-api/api/admin/referrals?${params}`, {
          headers: { Authorization: `Bearer ${t}` },
          cache: 'no-store',
        }),
        fetch(`/api/admin/wallet/payouts?limit=500`, {
          headers: { Authorization: `Bearer ${t}` },
          cache: 'no-store',
        }),
      ]);

      const usersData = await usersRes.json();
      const payoutsData = await payoutsRes.json();
      if (!usersRes.ok) throw new Error(usersData.error || 'Failed to load referrals');

      const users: ReferralUser[] = usersData.referrals ?? [];
      const allPayouts: Payout[] = payoutsData.payouts ?? [];

      // Group payouts by marketerId
      const paidBy: Record<string, number> = {};
      const pendingBy: Record<string, boolean> = {};
      for (const p of allPayouts) {
        const id = typeof p.marketerId === 'string' ? p.marketerId : p.marketerId?._id;
        if (!id) continue;
        if (p.status === 'completed') paidBy[id] = (paidBy[id] ?? 0) + p.amount;
        if (p.status === 'pending' || p.status === 'processing') pendingBy[id] = true;
      }

      const merged: Row[] = users.map((u) => ({
        ...u,
        hasPending: !!pendingBy[u._id],
        eligibility: computeEligibility(
          u.referrals.length,
          paidBy[u._id] ?? 0,
          !!pendingBy[u._id],
          !!u.phoneNumber
        ),
      }));

      setRows(merged);
      setPayouts(allPayouts.slice(0, 100));
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to load' });
    } finally {
      setLoading(false);
    }
  }, [authLoading]);

  useEffect(() => {
    if (authLoading || !token || !activeOrganizationId) return;
    void loadWallet();
    void loadRows();
  }, [authLoading, token, activeOrganizationId, loadWallet, loadRows]);

  /* ---------- Poll while pending payouts exist ---------- */
  const hasPending = payouts.some((p) => p.status === 'pending' || p.status === 'processing');
  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(() => {
      void loadRows();
      void loadWallet();
    }, 30000);
    return () => clearInterval(t);
  }, [hasPending, loadRows, loadWallet]);

  /* ---------- Derived filtered rows ---------- */
  const filtered = useMemo(() => {
    let out = rows;
    if (showOnlyEligible) {
      out = out.filter((r) => r.eligibility.eligible || r.eligibility.reason === 'pending_payout');
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phoneNumber.toLowerCase().includes(q) ||
          r.referralCode.toLowerCase().includes(q)
      );
    }
    return out;
  }, [rows, showOnlyEligible, search]);

  const eligibleRows = useMemo(
    () => filtered.filter((r) => r.eligibility.eligible),
    [filtered]
  );

  const selectedRows = useMemo(
    () => eligibleRows.filter((r) => selectedIds.has(r._id)),
    [eligibleRows, selectedIds]
  );

  const totalSelectedAmount = selectedRows.reduce(
    (s, r) => s + (Number(overrides[r._id]?.amount ?? r.eligibility.amountRemaining) || 0),
    0
  );

  /* ---------- Selection helpers ---------- */
  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function selectAllEligible() {
    setSelectedIds(new Set(eligibleRows.map((r) => r._id)));
  }
  function clearSelection() {
    setSelectedIds(new Set());
    setOverrides({});
  }

  /* ---------- Single payout ---------- */
  async function payOne(row: Row) {
    const amt = Number(overrides[row._id]?.amount ?? row.eligibility.amountRemaining);
    const phone = overrides[row._id]?.phone ?? row.phoneNumber;
    const remarks = overrides[row._id]?.remarks;
    if (!amt || amt <= 0) return setMsg({ type: 'err', text: 'Invalid amount' });
    if (amt > walletAvailable) return setMsg({ type: 'err', text: 'Exceeds wallet balance' });
    setMsg(null);
    setPaying(true);
    try {
      const res = await fetch('/api/admin/wallet/payout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          adminUserId,
          organizationId: activeOrganizationId,
          marketerId: row._id,
          amount: amt,
          phoneNumber: phone || undefined,
          remarks,
          idempotencyKey: `payout-${row._id}-${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg({ type: 'ok', text: `Payout sent to ${row.name}.` });
      setSelectedIds((s) => { const n = new Set(s); n.delete(row._id); return n; });
      await Promise.all([loadRows(), loadWallet()]);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    } finally {
      setPaying(false);
    }
  }

  /* ---------- Batch payout (sequential) ---------- */
  async function paySelected() {
    if (!selectedRows.length) return;
    if (totalSelectedAmount > walletAvailable) {
      return setMsg({ type: 'err', text: 'Total exceeds wallet balance' });
    }
    setMsg(null);
    setPaying(true);
    const results: string[] = [];
    for (const row of selectedRows) {
      try {
        const amt = Number(overrides[row._id]?.amount ?? row.eligibility.amountRemaining);
        const phone = overrides[row._id]?.phone ?? row.phoneNumber;
        const res = await fetch('/api/admin/wallet/payout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            adminUserId,
            organizationId: activeOrganizationId,
            marketerId: row._id,
            amount: amt,
            phoneNumber: phone || undefined,
            remarks: overrides[row._id]?.remarks,
            idempotencyKey: `payout-${row._id}-${Date.now()}`,
          }),
        });
        const data = await res.json();
        results.push(res.ok ? `✓ ${row.name}` : `✗ ${row.name}: ${data.error}`);
      } catch (e: any) {
        results.push(`✗ ${row.name}: ${e.message}`);
      }
    }
    setMsg({
      type: results.some((r) => r.startsWith('✗')) ? 'err' : 'ok',
      text: results.join(' · '),
    });
    clearSelection();
    await Promise.all([loadRows(), loadWallet()]);
    setPaying(false);
  }

  /* ---------- Render ---------- */
  return (
    <main className="container p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <Link href="/shd-pages/admin/disbursement" className="text-sm text-muted hover:underline">
            ← Back to wallet
          </Link>
          <h1 className="text-2xl font-bold text-secondary mt-1">Manage referral payouts</h1>
          <p className="text-sm text-muted">
            Users become eligible after {MIN_REFERRALS_FOR_PAYOUT} referrals
            (KES {MIN_REFERRALS_FOR_PAYOUT * RATE_PER_REFERRAL} owed). Wallet available: KES{' '}
            {walletAvailable.toLocaleString()}
          </p>
        </div>
        <button
          onClick={() => { void loadRows(); void loadWallet(); }}
          className="px-4 py-2 rounded-xl bg-primary text-white hover:opacity-90"
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      {msg && (
        <div className={`rounded-xl p-3 text-sm ${
          msg.type === 'ok'
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>{msg.text}</div>
      )}

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3">
        <input
          className="rounded-xl border px-3 py-2 text-sm flex-1 min-w-[220px]"
          placeholder="Search name, email, phone, code…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showOnlyEligible}
            onChange={(e) => setShowOnlyEligible(e.target.checked)}
          />
          Only eligible
        </label>
        <button onClick={selectAllEligible} className="text-sm px-3 py-2 rounded-xl border">
          Select all eligible ({eligibleRows.length})
        </button>
        {selectedIds.size > 0 && (
          <button onClick={clearSelection} className="text-sm px-3 py-2 rounded-xl border">
            Clear ({selectedIds.size})
          </button>
        )}
      </section>

      {/* Batch action bar */}
      {selectedIds.size > 0 && (
        <section className="bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-center justify-between text-sm">
          <span>
            {selectedIds.size} selected · total KES {totalSelectedAmount.toLocaleString()}
            {totalSelectedAmount > walletAvailable && (
              <span className="text-red-600 ml-2">⚠ exceeds wallet</span>
            )}
          </span>
          <button
            onClick={paySelected}
            disabled={paying || totalSelectedAmount > walletAvailable}
            className="px-4 py-2 rounded-xl bg-secondary text-white disabled:opacity-50"
          >
            {paying ? 'Sending…' : 'Send selected payouts'}
          </button>
        </section>
      )}

      {/* Table */}
      <section className="bg-white rounded-2xl p-5 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr>
              <th className="py-2 w-8"></th>
              <th>User</th>
              <th>Phone</th>
              <th>Referrals</th>
              <th>Owed</th>
              <th>Paid</th>
              <th>Remaining</th>
              <th>Status</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const e = r.eligibility;
              const isSelected = selectedIds.has(r._id);
              return (
                <tr key={r._id} className={`border-t ${e.eligible ? '' : 'opacity-60'}`}>
                  <td className="py-2">
                    <input
                      type="checkbox"
                      disabled={!e.eligible || r.hasPending}
                      checked={isSelected}
                      onChange={() => toggleSelect(r._id)}
                    />
                  </td>
                  <td>
                    <div className="font-semibold">{r.name}</div>
                    <div className="text-xs text-muted">{r.email}</div>
                  </td>
                  <td className="font-mono text-xs">{r.phoneNumber || '—'}</td>
                  <td>{r.referrals.length}</td>
                  <td>KES {e.amountOwed.toLocaleString()}</td>
                  <td>KES {e.amountPaid.toLocaleString()}</td>
                  <td className="font-semibold">
                    KES {e.amountRemaining.toLocaleString()}
                  </td>
                  <td>
                    <EligibilityPill eligibility={e} />
                  </td>
                  <td>
                    {e.eligible && (
                      <input
                        type="number"
                        className="w-24 rounded-lg border px-2 py-1 text-xs"
                        value={overrides[r._id]?.amount ?? String(e.amountRemaining)}
                        onChange={(ev) =>
                          setOverrides((o) => ({
                            ...o,
                            [r._id]: { ...o[r._id], amount: ev.target.value },
                          }))
                        }
                      />
                    )}
                  </td>
                  <td>
                    {e.eligible && (
                      <button
                        onClick={() => payOne(r)}
                        disabled={paying}
                        className="text-xs px-2 py-1 rounded-lg bg-secondary text-white disabled:opacity-50"
                      >
                        Pay
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="text-center text-muted py-6">
                  {showOnlyEligible
                    ? `No users have reached ${MIN_REFERRALS_FOR_PAYOUT} referrals yet.`
                    : 'No users found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function EligibilityPill({ eligibility }: { eligibility: PayoutEligibility }) {
  const map: Record<PayoutEligibility['reason'], { label: string; cls: string }> = {
    ok: { label: 'Eligible', cls: 'bg-green-100 text-green-700' },
    below_threshold: {
      label: `${eligibility.referralsUntilEligible} more to unlock`,
      cls: 'bg-yellow-100 text-yellow-700',
    },
    no_phone: { label: 'No phone', cls: 'bg-red-100 text-red-700' },
    already_paid: { label: 'Paid up', cls: 'bg-gray-100 text-gray-700' },
    pending_payout: { label: 'Payout pending', cls: 'bg-blue-100 text-blue-700' },
  };
  const { label, cls } = map[eligibility.reason];
  return <span className={`px-2 py-0.5 rounded-full text-xs ${cls}`}>{label}</span>;
}