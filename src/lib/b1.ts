const BASE = "https://api.churchapps.org";
const KEY = process.env.B1_API_KEY;
const CHURCH_ID = process.env.B1_CHURCH_ID;

export type B1Person = {
  id: string;
  name: { first?: string | null; last?: string | null };
  contactInfo?: { email?: string | null };
  campusId?: string | null;
  membershipStatus?: string | null;
};

async function b1Fetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!KEY) throw new Error("B1_API_KEY is not set");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${KEY}`,
      "X-ChurchId": CHURCH_ID ?? "",
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`B1 ${path} -> ${res.status}: ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

export async function b1GetPerson(id: string): Promise<B1Person> {
  return b1Fetch<B1Person>(`/membership/people/${id}`);
}

export async function b1ListCampuses(): Promise<{ id: string; name: string }[]> {
  return b1Fetch<{ id: string; name: string }[]>("/membership/campuses");
}

// Pages through all people in B1. Calls onBatch for each page.
export async function b1AllPeople(
  onBatch: (people: B1Person[]) => Promise<void>
): Promise<number> {
  let offset = 0;
  const limit = 100;
  let total = 0;
  while (true) {
    const page = await b1Fetch<B1Person[]>(
      `/membership/people?limit=${limit}&offset=${offset}`
    );
    if (!page || page.length === 0) break;
    await onBatch(page);
    total += page.length;
    if (page.length < limit) break;
    offset += limit;
  }
  return total;
}
