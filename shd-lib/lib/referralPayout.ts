// shd-lib/lib/referralPayout.ts
export const RATE_PER_REFERRAL = 5;
export const MIN_REFERRALS_FOR_PAYOUT = 2;          // gate
export const MIN_PAYOUT_AMOUNT = RATE_PER_REFERRAL * MIN_REFERRALS_FOR_PAYOUT; // 500

export type PayoutEligibility = {
  eligible: boolean;
  reason: 'ok' | 'below_threshold' | 'no_phone' | 'already_paid' | 'pending_payout';
  referrals: number;
  amountOwed: number;
  amountPaid: number;        // sum of completed payouts for this user
  amountRemaining: number;   // owed - paid
  referralsUntilEligible: number;
};

export function computeEligibility(
  referrals: number,
  amountPaid = 0,
  hasPending = false,
  hasPhone = true
): PayoutEligibility {
  const amountOwed = referrals * RATE_PER_REFERRAL;
  const amountRemaining = Math.max(0, amountOwed - amountPaid);
  const referralsUntilEligible = Math.max(0, MIN_REFERRALS_FOR_PAYOUT - referrals);

  let reason: PayoutEligibility['reason'] = 'ok';
  if (hasPending) reason = 'pending_payout';
  else if (!hasPhone) reason = 'no_phone';
  else if (referrals < MIN_REFERRALS_FOR_PAYOUT) reason = 'below_threshold';
  else if (amountRemaining <= 0) reason = 'already_paid';

  return {
    eligible: reason === 'ok',
    reason,
    referrals,
    amountOwed,
    amountPaid,
    amountRemaining,
    referralsUntilEligible,
  };
}