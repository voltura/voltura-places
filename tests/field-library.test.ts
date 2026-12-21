import { uniqueCollectionNames } from "../src/shared/model";
import {
  livePlaces,
  selectPlaces,
  defaultFilters,
} from "../src/client/foundation/library-selectors";
import "fake-indexeddb/auto";
import { beforeEach, afterEach, test, expect, vi } from "vitest";
import { readFile } from "node:fs/promises";
import {
  saveEntity,
  deleteEntity,
  readWorkspace,
  mergeSnapshot,
  reconcileAccount,
  importBackup,
  prepareMutation,
  saveVisit,
} from "../src/client/foundation/library";
import { exportWithPhotos } from "../src/client/foundation/photo-backup";
import { saveCollections } from "../src/client/foundation/collections";
import { collectionMemberships, visitEntity, visitStatuses } from "../src/shared/visits";
import { familyKey } from "../src/shared/families";
import { canonicalGeometry } from "../src/shared/routes";
import { getGeometry, putGeometry, geometryUsage } from "../src/client/foundation/route-store";
import { getPhoto, makeStoredPhoto, putPhotos } from "../src/client/foundation/photo-store";
import type { Mutation, RecordState } from "../src/shared/model";
import { synchronize } from "../src/client/foundation/sync";

const time = Date.parse("2026-10-30T10:00:00Z");
const iso = new Date(time).toISOString();
const place = {
  id: "picnic",
  kind: "place" as const,
  value: {
    name: "Picnic",
    categoryId: "other",
    latitude: 59,
    longitude: 18,
    accuracy: 8,
    capturedAt: iso,
    updatedAt: iso,
  },
  deleted: false,
  revision: 1,
};

async function makeRoute(n: number) {
  const g = await canonicalGeometry({
    version: 1,
    segments: [
      [
        [59, 18, time, 8],
        [59.001, 18 + n, time + 10000, 8],
      ],
    ],
  });
  const route = {
    id: "walk-" + n,
    kind: "route" as const,
    value: {
      ...place.value,
      name: "Walk",
      startedAt: iso,
      stoppedAt: new Date(time + 10000).toISOString(),
      duration: 10000,
      geometryId: g.id,
      ...g.summary,
    },
    deleted: false,
    revision: 1,
  };

  return { g, route };
}

