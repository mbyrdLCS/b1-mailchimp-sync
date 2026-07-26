import { verifyCronAuth } from "@/lib/auth";
import { b1AllPeople } from "@/lib/b1";
import { syncPerson } from "@/lib/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!verifyCronAuth(req)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let upserted = 0;
  let skipped = 0;
  let errors = 0;

  const total = await b1AllPeople(async (people) => {
    for (const person of people) {
      try {
        const result = await syncPerson(person);
        if (result.action === "upserted") upserted++;
        else skipped++;
      } catch {
        errors++;
      }
    }
  });

  return Response.json({ ok: true, total, upserted, skipped, errors });
}
