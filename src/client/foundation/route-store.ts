import type { DBSchema } from "idb";
import { abortTransaction, localDatabase, broadcast, openChannel } from "./database";
import { canonicalGeometry, ROUTE_QUOTA, type RouteGeometry } from "../../shared/routes";
import { workspaceIdentity } from "../../shared/families";

export type StoredGeometry = {
  workspace: string;
  id: string;
  canonical: string;
  bytes: number;
};
interface RouteDB extends DBSchema {
  geometry: { key: [string, string]; value: StoredGeometry; indexes: { workspace: string } };
}
const database = localDatabase<RouteDB>("voltura-places-routes", 1, (db) => {
  db.createObjectStore("geometry", { keyPath: ["workspace", "id"] }).createIndex(
    "workspace",
    "workspace",
  );
});

const channel = openChannel("places-route-files");

export function watchGeometry(workspace: string, id: string | null, refresh: () => void) {
  const receive = (data: { workspace?: string; id?: string }) => {
    if (data?.workspace === workspace && (id === null || data.id === id)) {
      refresh();
    }
  };

  const local = (event: Event) => receive((event as CustomEvent).detail);

  const remote = (event: MessageEvent) => receive(event.data);

  window.addEventListener("places-route-files", local);
  channel?.addEventListener("message", remote);

  return () => {
    window.removeEventListener("places-route-files", local);
    channel?.removeEventListener("message", remote);
  };
}

export async function workspaceGeometryIds(workspace: string) {
  const keys = await (await database()).getAllKeysFromIndex("geometry", "workspace", workspace);

  return new Set(keys.map((key) => key[1]));
}

export async function getGeometry(workspace: string, id: string) {
  return (await database()).get("geometry", [workspace, id]);
}

export async function geometryUsage(workspace: string) {
  const db = await database();
  let total = 0;
  let cursor = await db.transaction("geometry").store.index("workspace").openCursor(workspace);
  while (cursor) {
    total += cursor.value.bytes;
    cursor = await cursor.continue();
  }

  return total;
}

export async function putGeometry(workspace: string, input: RouteGeometry, isCurrent = () => true) {
  const validated = await canonicalGeometry(input);
  await storeValidatedGeometry(workspace, [validated], isCurrent);

  return validated;
}

// Validate the whole import against retained paths before inserting any of
// them. The read and all inserts share one transaction, including across tabs.
export async function storeValidatedGeometry(
  workspace: string,
  paths: readonly Pick<
    Awaited<ReturnType<typeof canonicalGeometry>>,
    "id" | "canonical" | "bytes"
  >[],
  isCurrent: () => boolean,
) {
  if (!isCurrent()) {
    throw new Error("accountChanged");
  }
  if (!paths.length) {
    return;
  }
  const pending = new Map(paths.map((p) => [p.id, p]));
  const db = await database();
  const tx = db.transaction("geometry", "readwrite");
  try {
    let total = 0;
    let cursor = await tx.store.index("workspace").openCursor(workspace);
    while (cursor) {
      const existing = cursor.value;
      const path = pending.get(existing.id);
      if (path && (path.canonical !== existing.canonical || path.bytes !== existing.bytes)) {
        // A validated copy can repair damaged cached bytes with the same content ID.
        if (!isCurrent()) {
          throw new Error("accountChanged");
        }
        await cursor.delete();
      } else {
        total += existing.bytes;
        pending.delete(existing.id);
      }
      cursor = await cursor.continue();
    }
    for (const path of pending.values()) {
      total += path.bytes;
    }
    if (total > ROUTE_QUOTA) {
      throw new Error("routeQuota");
    }
    for (const { id, canonical, bytes } of pending.values()) {
      if (!isCurrent()) {
        throw new Error("accountChanged");
      }
      await tx.store.add({ workspace, id, canonical, bytes });
    }
    if (!isCurrent()) {
      throw new Error("accountChanged");
    }
    await tx.done;
  } catch (error) {
    await abortTransaction(tx);
    throw error;
  }

  for (const id of pending.keys()) {
    const detail = { workspace, id };
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("places-route-files", { detail }));
    }
    broadcast(channel, detail);
  }
}

export async function clearGeometry(workspace: string, account = false) {
  const db = await database();
  const tx = db.transaction("geometry", "readwrite");
  try {
    await tx.store.delete(IDBKeyRange.bound([workspace], [workspace, []]));
    if (account) {
      const prefix = `family:${workspace}:`;
      for (const key of await tx.store.getAllKeys(
        IDBKeyRange.bound([prefix], [prefix + "\uffff"]),
      )) {
        if (workspaceIdentity(key[0]).account === workspace) {
          await tx.store.delete(key);
        }
      }
    }
    await tx.done;
  } catch (error) {
    await abortTransaction(tx);
    throw error;
  }
}