beforeEach(() => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("navigator", { onLine: true });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("a category deleted by a concurrent client cannot break a route backup or mutate the source", async () => {
  const key = crypto.randomUUID();
  const { g, route } = await makeRoute(1);
  const category = {
    id: "trails",
    kind: "category" as const,
    value: { name: "Trails", color: "green" as const },
    deleted: false,
    revision: 1,
  };
  route.value.categoryId = category.id;
  await putGeometry(key, g.geometry);
  const photoId = crypto.randomUUID();
  const stored = await makeStoredPhoto(
    key,
    photoId,
    new Blob([await readFile("tests/fixtures/photo.jpg")]),
  );
  await putPhotos([stored]);
  const pictured = { ...place, value: { ...place.value, categoryId: category.id, photoId } };
  await reconcileAccount(key, [category, route, pictured], false);
  await saveVisit(key, route.id, "visited");
  await saveCollections(key, route.id, ["Winter", "Day trips"], []);
  await mergeSnapshot(key, [{ ...category, deleted: true, revision: 2 }]);
  const original = await readWorkspace(key);
  const backup = await exportWithPhotos(original);
  expect(backup.routes?.[0].value.categoryId).toBe("other");
  expect(original.records.find((r) => r.id === route.id)?.value).toMatchObject({
    categoryId: "trails",
  });
  const full = crypto.randomUUID();
  await putPhotos(
    Array.from({ length: 1000 }, () => ({ ...stored, workspace: full, id: crypto.randomUUID() })),
  );
  await expect(importBackup(full, backup, true)).rejects.toThrow("photoQuota");
  expect(await geometryUsage(full)).toBe(0);
  expect((await readWorkspace(full)).importLease).toBeUndefined();
  // Reusing an existing photo ID in a full library must still work.
  const destination = crypto.randomUUID();
  await putPhotos([
    { ...stored, workspace: destination },
    ...Array.from({ length: 999 }, () => ({
      ...stored,
      workspace: destination,
      id: crypto.randomUUID(),
    })),
  ]);
  await importBackup(destination, backup, true);
  await importBackup(destination, backup, true);
  expect(await geometryUsage(destination)).toBe(g.bytes);
  const restored = await readWorkspace(destination);
  expect(restored.records.find((r) => r.id === place.id)?.value).toMatchObject({
    photoId,
    categoryId: "other",
  });
  expect((await getPhoto(destination, photoId))?.hash).toBe(stored.hash);
  expect(restored.records.find((r) => r.id === route.id)?.value).toMatchObject({
    geometryId: g.id,
    categoryId: "other",
  });
  expect(collectionMemberships(restored.records, destination).get(route.id)).toEqual([
    "Winter",
    "Day trips",
  ]);
  expect(visitStatuses(restored.records, destination).get(route.id)).toBe("visited");
  expect((await getGeometry(destination, g.id))?.canonical).toBe(g.canonical);
});

test("membership changes use private records, guard stale edits and survive status changes", async () => {
  const owner = crypto.randomUUID();
  const group = familyKey(owner, crypto.randomUUID());
  await saveEntity(group, place);
  await saveCollections(group, place.id, ["Winter"], []);
  await expect(saveCollections(group, place.id, ["Stale"], [])).rejects.toThrow("placeChanged");
  await expect(saveCollections(group, place.id, ["Winter", "winter"], ["Winter"])).rejects.toThrow(
    "collectionLimit",
  );
  await expect(saveCollections(group, place.id, [], ["Winter"], () => false)).rejects.toThrow(
    "accountChanged",
  );
  await saveVisit(group, place.id, "want");
  const privateRecords = (await readWorkspace(owner)).records;
  expect(collectionMemberships(privateRecords, group).get(place.id)).toEqual(["Winter"]);
  expect(collectionMemberships(privateRecords, owner).size).toBe(0);
  expect((await readWorkspace(group)).records.some((r) => r.kind === "visit")).toBe(false);
  await saveCollections(group, place.id, [], ["Winter"]);
  expect(visitStatuses((await readWorkspace(owner)).records, group).get(place.id)).toBe("want");
});

test.each([true, false])(
  "Replace resets absent private preferences in current backups only, group %s",
  async (group) => {
    const owner = crypto.randomUUID();
    const key = group ? familyKey(owner, crypto.randomUUID()) : owner;
    const other = familyKey(owner, crypto.randomUUID());
    await saveEntity(other, place);
    await saveVisit(other, place.id, "visited");
    await saveEntity(key, place);
    const backup = await exportWithPhotos(await readWorkspace(key));
    expect(backup.visits).toEqual([]);
    await saveVisit(key, place.id, "want");
    await saveCollections(key, place.id, ["Summer"], []);
    for (const [input, replace] of [
      [backup, false],
      [{ ...backup, visits: undefined }, true],
    ] as const) {
      await importBackup(key, input, replace);
      expect(
        collectionMemberships((await readWorkspace(owner)).records, key).get(place.id),
      ).toEqual(["Summer"]);
    }
    await importBackup(key, backup, true);
    const records = (await readWorkspace(owner)).records;
    expect(collectionMemberships(records, key).size).toBe(0);
    expect(visitStatuses(records, key).get(place.id)).toBe("none");
    expect(visitStatuses(records, other).get(place.id)).toBe("visited");
  },
);

test.each([404, 503, 403, 429, 200])(
  "route download failure %s respects recovery boundaries",
  async (status) => {
    const key = crypto.randomUUID();
    const first = await makeRoute(1);
    const second = await makeRoute(2);
    const photoId = crypto.randomUUID();
    const records = [first.route, second.route, { ...place, value: { ...place.value, photoId } }];
    await reconcileAccount(key, records, false);
    const jpeg = await readFile("tests/fixtures/photo.jpg");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const path = String(url);
      if (path.endsWith(first.g.id)) {
        return new Response(status === 200 ? new Uint8Array([0xff, 0xff]) : null, { status });
      }
      if (path.endsWith(second.g.id)) {
        return Response.json(second.g.geometry);
      }
      if (path.endsWith(photoId)) {
        return new Response(jpeg);
      }

      return Response.json({ version: 1, accountId: key, records });
    });
    const statuses: string[] = [];
    await synchronize(key, (s) => statuses.push(s));
    const recovered = [404, 503, 200].includes(status);
    expect(!!(await getGeometry(key, second.g.id))).toBe(recovered);
    expect(!!(await getPhoto(key, photoId))).toBe(recovered);
    expect(statuses.at(-1)).toBe(
      recovered ? "syncRouteUnavailable" : status === 403 ? "syncAccessDenied" : "retryRefresh",
    );
  },
);

