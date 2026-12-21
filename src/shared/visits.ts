import { digest } from "./digest";
import { workspaceIdentity } from "./families";
import type { Entity, LocalRecord, VisitStatus } from "./model";

export const visitOwner = (workspace: string) => workspaceIdentity(workspace).account;

export async function visitEntity(
  workspace: string,
  placeId: string,
  status: VisitStatus,
  collections?: string[],
): Promise<Extract<Entity, { kind: "visit" }>> {
  const libraryId = workspaceIdentity(workspace).family;
  const id = "visit-" + (await digest(JSON.stringify([libraryId, placeId])));

  return {
    id,
    kind: "visit",
    value: {
      placeId,
      libraryId,
      status,
      // Omission means a status-only edit, including one queued before
      // collections existed. An explicit empty list removes all memberships.
      ...(collections !== undefined ? { collections } : {}),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function visitStatuses(records: LocalRecord[], workspace: string) {
  const libraryId = workspaceIdentity(workspace).family;

  const statuses = new Map<string, VisitStatus>();
  for (const record of records) {
    if (record.kind === "visit" && !record.deleted && record.value.libraryId === libraryId) {
      statuses.set(record.value.placeId, record.value.status);
    }
  }

  return statuses;
}

export function collectionMemberships(records: LocalRecord[], workspace: string) {
  const libraryId = workspaceIdentity(workspace).family;
  const memberships = new Map<string, string[]>();
  for (const r of records) {
    if (
      r.kind === "visit" &&
      !r.deleted &&
      r.value.libraryId === libraryId &&
      r.value.collections?.length
    ) {
      memberships.set(r.value.placeId, r.value.collections);
    }
  }

  return memberships;
}
