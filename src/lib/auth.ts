import crypto from "crypto";

export function verifyCronAuth(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // dev mode
  const provided = req.headers.get("authorization")?.replace("Bearer ", "").trim();
  if (!provided) return false;
  return (
    provided.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(secret))
  );
}

export function verifyWebhookSignature(rawBody: string, provided: string | null): boolean {
  const secret = process.env.B1_WEBHOOK_SECRET;
  if (!secret) return true; // dev mode
  if (!provided) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return (
    expected.length === provided.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided))
  );
}