test.each([false, true])(
  "upgrading a status-only edit preserves unseen memberships (persisted request: %s)",
  async (sentBeforeUpgrade) => {
    const key = crypto.randomUUID();
    const visit = { ...(await visitEntity(key, place.id, "want")), revision: 2, deleted: false };
    await reconcileAccount(key, [place, visit], false);
    await saveVisit(key, place.id, "visited");
    const oldFlight = sentBeforeUpgrade ? await prepareMutation(key) : undefined;
    const posted: unknown[] = [];
    const updated = (await readWorkspace(key)).records.find((r) => r.id === visit.id)!;
    const remote = { ...visit, revision: 3, value: { ...updated.value, collections: ["Winter"] } };
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (init?.method === "POST") {
        posted.push(JSON.parse(String(init.body)));

        return Response.json({ accountId: key, record: remote });
      }

      return Response.json({ version: 1, accountId: key, records: [place, remote] });
    });
    const statuses: string[] = [];
    await synchronize(key, (s) => statuses.push(s));
    expect(posted).toHaveLength(1);
    if (oldFlight) {
      expect(posted[0]).toEqual(oldFlight.mutation);
    }
    expect(statuses.at(-1)).toBe("synced");
    const data = await readWorkspace(key);
    expect(data.flight).toBeUndefined();
    expect(collectionMemberships(data.records, key).get(place.id)).toEqual(["Winter"]);
    expect(visitStatuses(data.records, key).get(place.id)).toBe("visited");
    await saveCollections(key, place.id, [], ["Winter"]);
    const clearing = await prepareMutation(key);
    expect(clearing?.mutation.entity.value).toMatchObject({ collections: [], status: "visited" });
  },
);

test("a reply cannot substitute a collection when the client sent an explicit list", async () => {
  const key = crypto.randomUUID();
  await reconcileAccount(
    key,
    [
      place,
      { ...(await visitEntity(key, place.id, "want", ["Winter"])), revision: 2, deleted: false },
    ],
    false,
  );
  await saveCollections(key, place.id, ["Summer"], ["Winter"]);
  const pending = await prepareMutation(key);
  vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({
      accountId: key,
      record: {
        ...pending!.mutation.entity,
        value: { ...pending!.mutation.entity.value, collections: ["Other"] },
        deleted: false,
        revision: 3,
      },
    }),
  );
  const statuses: string[] = [];
  await synchronize(key, (s) => statuses.push(s));
  expect(statuses.at(-1)).toBe("syncInvalidResponse");
  expect((await readWorkspace(key)).flight).toEqual(pending);
});

