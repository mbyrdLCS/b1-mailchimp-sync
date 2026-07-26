import { verifyWebhookSignature } from "@/lib/auth";
import { syncPersonById, archivePersonByEmail } from "@/lib/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();

  if (!verifyWebhookSignature(raw, req.headers.get("x-b1-webhook-signature"))) {
    return Response.json({ ok: false, error: "bad signature" }, { status: 401 });
  }

  let payload: { event?: string; data?: { id?: string; contactInfo?: { email?: string } } };
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const event = payload.event ?? "";
  const personId = payload.data?.id;

  try {
    if (event === "person.destroyed") {
      const email = payload.data?.contactInfo?.email;
      const result = await archivePersonByEmail(email ?? "");
      return Response.json({ ok: true, event, ...result });
    }

    if (event === "person.created" || event === "person.updated") {
      if (!personId) return Response.json({ ok: false, error: "no person id" }, { status: 400 });
      const result = await syncPersonById(personId);
      return Response.json({ ok: true, event, ...result });
    }

    // Ignore other event types
    return Response.json({ ok: true, event, action: "ignored" });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
