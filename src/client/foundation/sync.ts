import { syncAttachments, type AttachmentIssues } from "./sync-attachments";

export type SyncStatus =
  | "localOnly"
  | "pending"
  | "syncing"
  | "offline"
  | "savedPending"
  | "retryRefresh"
  | "retryUpload"
  | "syncFilesPending"
  | "syncPhotoUnavailable"
  | "syncRouteUnavailable"
  | "syncConflict"
  | "actionRequired"
  | "syncSignIn"
  | "syncAccessDenied"
  | "syncLimitReached"
  | "syncHistoryFull"
  | "syncInvalidResponse"
  | "syncStorageFailed"
  | "syncGroupLocalOnly"
  | "synced"
  | "reconcilePending";
import { api, ApiError } from "./http";
import { sameValue } from "./library-records";
import { syncLimits } from "../../shared/limits";
import { workspaceHeaders } from "../../shared/families";
import { recordSchema, snapshotSchema } from "../../shared/model";
import {
  deferCapacityFlight,
  deferFlight,
  acknowledge,
  mergeSnapshot,
  prepareMutation,
  readWorkspace,
} from "./library";
import { z } from "zod";

const mutationResultSchema = z.object({
  accountId: z.string(),
  record: recordSchema.optional(),
  error: z.string().optional(),
});

export const fetchSnapshot = async (account: string, isCurrent = () => true) => {
  const records = [];
  const ids = new Set<string>();
  let cursor = "";
  for (let page = 0; page < Math.ceil(syncLimits.snapshotRecords / syncLimits.pageSize); page++) {
    if (!isCurrent()) {
      throw new Error("accountChanged");
    }
    const result = snapshotSchema.parse(
      await api(
        `/api/v1/sync${cursor ? `?after=${encodeURIComponent(cursor)}` : ""}`,
        undefined,
        account,
      ),
    );
    if (!isCurrent()) {
      throw new Error("accountChanged");
    }
    if (result.accountId !== account) {
      throw new Error("accountChanged");
    }
    for (const record of result.records) {
      if (ids.has(record.id) || (cursor && record.id <= cursor)) {
        throw new Error("invalidResponse");
      }
      ids.add(record.id);
    }
    records.push(...result.records);
    if (result.nextCursor == null) {
      return { version: 1 as const, accountId: account, records };
    }
    if (
      !result.records.length ||
      result.nextCursor !== result.records.at(-1)!.id ||
      result.records.some((record) => record.id > result.nextCursor!)
    ) {
      throw new Error("invalidResponse");
    }
    cursor = result.nextCursor;
  }
  throw new Error("libraryLimit");
};

export function temporarySyncFailure(error: unknown) {
  return (
    error instanceof TypeError ||
    (error instanceof DOMException && ["TimeoutError", "NetworkError"].includes(error.name)) ||
    (error instanceof ApiError && (error.status >= 500 || [408, 429].includes(error.status)))
  );
}

export function syncFailureStatus(error: unknown): SyncStatus {
  if (!navigator.onLine) {
    return "offline";
  }
  if (error instanceof ApiError) {
    if ([401, 409].includes(error.status)) {
      return "syncSignIn";
    }
    if (error.status === 403) {
      return "syncAccessDenied";
    }
    if (error.status === 413) {
      return "syncLimitReached";
    }
  }
  if (error instanceof z.ZodError || error instanceof SyntaxError) {
    return "syncInvalidResponse";
  }
  if (
    error instanceof DOMException &&
    [
      "QuotaExceededError",
      "InvalidStateError",
      "UnknownError",
      "AbortError",
      "NotReadableError",
    ].includes(error.name)
  ) {
    return "syncStorageFailed";
  }
  if (error instanceof Error) {
    if (error.message === "routeQuota" || error.message === "photoQuota") {
      return "syncStorageFailed";
    }
    if (error.message === "accountChanged") {
      return "syncSignIn";
    }
    if (error.message === "invalidResponse") {
      return "syncInvalidResponse";
    }
    if (["libraryLimit", "photoQuota", "routeQuota"].includes(error.message)) {
      return "syncLimitReached";
    }
    if (error.message === "syncBusy") {
      return "pending";
    }
    if (error.message === "photoUnavailable") {
      return "syncPhotoUnavailable";
    }
  }

  return temporarySyncFailure(error) ? "retryRefresh" : "actionRequired";
}