test.each([
  ["route", "restore"],
  ["photo", "restore"],
  ["route", "delete"],
  ["photo", "remove"],
] as const)(
  "a dirty record with a missing %s does not block sync or recovery via %s",
  async (kind, recovery) => {
    const key = crypto.randomUUID();
    const first = await makeRoute(1);
    const second = await makeRoute(2);
    const photoId = crypto.randomUUID();
    const jpeg = await readFile("tests/fixtures/photo.jpg");
    const category = {
      id: "trails",
      kind: "category" as const,
      value: { name: "Trails", color: "green" as const },
      deleted: false,
      revision: 1,
    };
    const broken: RecordState =
      kind === "route"
        ? { ...first.route, value: { ...first.route.value, categoryId: category.id } }
        : { ...place, value: { ...place.value, categoryId: category.id, photoId } };
    const cloud = new Map<string, RecordState>(
      [category, broken, second.route].map((r) => [r.id, r]),
    );
    await reconcileAccount(key, [...cloud.values()], false);
    await deleteEntity(key, category.id);
    await saveEntity(key, { kind: "place", id: "unrelated", value: place.value });
    const posted: Mutation[] = [];
    let available = false;
    let attempts = 0;
    let pulls = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const path = String(url);
      if (init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as Mutation;
        posted.push(body);
        const record = { ...body.entity, revision: body.baseRevision + 1, deleted: body.deleted };
        cloud.set(record.id, record);

        return Response.json({ accountId: key, record });
      }
      if (init?.method === "PUT") {
        return new Response(null, { status: 204 });
      }
      if (path.endsWith(first.g.id) || path.endsWith(photoId)) {
        attempts++;

        return available
          ? kind === "route"
            ? Response.json(first.g.geometry)
            : new Response(jpeg)
          : new Response(null, { status: 404 });
      }
      if (path.endsWith(second.g.id)) {
        return Response.json(second.g.geometry);
      }
      pulls++;

      return Response.json({ version: 1, accountId: key, records: [...cloud.values()] });
    });
    const statuses: string[] = [];
    await synchronize(key, (s) => statuses.push(s));
    expect(posted.map((m) => m.entity.id)).toEqual([category.id, "unrelated"]);
    expect(pulls).toBe(1);
    expect(attempts).toBe(1);
    expect(await getGeometry(key, second.g.id)).toBeDefined();
    expect(statuses.at(-1)).toBe(
      kind === "route" ? "syncRouteUnavailable" : "syncPhotoUnavailable",
    );
    const deferred = (await readWorkspace(key)).deferredFlights!;
    expect(deferred).toHaveLength(1);
    expect(deferred[0].mutation.entity.id).toBe(broken.id);
    await synchronize(key, (s) => statuses.push(s));
    expect(attempts).toBe(2);
    expect((await readWorkspace(key)).deferredFlights).toEqual(deferred);
    if (recovery === "delete") {
      await deleteEntity(key, broken.id);
    } else if (recovery === "remove") {
      await saveEntity(key, {
        id: broken.id,
        kind: "place",
        value: { ...place.value, photoId: null },
      });
    } else {
      available = true;
    }
    await synchronize(key, (s) => statuses.push(s));
    if (recovery === "restore") {
      expect(posted.at(-1)).toEqual(deferred[0].mutation);
    } else {
      expect(attempts).toBe(2);
      expect(posted.at(-1)?.mutationId).not.toBe(deferred[0].mutation.mutationId);
      expect(posted.at(-1)?.baseRevision).toBe(deferred[0].mutation.baseRevision);
      expect(posted.at(-1)?.entity.id).toBe(broken.id);
      if (recovery === "delete") {
        expect(posted.at(-1)?.deleted).toBe(true);
      } else {
        expect(posted.at(-1)?.entity.value).toMatchObject({ photoId: null });
      }
      await synchronize(key, (s) => statuses.push(s));
      expect(attempts).toBe(2);
    }
    expect((await readWorkspace(key)).deferredFlights).toHaveLength(0);
    expect(statuses.at(-1)).toBe("synced");
  },
);

