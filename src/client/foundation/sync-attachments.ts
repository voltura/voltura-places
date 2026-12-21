import type { Mutation, LocalRecord } from "../../shared/model";
import { ApiError } from "./http";
import { workspaceGeometryIds } from "./route-store";
import { loadGeometry, uploadGeometry } from "./route-geometry";
import { workspacePhotoIds } from "./photo-store";
import { loadPhoto, uploadPhoto } from "./photos";
import { z } from "zod";

export type AttachmentIssues = {
  routes: number;
  photos: number;
  routeQuota: boolean;
  photoQuota: boolean;
};

export function combinedIssues(
  a?: AttachmentIssues,
  b?: AttachmentIssues,
): AttachmentIssues | undefined {
  if (!a || !b) {
    return a ?? b;
  }

  return {
    routes: a.routes + b.routes,
    photos: a.photos + b.photos,
    routeQuota: a.routeQuota || b.routeQuota,
    photoQuota: a.photoQuota || b.photoQuota,
  };
}

// One pass may encounter the same missing object in several pending writes,
// the snapshot and a conflict. Try it once, then retry on the next sync.
export function syncAttachments(account: string, isCurrent: () => boolean) {
  const unavailable = { route: new Set<string>(), photo: new Set<string>() };
  const quota = { route: new Set<string>(), photo: new Set<string>() };
  let serverError = false;
  let retryUpload = false;

  const attempt = async (
    kind: keyof typeof unavailable,
    id: string,
    run: () => Promise<unknown>,
    uploading = false,
  ) => {
    if (!isCurrent()) {
      throw new Error("accountChanged");
    }
    if (unavailable[kind].has(id)) {
      return false;
    }
    try {
      await run();
      serverError = false;

      return true;
    } catch (error) {
      if (!isCurrent()) {
        throw new Error("accountChanged");
      }
      const upstream = error instanceof ApiError && error.status >= 500;
      // A refused attachment PUT is safe to defer. Leave room for metadata
      // edits and removals, but still stop on local storage and access errors.
      const full =
        error instanceof ApiError && error.status === 413 && error.message === kind + "Quota";
      const isolated =
        error instanceof ApiError
          ? full || [404, 410, 422].includes(error.status) || (upstream && !serverError)
          : error instanceof z.ZodError ||
            (error instanceof Error &&
              [
                "geometryUnavailable",
                "invalidGeometry",
                "invalidPhoto",
                "photoUnavailable",
              ].includes(error.message));
      if (!navigator.onLine || !isolated) {
        throw error;
      }
      serverError = upstream;
      if (upstream && uploading) {
        retryUpload = true;
      }
      unavailable[kind].add(id);
      if (full) {
        quota[kind].add(id);
      }

      return false;
    }
  };

  const upload = async ({ entity, deleted }: Mutation, repairPhoto = false) => {
    if (deleted || (entity.kind !== "place" && entity.kind !== "route")) {
      return true;
    }
    if (!repairPhoto && entity.kind === "route") {
      const geometryId = entity.value.geometryId;
      if (
        !(await attempt(
          "route",
          geometryId,
          () => uploadGeometry(account, geometryId, isCurrent),
          true,
        ))
      ) {
        return false;
      }
    }
    const photoId = entity.value.photoId;

    return (
      !photoId ||
      attempt("photo", photoId, () => uploadPhoto(account, photoId, isCurrent, repairPhoto), true)
    );
  };

  const recover = async (records: LocalRecord[]) => {
    const routes = new Set<string>();
    const photos = new Set<string>();
    for (const record of records) {
      for (const candidate of [record, record.conflict]) {
        if (!candidate || candidate.deleted) {
          continue;
        }
        if (candidate.kind === "route") {
          routes.add(candidate.value.geometryId);
        }
        if ((candidate.kind === "place" || candidate.kind === "route") && candidate.value.photoId) {
          photos.add(candidate.value.photoId);
        }
      }
    }
    if (routes.size) {
      const cached = await workspaceGeometryIds(account);
      for (const id of routes) {
        if (!cached.has(id)) {
          await attempt("route", id, () => loadGeometry(account, id, isCurrent));
        }
      }
    }
    if (photos.size && isCurrent()) {
      const cached = await workspacePhotoIds(account);
      for (const id of photos) {
        if (!cached.has(id)) {
          await attempt("photo", id, () => loadPhoto(account, id, isCurrent));
        }
      }
    }

    const report: AttachmentIssues = {
      routes: [...unavailable.route].filter((id) => routes.has(id)).length,
      photos: [...unavailable.photo].filter((id) => photos.has(id)).length,
      routeQuota: [...quota.route].some((id) => routes.has(id)),
      photoQuota: [...quota.photo].some((id) => photos.has(id)),
    };

    return report.routes || report.photos ? report : undefined;
  };

  return {
    upload,
    recover,
    get retryUpload() {
      return retryUpload;
    },
  };
}
