import { b1GetPerson, b1ListCampuses, B1Person } from "./b1";
import { mcUpsertMember, mcArchiveMember } from "./mailchimp";

let campusCache: Record<string, string> | null = null;

async function getCampusName(campusId: string | null | undefined): Promise<string | null> {
  if (!campusId) return null;
  if (!campusCache) {
    const campuses = await b1ListCampuses();
    campusCache = Object.fromEntries(campuses.map((c) => [c.id, c.name]));
  }
  return campusCache[campusId] ?? null;
}

export async function syncPerson(person: B1Person): Promise<{ action: string; email: string }> {
  const email = person.contactInfo?.email;
  if (!email) return { action: "skipped-no-email", email: "" };

  const campus = await getCampusName(person.campusId);

  await mcUpsertMember({
    email,
    firstName: person.name?.first,
    lastName: person.name?.last,
    campus,
    membershipStatus: person.membershipStatus,
  });

  return { action: "upserted", email };
}

export async function syncPersonById(id: string): Promise<{ action: string; email: string }> {
  const person = await b1GetPerson(id);
  return syncPerson(person);
}

export async function archivePersonByEmail(email: string): Promise<{ action: string; email: string }> {
  if (!email) return { action: "skipped-no-email", email: "" };
  await mcArchiveMember(email);
  return { action: "archived", email };
}
