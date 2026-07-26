import crypto from "crypto";

const API_KEY = process.env.MAILCHIMP_API_KEY;
const AUDIENCE_ID = process.env.MAILCHIMP_AUDIENCE_ID;
const SERVER = process.env.MAILCHIMP_SERVER_PREFIX; // e.g. "us14"

const BASE = `https://${SERVER}.api.mailchimp.com/3.0`;

async function mcFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  if (!API_KEY || !SERVER) throw new Error("Mailchimp env vars not set");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  // 404 on a member just means they don't exist yet — not a real error
  if (res.status === 404) return null as T;
  if (!res.ok) throw new Error(`Mailchimp ${path} -> ${res.status}: ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

function subscriberHash(email: string): string {
  return crypto.createHash("md5").update(email.toLowerCase()).digest("hex");
}

export type McStatus = "subscribed" | "unsubscribed" | "archived";

export async function mcUpsertMember(opts: {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  campus?: string | null;
  membershipStatus?: string | null;
  status?: McStatus;
}): Promise<void> {
  const hash = subscriberHash(opts.email);
  const tags: string[] = [];
  if (opts.campus) tags.push(opts.campus);

  const body: Record<string, unknown> = {
    email_address: opts.email,
    status_if_new: opts.status ?? "subscribed",
    merge_fields: {
      FNAME: opts.firstName ?? "",
      LNAME: opts.lastName ?? "",
      MSTATUS: opts.membershipStatus ?? "",
    },
  };

  await mcFetch(`/lists/${AUDIENCE_ID}/members/${hash}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

  // Apply campus tag if we have one
  if (tags.length > 0) {
    await mcFetch(`/lists/${AUDIENCE_ID}/members/${hash}/tags`, {
      method: "POST",
      body: JSON.stringify({ tags: tags.map((t) => ({ name: t, status: "active" })) }),
    });
  }
}

export async function mcArchiveMember(email: string): Promise<void> {
  const hash = subscriberHash(email);
  await mcFetch(`/lists/${AUDIENCE_ID}/members/${hash}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "archived" }),
  });
}