type StatusListener = (status: SyncStatus, issues?: AttachmentIssues) => void;

const running = new Map<string, Promise<void>>();
const requestedAgain = new Map<
  string,
  {
    onStatus: StatusListener;
    isCurrent: () => boolean;
  }[]
>();

export async function synchronizeAndWait(
  account: string,
  onStatus: StatusListener,
  isCurrent = () => true,
) {
  let previous;
  while ((previous = running.get(account))) {
    await previous;
    if (!isCurrent()) {
      return;
    }
  }
  await synchronize(account, onStatus, isCurrent);
}

export async function synchronize(
  account: string,
  onStatus: StatusListener,
  isCurrent: () => boolean = () => true,
) {
  if (!isCurrent()) {
    return;
  }
  const previous = running.get(account);
  if (previous) {
    const queued = (requestedAgain.get(account) ?? []).filter((request) => request.isCurrent());
    if (!queued.some((request) => request.isCurrent === isCurrent)) {
      queued.push({ onStatus, isCurrent });
    }
    requestedAgain.set(account, queued);

    return;
  }
  let complete!: () => void;
  const completion = new Promise<void>((resolve) => {
    complete = resolve;
  });
  running.set(account, completion);

  const run = async () => {
    try {
      if (!isCurrent()) {
        return;
      }
      if (!(await readWorkspace(account)).reconciled) {
        return;
      }
      if (!isCurrent()) {
        return;
      }
      if (!navigator.onLine) {
        onStatus("offline");

        return;
      }
      onStatus("syncing");
      // Persist exact request bodies before network access. A lost response retries the same ID/body.
      let repairedPhotoFlight: string | undefined;
      let retrySnapshotLimit = true;
      const attachments = syncAttachments(account, isCurrent);
      const deferred = new Set<string>();

      const deferAttachment = async (id: string) => {
        await deferFlight(account, id, "attachment", isCurrent);
        deferred.add(id);
      };

      for (let i = 0; i < syncLimits.mutationBatch; i++) {
        if (!isCurrent()) {
          return;
        }
        const flight = await prepareMutation(account, isCurrent, retrySnapshotLimit, deferred);
        if (!flight) {
          break;
        }
        if (!(await attachments.upload(flight.mutation))) {
          await deferAttachment(flight.mutation.mutationId);
          continue;
        }
        if (!isCurrent()) {
          return;
        }
        const response = await fetch("/api/v1/sync", {
          method: "POST",
          credentials: "same-origin",
          redirect: "error",
          mode: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(20000),
          headers: {
            "Content-Type": "application/json",
            ...workspaceHeaders(account),
            "X-Places-Photos": "1",
            "X-Places-Routes": "1",
            "X-Places-Collections": "1",
          },
          body: JSON.stringify(flight.mutation),
        });
        if (!response.ok && ![409, 413, 422].includes(response.status)) {
          throw new ApiError(response.status, "mutationFailed");
        }
        const data = mutationResultSchema.parse(await response.json());
        if (!isCurrent()) {
          return;
        }
        if (data.accountId !== account) {
          throw new Error("accountChanged");
        }
        if (
          response.status === 422 &&
          data.error === "photoUnavailable" &&
          !flight.mutation.deleted &&
          (flight.mutation.entity.kind === "place" || flight.mutation.entity.kind === "route") &&
          flight.mutation.entity.value.photoId &&
          repairedPhotoFlight !== flight.mutation.mutationId
        ) {
          repairedPhotoFlight = flight.mutation.mutationId;
          if (!(await attachments.upload(flight.mutation, true))) {
            await deferAttachment(flight.mutation.mutationId);
          }
          continue;
        }
        if (
          response.status === 413 &&
          data.error === "snapshotLimit" &&
          flight.mutation.baseRevision === 0
        ) {
          await deferCapacityFlight(account, flight.mutation.mutationId, isCurrent, true);
          retrySnapshotLimit = false;
          continue;
        }
        if (response.status === 413 && data.error === "libraryLimit") {
          const next = await deferCapacityFlight(account, flight.mutation.mutationId, isCurrent);
          if (next.flight) {
            throw new Error("libraryLimit");
          }
          continue;
        }
        if (!response.ok && response.status !== 409) {
          throw new Error(data.error ?? "serviceUnavailable");
        }
        const remote = recordSchema.parse(data.record);
        if (
          remote.id !== flight.mutation.entity.id ||
          remote.kind !== flight.mutation.entity.kind ||
          (response.ok &&
            (remote.revision !== flight.mutation.baseRevision + 1 ||
              remote.deleted !== flight.mutation.deleted))
        ) {
          throw new Error("invalidResponse");
        }
        if (response.ok) {
          const submitted = flight.mutation.entity;
          // Compatibility edits can omit a field they have never seen. A
          // replay may now return it, but explicitly submitted values must
          // still match the immutable receipt exactly.
          let expected = submitted.value;
          if (flight.mutation.baseRevision > 0) {
            if (
              submitted.kind === "place" &&
              remote.kind === "place" &&
              submitted.value.photoId === undefined
            ) {
              expected = { ...submitted.value, photoId: remote.value.photoId };
            }
            if (
              submitted.kind === "visit" &&
              remote.kind === "visit" &&
              submitted.value.collections === undefined
            ) {
              expected = { ...submitted.value, collections: remote.value.collections };
            }
          }
          if (!sameValue(expected, remote.value)) {
            throw new Error("invalidResponse");
          }
        }
        await acknowledge(
          account,
          flight.mutation.mutationId,
          remote,
          response.status === 409,
          isCurrent,
        );
      }
      if (!isCurrent()) {
        return;
      }
      const snapshot = await fetchSnapshot(account, isCurrent);
      if (!isCurrent()) {
        return;
      }
      if (snapshot.accountId !== account) {
        throw new Error("accountChanged");
      }
      const w = await mergeSnapshot(account, snapshot.records, isCurrent);
      const issues = await attachments.recover(w.records);
      if (!isCurrent()) {
        return;
      }
      const latest = await readWorkspace(account);
      if (!isCurrent()) {
        return;
      }
      let result: SyncStatus = latest.records.some((r) => r.dirty) ? "savedPending" : "synced";
      if (latest.records.some((r) => r.conflict)) {
        result = "syncConflict";
      } else if (latest.deferredFlights?.some((f) => f.snapshotBlocked)) {
        result = "syncHistoryFull";
      } else if (issues?.routeQuota || issues?.photoQuota) {
        result = "syncLimitReached";
      } else if (issues && attachments.retryUpload) {
        result = "retryUpload";
      } else if (issues?.routes && issues.photos) {
        result = "syncFilesPending";
      } else if (issues?.routes) {
        result = "syncRouteUnavailable";
      } else if (issues?.photos) {
        result = "syncPhotoUnavailable";
      }
      if (issues) {
        onStatus(result, issues);
      } else {
        onStatus(result);
      }
    } catch (error) {
      if (!isCurrent()) {
        return;
      }
      let status = syncFailureStatus(error);
      if (!navigator.onLine) {
        status = "offline";
      } else if (temporarySyncFailure(error)) {
        const local = await readWorkspace(account);
        status = local.records.some((r) => r.conflict)
          ? "syncConflict"
          : local.flight || local.records.some((r) => r.dirty)
            ? "retryUpload"
            : "retryRefresh";
      } else if (error instanceof Error && error.message === "syncBusy") {
        status = "pending";
      } else if (error instanceof Error && error.message === "photoUnavailable") {
        status = "syncPhotoUnavailable";
      }
      if (isCurrent()) {
        onStatus(status);
      }
    }
  };

  let entered = false;
  try {
    if (typeof navigator.locks?.request === "function") {
      await navigator.locks.request(`places-sync:${account}`, () => {
        entered = true;

        return run();
      });
    } else {
      entered = true;
      await run();
    }
  } catch {
    // The durable flight and server receipts also protect browsers that deny
    // Web Locks. Never start another run after its callback already entered.
    if (!entered) {
      await run();
    } else if (isCurrent()) {
      onStatus(navigator.onLine ? "actionRequired" : "offline");
    }
  } finally {
    running.delete(account);
    complete();
  }
  const next = requestedAgain.get(account)?.find((request) => request.isCurrent());
  requestedAgain.delete(account);
  if (next?.isCurrent()) {
    // Retain an active caller's status subscription; use the queued caller only
    // when the previous view has gone away.
    const continuing = isCurrent();
    await synchronize(
      account,
      continuing ? onStatus : next.onStatus,
      continuing ? isCurrent : next.isCurrent,
    );
  }
}
