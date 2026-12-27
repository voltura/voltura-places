import { attachmentDownload } from "./attachment-download";
import { canonicalGeometry, ROUTE_BYTES, type RouteGeometry } from "../../shared/routes";
import { workspaceHeaders } from "../../shared/families";
import { getGeometry, putGeometry } from "./route-store";
import { ApiError } from "./http";

export async function loadGeometry(
  workspace: string,
  id: string,
  isCurrent = () => true,
): Promise<RouteGeometry> {
  const cached = await readCachedGeometry(workspace, id, isCurrent);
  if (!isCurrent()) {
    throw new Error("accountChanged");
  }
  if (cached) {
    return cached;
  }
  if (cached === null && (workspace === "guest" || !navigator.onLine)) {
    throw new Error("invalidGeometry");
  }
  if (workspace === "guest" || !navigator.onLine) {
    throw new Error("geometryUnavailable");
  }

  return sharedGeometry(workspace, id, isCurrent);
}

// A damaged cache entry is not available offline. Only a verified copy may replace it.
export async function readCachedGeometry(workspace: string, id: string, isCurrent = () => true) {
  if (!isCurrent()) {
    throw new Error("accountChanged");
  }
  const cached = await getGeometry(workspace, id);
  if (!isCurrent()) {
    throw new Error("accountChanged");
  }
  if (cached) {
    let value: Awaited<ReturnType<typeof canonicalGeometry>>;
    try {
      value = await canonicalGeometry(JSON.parse(cached.canonical));
      if (value.id !== id) {
        throw new Error("invalidGeometry");
      }
    } catch {
      return null;
    }
    if (!isCurrent()) {
      throw new Error("accountChanged");
    }

    return value.geometry;
  }

  return undefined;
}

const sharedGeometry = attachmentDownload((workspace, id, current) =>
  geometrySlot(() => downloadGeometry(workspace, id, current), current),
);

let activeDownloads = 0;
const waitingDownloads: (() => void)[] = [];

async function geometrySlot<T>(action: () => Promise<T>, isCurrent: () => boolean): Promise<T> {
  if (activeDownloads >= 3) {
    await new Promise<void>((resolve) => waitingDownloads.push(resolve));
  } else {
    activeDownloads++;
  }
  try {
    if (!isCurrent()) {
      throw new Error("accountChanged");
    }

    return await action();
  } finally {
    const next = waitingDownloads.shift();
    if (next) {
      next();
    } else {
      activeDownloads--;
    }
  }
}

async function downloadGeometry(
  workspace: string,
  id: string,
  isCurrent: () => boolean,
): Promise<RouteGeometry> {
  const response = await fetch(`/api/v1/geometry/${id}`, {
    credentials: "same-origin",
    mode: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: workspaceHeaders(workspace),
    signal: AbortSignal.timeout(20000),
  });
  if (!isCurrent()) {
    void response.body?.cancel().catch(() => {});
    throw new Error("accountChanged");
  }
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new ApiError(
      response.status,
      response.status === 401
        ? "signInAgain"
        : response.status === 403
          ? "familyAccessEnded"
          : response.status === 409
            ? "accountChanged"
            : "geometryUnavailable",
    );
  }
  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("geometryUnavailable");
  }
  const buffer = new Uint8Array(ROUTE_BYTES);
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (!isCurrent()) {
        throw new Error("accountChanged");
      }
      if (done) {
        break;
      }
      if (offset + value.length > ROUTE_BYTES) {
        throw new Error("invalidGeometry");
      }
      buffer.set(value, offset);
      offset += value.length;
    }
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  let input: unknown;
  try {
    input = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, offset)),
    );
  } catch {
    // Invalid UTF-8 also throws TypeError, which fetch uses for network loss.
    throw new Error("invalidGeometry");
  }
  const validated = await canonicalGeometry(input).catch(() => {
    throw new Error("invalidGeometry");
  });
  if (validated.id !== id) {
    throw new Error("invalidGeometry");
  }
  await putGeometry(workspace, validated.geometry, isCurrent);

  return validated.geometry;
}

export async function uploadGeometry(workspace: string, id: string, isCurrent = () => true) {
  const geometry = await loadGeometry(workspace, id, isCurrent);
  if (!isCurrent()) {
    throw new Error("accountChanged");
  }
  const response = await fetch(`/api/v1/geometry/${id}`, {
    method: "PUT",
    credentials: "same-origin",
    mode: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { ...workspaceHeaders(workspace), "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify(geometry),
  });
  if (!isCurrent()) {
    void response.body?.cancel().catch(() => {});
    throw new Error("accountChanged");
  }
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new ApiError(
      response.status,
      response.status === 413 ? "routeQuota" : "geometryUnavailable",
    );
  }
}