test.each(["route", "photo"] as const)(
  "a full remote %s store leaves other writes, downloads and removal usable",
  async (kind) => {
    const key = crypto.randomUUID();
    await reconcileAccount(key, [], false);
    const { route, g } = await makeRoute(1);
    const photoId = crypto.randomUUID();
    const broken = kind === "route" ? route : { ...place, value: { ...place.value, photoId } };
    if (kind === "route") {
      await putGeometry(key, g.geometry);
    } else {
      await putPhotos([
        await makeStoredPhoto(key, photoId, new Blob([await readFile("tests/fixtures/photo.jpg")])),
      ]);
    }
    await saveEntity(key, broken);
    await saveEntity(key, { kind: "place", id: "unrelated", value: place.value });
    let uploads = 0;
    let pulls = 0;
    const cloud = new Map<string, RecordState>();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (init?.method === "PUT") {
        uploads++;

        return Response.json({ error: kind + "Quota" }, { status: 413 });
      }
      if (init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as Mutation;
        const record = { ...body.entity, revision: body.baseRevision + 1, deleted: body.deleted };
        cloud.set(record.id, record);

        return Response.json({ accountId: key, record });
      }
      pulls++;

      return Response.json({ version: 1, accountId: key, records: [...cloud.values()] });
    });
    const result = vi.fn();
    await synchronize(key, result);
    expect(result).toHaveBeenLastCalledWith("syncLimitReached", {
      routeQuota: kind === "route",
      photoQuota: kind === "photo",
      routes: Number(kind === "route"),
      photos: Number(kind === "photo"),
    });
    expect(uploads).toBe(1);
    expect(pulls).toBe(1);
    expect(cloud.has("unrelated")).toBe(true);
    expect((await readWorkspace(key)).deferredFlights?.[0].attachmentBlocked).toBe(true);
    if (kind === "route") {
      await deleteEntity(key, broken.id);
    } else {
      await saveEntity(key, {
        kind: "place",
        id: broken.id,
        value: { ...place.value, photoId: null },
      });
    }
    await synchronize(key, result);
    expect(uploads).toBe(1);
    expect(pulls).toBe(2);
    expect(result).toHaveBeenLastCalledWith("synced");
    expect((await readWorkspace(key)).records.some((r) => r.dirty)).toBe(false);
  },
);
test("counts distinct missing photos and paths together and clears both on retry", async () => {
  const key = crypto.randomUUID();
  const first = await makeRoute(1);
  const second = await makeRoute(2);
  const photoId = crypto.randomUUID();
  const jpeg = await readFile("tests/fixtures/photo.jpg");
  const records = [
    first.route,
    second.route,
    ...["tree", "bench"].map((id) => ({ ...place, id, value: { ...place.value, photoId } })),
  ];
  await reconcileAccount(key, records, false);
  let usable = false;
  let attempts = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    const path = String(url);
    if (path.endsWith("/sync")) {
      return Response.json({ version: 1, accountId: key, records });
    }
    attempts++;
    if (!usable) {
      return new Response(null, { status: 404 });
    }
    if (path.endsWith(photoId)) {
      return new Response(jpeg);
    }

    return Response.json((path.endsWith(first.g.id) ? first : second).g.geometry);
  });
  const result = vi.fn();
  await synchronize(key, result);
  expect(result).toHaveBeenLastCalledWith("syncFilesPending", {
    routes: 2,
    photos: 1,
    routeQuota: false,
    photoQuota: false,
  });
  expect(attempts).toBe(3);
  usable = true;
  await synchronize(key, result);
  expect(result).toHaveBeenLastCalledWith("synced");
  expect(attempts).toBe(6);
});

test("collection choices and filters use the same normalized keys without rewriting stored names", async () => {
  const key = crypto.randomUUID();
  await saveEntity(key, place);
  await saveEntity(key, { ...place, id: "tea" });
  const memberships = new Map([
    [place.id, ["A\u030Aland", "Winter"]],
    ["tea", ["åland", "winter"]],
  ]);
  expect(uniqueCollectionNames([...memberships.values()].flat())).toEqual([
    "A\u030Aland",
    "Winter",
  ]);
  const places = livePlaces(await readWorkspace(key));
  for (const collection of ["Åland", "winter", "WINTER"]) {
    expect(
      selectPlaces({
        places,
        categories: [],
        visits: new Map(),
        search: "",
        filter: "all",
        visitFilter: "all",
        sort: "name",
        language: "sv",
        currentPosition: null,
        extra: { ...defaultFilters, collection },
        memberships,
      }),
    ).toHaveLength(2);
  }
});
