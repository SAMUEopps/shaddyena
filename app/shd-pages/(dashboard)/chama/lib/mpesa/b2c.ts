import {
  getMpesaAccessToken,
  getB2CResultUrl,
  getB2CTimeoutUrl,
  getMpesaBaseUrl,
  getShortcode,
} from "./client";

export interface B2CRequest {
  phone: string; // 2547XXXXXXXX
  amountKes: number;
  remarks: string;
  occasion?: string;
  commandId?: "BusinessPayment" | "SalaryPayment" | "PromotionPayment";
}

export async function initiateB2C(req: B2CRequest) {
  const token = await getMpesaAccessToken();

  const body = {
    OriginatorConversationID: crypto.randomUUID(),
    InitiatorName: process.env.MPESA_INITIATOR_NAME!,
    SecurityCredential: process.env.MPESA_SECURITY_CREDENTIAL!,
    CommandID: req.commandId ?? "BusinessPayment",
    Amount: Math.round(req.amountKes),
    PartyA: getShortcode(),
    PartyB: req.phone,
    Remarks: req.remarks,
    Occasion: req.occasion,
    QueueTimeOutURL: getB2CTimeoutUrl(),
    ResultURL: getB2CResultUrl(),
  };

  const res = await fetch(`${getMpesaBaseUrl()}/mpesa/b2c/v1/paymentrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`B2C failed: ${res.status} ${text}`);
  }

  return res.json();
}