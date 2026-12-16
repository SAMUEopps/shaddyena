import { getMpesaAccessToken, getCallbackUrl, getShortcode } from "./client";

export async function registerC2BUrls() {
  const token = await getMpesaAccessToken();
  const baseUrl =
    process.env.MPESA_ENV === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

  const res = await fetch(`${baseUrl}/mpesa/c2b/v1/registerurl`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ShortCode: getShortcode(),
      ResponseType: "Completed",
      ConfirmationURL: `${process.env.APP_URL}/api/mpesa/c2b/confirmation`,
      ValidationURL: `${process.env.APP_URL}/api/mpesa/c2b/validation`,
    }),
  });

  return res.json();
}

export interface C2BCallbackBody {
  TransactionType: string;
  TransID: string;
  TransTime: string;
  TransAmount: string;
  BusinessShortCode: string;
  BillRefNumber: string;
  InvoiceNumber?: string;
  MSISDN: string;
  FirstName?: string;
  MiddleName?: string;
  LastName?: string;
}

/**
 * Parse BillRefNumber into structured reference.
 * Convention: SHAD-<groupId short>-<cycleId short>-<userId short>
 * Or simpler: use a payment reference table.
 */
export function parsePaymentReference(ref: string): {
  type: "chama_contribution" | "investment_commitment" | "unknown";
  metadata: Record<string, string>;
} {
  if (ref.startsWith("CHAMA-")) {
    const [, cycleId, userId] = ref.split("-");
    return { type: "chama_contribution", metadata: { cycleId, userId } };
  }
  if (ref.startsWith("INV-")) {
    const [, projectId, userId] = ref.split("-");
    return { type: "investment_commitment", metadata: { projectId, userId } };
  }
  return { type: "unknown", metadata: {} };
}