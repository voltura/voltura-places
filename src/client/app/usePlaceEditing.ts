import { categoryFilter } from "../foundation/library-selectors";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  deleteEntity,
  getDraft,
  readWorkspace,
  saveEntity,
  resolveConflict,
} from "../foundation/library";
import { validPosition, captureLocation } from "../foundation/location-review";
import type { Preferences } from "../foundation/preferences";
import { libraryErrorMessage, type Message } from "../foundation/i18n";
import type { SyncStatus } from "../foundation/sync";
import {
  entitySchema,
  placeSchema,
  type Entity,
  type LocalRecord,
  type PlaceRecord,
} from "../../shared/model";
import type { Session } from "./useSession";
import type { WorkspaceController } from "./useWorkspace";
import type { Operation } from "./operations";

export function usePlaceEditing({
  session,
  workspace,
  reconciling,
  prefs,
  setPrefs,
  categories,
  t,
  notify,
  sync,
  setStatus,
  setSelected,
  rememberPosition,
  onRemoved,
}: {
  session: Session;
  workspace: WorkspaceController;
  reconciling: boolean;
  prefs: Preferences;
  setPrefs: Dispatch<SetStateAction<Preferences>>;
  categories: LocalRecord[];
  t: (key: Message) => string;
  notify: (key: Message, error?: boolean) => void;
  sync: () => void;
  setStatus: (status: SyncStatus) => void;
  setSelected: Dispatch<SetStateAction<string | null>>;
  rememberPosition: (position: GeolocationPosition) => void;
  onRemoved: (id: string) => void;
}) {
  const { operations } = session;
  const { scope, refresh, beginWrite } = workspace;
  const rendered = operations.capture();
  const [firstSave, setFirstSave] = useState<string | null>(null);

  const markFirstSave = (id: string) => {
    const source = workspace.workspace;
    if (
      source?.key === "guest" &&
      !source.records.some((r) => !r.deleted && (r.kind === "place" || r.kind === "route"))
    ) {
      setFirstSave(id);
    }
  };

  const transferPending = useRef(reconciling);
  transferPending.current = reconciling;
  const [editor, setEditor] = useState<{
    entity?: Entity;
    fresh?: boolean;
    draftId?: string;
    initialPlace?: Extract<Entity, { kind: "place" }>["value"];
  } | null>(null);
  const [categoryEdit, setCategoryEdit] = useState<{ entity?: LocalRecord } | null>(null);
  const [deletePlace, setDeletePlace] = useState<{ place: PlaceRecord; scope: string } | null>(
    null,
  );
  const [deleteCategory, setDeleteCategory] = useState<{
    entity: LocalRecord;
    scope: string;
  } | null>(null);
  const [deletingPlace, setDeletingPlace] = useState(false);
  const placeDeletePending = useRef<symbol | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const categoryDeletePending = useRef<symbol | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsReview, setGpsReview] = useState(false);
  const capture = useRef(0);
  const stopCapture = useRef(() => {});

  const cancelCapture = () => {
    capture.current++;
    stopCapture.current();
    setLocating(false);
  };

  const reset = () => {
    setFirstSave(null);
    setEditor(null);
    setCategoryEdit(null);
    setDeletePlace(null);
    setDeleteCategory(null);
    categoryDeletePending.current = null;
    setDeletingCategory(false);
    placeDeletePending.current = null;
    setDeletingPlace(false);
    setGpsReview(false);
    capture.current++;
    stopCapture.current();
    setLocating(false);
  };

  useEffect(() => () => stopCapture.current(), []);
  useEffect(() => {
    if (!workspace.canWrite) {
      cancelCapture();
      setGpsReview(false);
      setEditor(null);
      setCategoryEdit(null);
      setDeleteCategory(null);
      setDeletePlace(null);
    }
  }, [workspace.canWrite]);
  useEffect(() => {
    if (!workspace.canWrite) {
      return;
    }
    let active = true;
    const operation = beginWrite();
    void getDraft(scope)
      .then(async (draft) => {
        if (
          active &&
          operation.isCurrent() &&
          draft &&
          typeof draft === "object" &&
          "id" in draft &&
          typeof draft.id === "string"
        ) {
          const id = draft.id;
          const w = await readWorkspace(scope);
          const original = "base" in draft ? entitySchema.safeParse(draft.base).data : undefined;
          if (original?.kind === "route" && !w.records.some((r) => r.id === id)) {
            return;
          }
          if (active && operation.isCurrent()) {
            setEditor(
              (existing) =>
                existing ?? {
                  entity:
                    w.records.find(
                      (r) =>
                        r.id === id && (r.kind === "place" || r.kind === "route") && !r.deleted,
                    ) ?? (original?.kind === "route" && original.id === id ? original : undefined),
                  draftId: id,
                },
            );
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [scope, beginWrite, workspace.canWrite]);

  async function save(
    entity: Entity,
    base?: Entity | null,
    clearDraft = false,
    visitedHere = false,
  ) {
    const operation = beginWrite();

    const isCurrent = () => rendered.isCurrent() && operation.isCurrent();

    if (!isCurrent()) {
      throw new Error("familyAccessEnded");
    }
    if (transferPending.current) {
      throw new Error("syncBusy");
    }
    await saveEntity(
      operation.workspace,
      entity,
      base,
      clearDraft,
      isCurrent,
      visitedHere ? "visited" : undefined,
    );
    if (!isCurrent()) {
      return;
    }
    if (entity.kind === "place") {
      setPrefs((p) =>
        p.lastCategory === entity.value.categoryId
          ? p
          : { ...p, lastCategory: entity.value.categoryId },
      );
    }
    await refresh();
    if (!isCurrent()) {
      return;
    }
    if (entity.kind === "place") {
      markFirstSave(entity.id);
    }
    notify("saved");
    setStatus(operation.workspace === "guest" ? "localOnly" : "savedPending");
    sync();
  }

  async function persistPosition(
    position: GeolocationPosition,
    operation: Operation,
    attempt: number,
  ) {
    const isCurrent = () => operation.isCurrent() && attempt === capture.current;

    if (!isCurrent()) {
      return;
    }
    if (!validPosition(position)) {
      setLocating(false);
      notify("gpsUnavailable", true);

      return;
    }
    rememberPosition(position);
    const now = new Date().toISOString();
    const categoryId = categories.some((c) => c.id === prefs.lastCategory)
      ? prefs.lastCategory
      : "other";
    const entity: Entity = {
      id: crypto.randomUUID(),
      kind: "place",
      value: placeSchema.parse({
        name: `${t("currentLocation")} · ${new Intl.DateTimeFormat(prefs.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date())}`,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        categoryId,
        capturedAt: new Date(position.timestamp).toISOString(),
        updatedAt: now,
      }),
    };
    try {
      await saveEntity(operation.workspace, entity, undefined, false, isCurrent, "visited");
      if (!isCurrent()) {
        return;
      }
      await refresh();
      if (!isCurrent()) {
        return;
      }
      markFirstSave(entity.id);
      setSelected(entity.id);
      setEditor({ entity, fresh: true });
      sync();
    } catch (error) {
      if (isCurrent()) {
        notify(libraryErrorMessage(error), true);
      }
    } finally {
      if (attempt === capture.current) {
        setLocating(false);
      }
    }
  }

  function saveHere() {
    const operation = beginWrite();
    if (!rendered.isCurrent() || !operation.isCurrent()) {
      notify("familyAccessEnded", true);

      return;
    }
    if (!navigator.geolocation) {
      notify("gpsUnsupported", true);

      return;
    }
    if (prefs.reviewGps) {
      setGpsReview(true);

      return;
    }
    const attempt = ++capture.current;
    setLocating(true);
    stopCapture.current();
    stopCapture.current = captureLocation(
      (position) => void persistPosition(position, operation, attempt),
      (error) => {
        if (attempt === capture.current && operation.isCurrent()) {
          setLocating(false);
          notify(error, true);
        }
      },
    );
  }

  function confirmPosition(position: GeolocationPosition) {
    const operation = beginWrite();
    if (!rendered.isCurrent() || !operation.isCurrent()) {
      return;
    }
    setGpsReview(false);
    setLocating(true);
    void persistPosition(position, operation, ++capture.current);
  }

  async function discardPlace(id: string) {
    const operation = beginWrite();

    const isCurrent = () => rendered.isCurrent() && operation.isCurrent();

    if (!isCurrent()) {
      throw new Error("familyAccessEnded");
    }
    await deleteEntity(operation.workspace, id, isCurrent);
    if (!isCurrent()) {
      return;
    }
    setSelected(null);
    await refresh();
    if (isCurrent()) {
      sync();
    }
  }

  async function remove(p: PlaceRecord, key: string) {
    const operation = beginWrite();
    if (
      placeDeletePending.current ||
      key !== operation.workspace ||
      !rendered.isCurrent() ||
      !operation.isCurrent()
    ) {
      return;
    }
    const pending = Symbol();
    placeDeletePending.current = pending;
    setDeletingPlace(true);
    try {
      await deleteEntity(key, p.id, operation.isCurrent);
      if (!operation.isCurrent()) {
        return;
      }
      setDeletePlace(null);
      setSelected((selected) => (selected === p.id ? null : selected));
      onRemoved(p.id);
      setEditor((current) => (current?.entity?.id === p.id ? null : current));
      await refresh();
      if (operation.isCurrent()) {
        sync();
      }
    } catch (error) {
      if (operation.isCurrent()) {
        notify(libraryErrorMessage(error), true);
      }
    } finally {
      if (placeDeletePending.current === pending) {
        placeDeletePending.current = null;
        setDeletingPlace(false);
      }
    }
  }

  async function resolve(key: string, id: string, choice: "device" | "cloud" | "both") {
    const operation = beginWrite();
    if (!rendered.isCurrent() || !operation.isCurrent()) {
      return;
    }
    try {
      await resolveConflict(key, id, choice, operation.isCurrent);
      if (!operation.isCurrent()) {
        return;
      }
      await refresh();
      if (operation.isCurrent()) {
        sync();
      }
    } catch (error) {
      if (operation.isCurrent()) {
        notify(libraryErrorMessage(error), true);
      }
    }
  }

  async function removeCategory(setFilter: Dispatch<SetStateAction<string>>) {
    if (!deleteCategory || categoryDeletePending.current) {
      return;
    }
    const { entity, scope: key } = deleteCategory;
    const operation = beginWrite();

    const isCurrent = () =>
      rendered.isCurrent() && key === operation.workspace && operation.isCurrent();

    if (!isCurrent()) {
      return;
    }
    const pending = Symbol();
    categoryDeletePending.current = pending;
    setDeletingCategory(true);
    try {
      await deleteEntity(key, entity.id, isCurrent);
      if (!isCurrent()) {
        return;
      }
      setDeleteCategory(null);
      setFilter((previous) => (previous === categoryFilter(entity.id) ? "all" : previous));
      await refresh();
      if (isCurrent()) {
        sync();
      }
    } catch (error) {
      if (isCurrent()) {
        notify(libraryErrorMessage(error), true);
      }
    } finally {
      if (categoryDeletePending.current === pending) {
        categoryDeletePending.current = null;
        setDeletingCategory(false);
      }
    }
  }

  return {
    firstSave,
    editor,
    setEditor: (next: typeof editor) => {
      if (next) {
        cancelCapture();
      }
      setEditor(next);
    },
    categoryEdit,
    setCategoryEdit,
    deletePlace,
    setDeletePlace,
    deletingPlace,
    deleteCategory,
    setDeleteCategory,
    deletingCategory,
    locating,
    gpsReview,
    setGpsReview,
    save,
    saveHere,
    confirmPosition,
    cancelCapture,
    remove,
    removeCategory,
    discardPlace,
    resolve,
    reset,
  };
}

export type PlaceEditing = ReturnType<typeof usePlaceEditing>;
