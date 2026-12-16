interface MpesaAccessTokenResponse {
  access_token: string;
  expires_in: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getMpesaAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const consumerKey = process.env.MPESA_CONSUMER_KEY!;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET!;
  const baseUrl =
    process.env.MPESA_ENV === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

  const res = await fetch(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: "GET",
      headers: { Authorization: `Basic ${auth}` },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error(`M-Pesa auth failed: ${res.status}`);
  }

  const data = (await res.json()) as MpesaAccessTokenResponse;
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (parseInt(data.expires_in, 10) - 60) * 1000,
  };

  return cachedToken.token;
}

export function getMpesaBaseUrl(): string {
  return process.env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

export function getShortcode(): string {
  return process.env.MPESA_SHORTCODE!;
}

export function getPasskey(): string {
  return process.env.MPESA_PASSKEY!;
}

export function getCallbackUrl(): string {
  return `${process.env.APP_URL}/api/mpesa/c2b/callback`;
}

export function getB2CResultUrl(): string {
  return `${process.env.APP_URL}/api/mpesa/b2c/result`;
}

export function getB2CTimeoutUrl(): string {
  return `${process.env.APP_URL}/api/mpesa/b2c/timeout`;
}