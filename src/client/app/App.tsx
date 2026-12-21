import { collectionKey } from "../../shared/model";
import { useRouteFollowing } from "./useRouteFollowing";
import { FollowRoute } from "../features/FollowRoute";
import { useRouteRecording } from "./useRouteRecording";
import { RecordingPreview } from "../features/RecordingPreview";
import { RecordingView } from "../features/RecordingView";
import { DiscardRecording } from "../features/DiscardRecording";
import { MapBackgroundContext } from "../features/MapBackgroundContext";
import { Editor } from "../features/Editor";
import { BackupDialogs } from "./BackupDialogs";
import { PlaceEditingDialogs } from "./PlaceEditingDialogs";
import { SharingDialogs } from "./SharingDialogs";
import { usePlaceEditing } from "./usePlaceEditing";
import { useSharing } from "./useSharing";
import { useLibraryCounts } from "./useLibraryCounts";
import { useSession } from "./useSession";
import { useWorkspace } from "./useWorkspace";
import { useSynchronization } from "./useSynchronization";
import { useBrowsing } from "./useBrowsing";
import { openMapLink } from "../foundation/map-links";
import { useBackups } from "./useBackups";
import { useLibraryQueries } from "./useLibraryQueries";
import { Settings } from "../features/Settings";
import { SaveBarShortcut } from "../features/SaveBarSetting";
import { SaveOptions } from "../features/SaveOptions";
import { FamilyPanel } from "../features/Family";
import { visitOwner } from "../../shared/visits";
import { usePreferences } from "./usePreferences";
import { startActivityReporting } from "../foundation/activity";
import { useDockClearance } from "../ui/useViewport";
import { useAutoHideSaveBar, useDesktopSaveBar } from "./useAutoHideSaveBar";
import { useCurrentPosition } from "./useCurrentPosition";
import { SyncStatusIcon, syncStatusWarning } from "../features/SyncStatus";
import { categoryAppearance } from "../features/CategoryAppearance";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  LocateFixed,
  Users,
  Settings2,
  X,
  LoaderCircle,
  LockKeyhole,
  UserRound,
  CircleArrowUp,
  PanelBottomOpen,
  Plus,
  Play,
  Square,
  Save,
  RefreshCw,
  ChevronUp,
} from "lucide-react";
import { registerSW } from "virtual:pwa-register";
import { watchForUpdates } from "../foundation/updates";
import { Sheet } from "../ui/Sheet";
import { Toast } from "../ui/Toast";
import { Brand } from "../ui/Brand";
import { Tooltip } from "../ui/Tooltip";
import { MapAppChooser } from "../features/MapAppChooser";
import { PlaceDetails } from "../features/PlaceDetails";
import { LibraryView } from "../features/LibraryView";
import { LibrarySelector } from "../features/LibrarySelector";
import { JoinRequests } from "../features/JoinRequests";
import { familyKey } from "../../shared/families";
import { formatAccuracy } from "../foundation/distance";
import { FieldStart, EmptyActions } from "../features/FieldStart";
import { saveCollections } from "../foundation/collections";
import { defaultFilters, hasLibraryFilters } from "../foundation/library-selectors";
import { messages, type Message } from "../foundation/i18n";
import { keepOfflineData } from "../foundation/storage";
import { cachedAccount } from "../foundation/account";
import { flushDrafts, getDraft, saveVisit } from "../foundation/library";
import { hasUnfinishedEdits } from "../foundation/editor-draft";
import { mapURL, type PlaceRecord } from "../../shared/model";
import { MapSearch } from "../features/MapSearch";
import { DropPin } from "../features/DropPin";
import type { MapPinView, MapSearchPoint } from "../features/MapSearchMap";
import type { Operation } from "./operations";

export function App() {
  useEffect(() => startActivityReporting(), []);
  const { position: currentPosition, listPosition, rememberPosition } = useCurrentPosition();
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);

    window.addEventListener("online", update);
    window.addEventListener("offline", update);

    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const retentionRequested = useRef(false);
  useEffect(() => {
    if (!retentionRequested.current) {
      retentionRequested.current = true;
      void keepOfflineData();
    }
  }, []);
  const [accountChoice, setAccountChoice] = useState(() => {
    try {
      return !cachedAccount().account && localStorage.getItem("places-account-choice") !== "done";
    } catch {
      return false;
    }
  });

  const completeAccountChoice = () => {
    try {
      localStorage.setItem("places-account-choice", "done");
    } catch {}
    setAccountChoice(false);
  };

  const [prefs, setPrefs] = usePreferences();
  const t = useMemo(() => messages(prefs.language), [prefs.language]);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);

  const notify = (key: Message, error = false) => setNotice({ text: t(key), error });

  const session = useSession((next) => workspaceController.changeAccount(next), notify);
  const { account, operations } = session;
  const [mapSearch, setMapSearch] = useState<{
    query: string;
    operation: Operation;
    trigger: HTMLButtonElement;
  } | null>(null);
  const [dropPin, setDropPin] = useState<{
    view: MapPinView;
    operation: Operation;
    trigger: HTMLButtonElement;
  } | null>(null);
  const workspaceController = useWorkspace(
    session,
    (reason) => {
      browsing.reset();
      following.close();
      editing.reset();
      setMapSearch(null);
      setDropPin(null);
      sharing.reset();
      backups.reset(reason);
      setNotice(null);
      if (reason === "workspace") {
        setSettings(null);
      }
    },
    () => notify("storageFailure", true),
    () => notify("familySwitchedPrivate"),
  );
  const {
    scope,
    workspace,
    personalWorkspace,
    familyCache,
    verifiedFamilyAccount,
    selectedFamily,
    selectedGroup,
    canWrite,
    refresh,
    switchLibrary,
    familyChanged,
  } = workspaceController;
  const accountId = account.account?.id;
  const accountCaption =
    account.account?.displayName || account.account?.methods.find((method) => method.label)?.label;
  const groupOptions = useMemo(() => {
    if (!accountId) {
      return [];
    }

    return [
      ...familyCache.families.map((group) => ({
        value: familyKey(accountId, group.id),
        label: group.name,
      })),
      ...familyCache.inactive.map((group) => ({
        value: familyKey(accountId, group.id),
        label: group.name + " · " + t("familyLocalCopyLabel"),
      })),
    ];
  }, [accountId, familyCache, t]);
  const browsing = useBrowsing(scope, !!currentPosition, prefs, setPrefs);
  const {
    maps,
    openMaps,
    navigate,
    search,
    setSearch,
    filter,
    setFilter,
    visitFilter,
    setVisitFilter,
    extra,
    setExtra,
    wide,
    fallback,
    setFallback,
    sort,
    setSort,
    selected,
    setSelected,
    libraryView,
    setLibraryView,
    fullscreenDetails,
    setFullscreenDetails,
    fullscreenScope,
    setFullscreenScope,
    mapFocus,
    setMapFocus,
  } = browsing;
  const backups = useBackups(session, workspaceController, notify, () => setSettings(null));
  const { backup, reconciling, download, loadFile } = backups;
  const { status, issues, setStatus, sync, refreshAccount, manualSync } = useSynchronization(
    session,
    workspaceController,
    reconciling,
  );
  const syncStatus = useMemo(() => {
    if (!online && scope !== "guest") {
      const libraries =
        workspace === personalWorkspace ? [workspace] : [workspace, personalWorkspace];
      if (libraries.some((library) => library?.records.some((r) => r.conflict))) {
        return "syncConflict";
      }

      return libraries.some(
        (library) =>
          library?.flight ||
          library?.deferredFlights?.length ||
          library?.records.some((r) => r.dirty),
      )
        ? "savedPending"
        : "offline";
    }

    return scope === "guest" ? (online ? "localOnly" : "offline") : status;
  }, [online, scope, workspace, personalWorkspace, status]);
  const syncWarning = syncStatusWarning(syncStatus);
  const recording = useRouteRecording(workspaceController, prefs.recordingInterval, () => {
    void refresh();
    sync();
  });
  const renderedOperation = operations.capture();
  const [saveOptionsOpen, setSaveOptionsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState<false | "selector" | "dock">(false);
  const libraryCounts = useLibraryCounts(
    accountId,
    groupOptions,
    workspace,
    personalWorkspace,
    online,
    !!libraryOpen,
    status === "synced",
  );
  const sharedItems =
    !!accountId &&
    !selectedFamily &&
    familyCache.families.some((group) => {
      const total = libraryCounts.get(familyKey(accountId, group.id));

      return total && total.places + total.routes > 0;
    });
  const changeLibraryOpen = useCallback(
    (open: boolean) => setLibraryOpen(open ? "selector" : false),
    [],
  );
  useEffect(() => setLibraryOpen(false), [account.account?.id]);
  const saveDock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (account.account) {
      completeAccountChoice();
    }
  }, [account.account?.id]);
  const [settings, setSettings] = useState<string | null>(null);
  const [update, setUpdate] = useState(false);

  const [mobile, setMobile] = useState(() => matchMedia("(max-width:700px)").matches);
  const fileRef = useRef<HTMLInputElement>(null);
  const importSelection = useRef<(() => boolean) | null>(null);
  const swUpdate = useRef<((reload?: boolean) => Promise<void>) | null>(null);
  const applyingUpdate = useRef(false);
  const updateMonitor = useRef<ReturnType<typeof watchForUpdates> | null>(null);
  const {
    categories,
    categoryLabel,
    categoryFor,
    places,
    visits,
    filtered,
    current,
    conflicts,
    collections,
    memberships,
  } = useLibraryQueries({
    workspace,
    personalWorkspace,
    scope,
    selectedFamily,
    prefs,
    search,
    filter,
    visitFilter,
    extra,
    sort,
    selected,
    currentPosition: listPosition,
  });
  useEffect(() => {
    if (workspace && filter !== "all" && !categories.some((category) => category.id === filter)) {
      setFilter("all");
    }
  }, [workspace, categories, filter, setFilter]);
  useEffect(() => {
    if (
      workspace &&
      extra.collection &&
      !collections.includes(extra.collection) &&
      (scope === visitOwner(scope) || personalWorkspace?.key === visitOwner(scope))
    ) {
      setExtra({
        ...extra,
        collection:
          collections.find((n) => collectionKey(n) === collectionKey(extra.collection)) ?? "",
      });
    }
  }, [collections, extra, scope, workspace, personalWorkspace, setExtra]);
  const filtering =
    !!search.trim() ||
    filter !== "all" ||
    visitFilter !== "all" ||
    hasLibraryFilters(extra) ||
    libraryView === "gallery";
  const matching = useMemo(() => {
    if (!filtering || !accountId) {
      return;
    }
    const result = { places: 0, routes: 0 };
    for (const record of filtered) {
      if (libraryView !== "gallery" || record.value.photoId) {
        result[record.kind === "route" ? "routes" : "places"]++;
      }
    }

    return result;
  }, [accountId, filtering, libraryView, filtered]);
  const following = useRouteFollowing(scope, places);
  const followingActive = !!following.record;
  const editing = usePlaceEditing({
    session,
    workspace: workspaceController,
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
    onRemoved: (id) => sharing.setMenu((current) => (current?.id === id ? null : current)),
  });
  const {
    editor,
    setEditor,
    categoryEdit,
    setCategoryEdit,
    deletePlace,
    deleteCategory,
    setDeleteCategory,
    locating,
    save,
    saveHere,
  } = editing;
  const sharing = useSharing({
    session,
    workspace: workspaceController,
    categories,
    categoryFor,
    categoryLabel,
    save,
    t,
    notify,
    showText: (text) => setNotice({ text, error: false }),
  });
  const { shared, sharePlace, setSharePlace, menu, setMenu, copyGroupPicker, copy } = sharing;
  useEffect(() => {
    // Keep the underlying details surface mounted while the follow modal owns focus.
    if (followingActive) {
      return;
    }
    const query = matchMedia("(max-width:700px)");

    const change = () => setMobile(query.matches);

    change();
    query.addEventListener("change", change);

    return () => query.removeEventListener("change", change);
  }, [followingActive]);
  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), notice.error ? 12000 : 5000);

    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
      return;
    }
    let disposed = false;
    let reloading = false;
    const workers = navigator.serviceWorker;
    let controller = workers.controller;

    const reloadAfterDrafts = () => {
      if (disposed || reloading) {
        return;
      }
      reloading = true;
      void flushDrafts()
        .then(() => {
          if (!disposed) {
            location.reload();
          }
        })
        .catch(() => {
          reloading = false;
          if (!disposed) {
            notify("storageFailure", true);
          }
        });
    };

    // A replacement can take control before Workbox has announced its waiting event.
    const controllerChanged = () => {
      const previous = controller;
      controller = workers.controller;
      if (previous && controller && previous !== controller) {
        reloadAfterDrafts();
      }
    };

    workers.addEventListener("controllerchange", controllerChanged);
    swUpdate.current = registerSW({
      onRegisteredSW: (_url, registration) => {
        if (registration && !disposed) {
          updateMonitor.current = watchForUpdates(registration, () => setUpdate(true));
        }
      },
      onNeedReload: reloadAfterDrafts,
      onRegisterError: () => {},
    });

    return () => {
      disposed = true;
      workers.removeEventListener("controllerchange", controllerChanged);
      updateMonitor.current?.dispose();
    };
  }, []);

  const [updateDraftScope, setUpdateDraftScope] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    setUpdateDraftScope(null);
    if (update && !editor) {
      void getDraft(scope)
        .then((draft) => {
          if (current && hasUnfinishedEdits(draft)) {
            setUpdateDraftScope(scope);
          }
        })
        .catch(() => {});
    }

    return () => {
      current = false;
    };
  }, [update, editor, scope]);

  const applyUpdate = async () => {
    if (applyingUpdate.current) {
      return;
    }
    applyingUpdate.current = true;
    try {
      await flushDrafts();
    } catch {
      notify("storageFailure", true);
      applyingUpdate.current = false;

      return;
    }
    try {
      await swUpdate.current?.(true);
    } catch {
      notify("serviceUnavailable", true);
    } finally {
      applyingUpdate.current = false;
    }
  };

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(prefs.language, { dateStyle: "medium", timeStyle: "short" }),
    [prefs.language],
  );

  const formatDate = (value: string) => dateFormatter.format(new Date(value));

  const categoryColor = useCallback(
    (id: string) => categoryAppearance(categoryFor(id)).color,
    [categoryFor],
  );

  useEffect(() => setSaveOptionsOpen(false), [scope, locating, canWrite, reconciling]);
  const mapFullscreen =
    fullscreenScope === scope && (libraryView === "map" || libraryView === "split");
  const [mapActionRow, setMapActionRow] = useState<HTMLDivElement | null>(null);
  const desktop = useDesktopSaveBar();
  const preference = desktop ? "autoHideDesktop" : "autoHideControls";
  const saveBar = {
    desktop,
    enabled: prefs[preference],
    onChange: (enabled: boolean) =>
      setPrefs((previous) => ({ ...previous, [preference]: enabled })),
  };
  const [barSettingsOpen, setBarSettingsOpen] = useState(false);
  const showBarShortcut = !mobile && !locating && !recording.draft;
  useEffect(() => setBarSettingsOpen(false), [scope, showBarShortcut]);
  const controls = useAutoHideSaveBar(
    saveBar.enabled,
    !!(
      locating ||
      recording.draft ||
      recording.active ||
      reconciling ||
      libraryOpen ||
      saveOptionsOpen ||
      barSettingsOpen ||
      editor ||
      settings ||
      maps ||
      categoryEdit ||
      backup ||
      shared ||
      sharePlace ||
      menu ||
      deletePlace ||
      deleteCategory ||
      copyGroupPicker ||
      session.unlinkedChatGPT ||
      (accountChoice && !account.account) ||
      mapFullscreen ||
      mapSearch ||
      dropPin ||
      (current && (mobile || libraryView === "split"))
    ),
    `${scope}:${libraryView}:${mapFullscreen}`,
    desktop && places.length > 0,
    saveDock,
  );
  useDockClearance(saveDock, controls.hidden, mapActionRow, controls.rebase);

  function editMapPoint(operation: Operation, { latitude, longitude }: MapSearchPoint, name = "") {
    if (!operation.isCurrent() || !workspace || reconciling || !workspaceController.canWriteNow()) {
      return false;
    }
    const now = new Date().toISOString();
    setEditor({
      initialPlace: {
        name,
        latitude,
        longitude,
        categoryId: "other",
        accuracy: null,
        capturedAt: now,
        updatedAt: now,
      },
    });

    return true;
  }

  const firstActions = {
    t,
    language: prefs.language,
    disabled:
      locating || !workspace || reconciling || !canWrite || recording.busy || !!recording.draft,
    track: () => void recording.start(),
    pin: (trigger: HTMLButtonElement) => {
      const operation = workspaceController.beginWrite();
      if (!renderedOperation.isCurrent() || !operation.isCurrent()) {
        return;
      }
      setLibraryView("map");
      const coords = currentPosition?.coords;
      setDropPin({
        operation,
        trigger,
        view: coords
          ? { latitude: coords.latitude, longitude: coords.longitude, zoom: 15 }
          : { latitude: 62, longitude: 16, zoom: 4 },
      });
    },
  };
  const destination = selectedFamily
    ? (selectedGroup?.name ?? t("familyLibrary"))
    : account.account
      ? t("privateLibrary")
      : t("deviceLibrary");

  const renderDetails = (record: PlaceRecord) => (
    <PlaceDetails
      key={`${scope}:${record.id}`}
      canWrite={canWrite}
      record={record}
      offerInstall={scope === "guest" && places.length === 1 && editing.firstSave === record.id}
      visitStatus={visits.get(record.id) ?? "none"}
      collections={collections}
      memberOf={memberships.get(record.id) ?? []}
      onPersonalChange={async (change) => {
        const key = scope;
        const operation = operations.capture();

        const isCurrent = () =>
          renderedOperation.isCurrent() &&
          operation.isCurrent() &&
          (operations.account ?? "guest") === visitOwner(key);

        if ("status" in change) {
          await saveVisit(key, record.id, change.status, isCurrent);
        } else {
          await saveCollections(key, record.id, change.names, change.original, isCurrent);
        }
        if (!isCurrent()) {
          return;
        }
        await refresh();
        if (isCurrent()) {
          sync();
        }
      }}
      workspace={scope}
      language={prefs.language}
      units={prefs.units}
      categoryColor={categoryColor}
      categoryFor={categoryFor}
      categoryLabel={categoryLabel}
      t={t}
      formatDate={formatDate}
      openMaps={openMaps}
      navigate={navigate}
      followRoute={following.start}
      expandMap={(place) => {
        setSearch("");
        setFilter("all");
        setVisitFilter("all");
        setExtra(defaultFilters);
        setLibraryView("map");
        setMapFocus((previous) => ({
          workspace: scope,
          id: place.id,
          request: (previous?.request ?? 0) + 1,
        }));
        if (mobile || mapFullscreen) {
          setSelected(null);
        }
      }}
      chooseMapProvider={(place, provider) => {
        openMapLink(mapURL(provider, place));
        setPrefs({ ...prefs, provider });
      }}
      setSharePlace={setSharePlace}
      setEditor={(value) => {
        if (workspaceController.canWriteNow()) {
          setEditor(value);
        } else {
          notify("familyAccessEnded", true);
        }
      }}
      copy={copy}
    />
  );

  const showSaveBar = controls.hidden && (
    <button
      className="button outline show-controls"
      aria-label={t("showControls")}
      onClick={(event) => {
        controls.reveal();
        if (event.detail === 0) {
          requestAnimationFrame(() =>
            saveDock.current
              ?.querySelector<HTMLButtonElement>(".save-here")
              ?.focus({ preventScroll: true }),
          );
        }
      }}
    >
      <PanelBottomOpen size={20} aria-hidden="true" />
      <span>{t("showControls")}</span>
    </button>
  );

  return (
    <MapBackgroundContext value={prefs.mapBackground}>
      {showSaveBar &&
        (mapActionRow ? (
          createPortal(showSaveBar, mapActionRow)
        ) : (
          <div className="floating-control-row">{showSaveBar}</div>
        ))}
      <header className="app-header">
        <span className="terrain" aria-hidden="true" />
        <div className="header-inner">
          <Brand />
          <div className="header-actions">
            <Tooltip text={account.account ? t(syncStatus) : t("signIn")}>
              <button
                className={`sync-pill ${syncWarning ? "warning" : ""}`}
                onClick={() => setSettings("account")}
                aria-describedby={
                  account.account
                    ? accountCaption
                      ? "header-account-identity account-sync-status"
                      : "account-sync-status"
                    : undefined
                }
                aria-label={
                  account.account
                    ? t("account")
                    : `${!navigator.onLine ? `${t("offline")} · ` : ""}${t("signIn")}`
                }
              >
                <span className="account-indicator" aria-hidden="true">
                  {account.account ? (
                    <span className="header-sync-icon">
                      <SyncStatusIcon status={syncStatus} />
                    </span>
                  ) : (
                    <UserRound size={24} />
                  )}
                </span>
                <span className="header-account-copy">
                  {account.account && (
                    <bdi id="header-account-identity" className="header-account-identity">
                      {accountCaption || t("account")}
                    </bdi>
                  )}
                  <span
                    id="account-sync-status"
                    className={account.account ? "account-label sr-only" : "account-label"}
                    role={account.account ? "status" : undefined}
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {!account.account
                      ? `${!navigator.onLine ? `${t("offline")} · ` : ""}${t("signIn")}`
                      : t(syncStatus)}
                  </span>
                </span>
              </button>
            </Tooltip>
            <button
              className="icon-button"
              aria-label={t("settings")}
              onClick={() => setSettings("preferences")}
            >
              <Settings2 size={22} />
            </button>
          </div>
        </div>
      </header>
      {account.account && (
        <div className={`library-switcher${places.length > 0 ? " library-switcher-with-add" : ""}`}>
          <LibrarySelector
            key={account.account.id}
            totals={libraryCounts}
            t={t}
            highlight={sharedItems && !settings && !reconciling}
            value={scope}
            privateValue={account.account.id}
            privateLabel={t("privateLibrary")}
            label={t("libraryChoice")}
            matching={matching}
            memberLabel={
              canWrite && selectedGroup
                ? t(selectedGroup.members.length === 1 ? "groupMember" : "groupMembers").replace(
                    "{count}",
                    `${selectedGroup.members.length}`,
                  )
                : undefined
            }
            manageGroupLabel={t("manageGroup")}
            onManageGroup={
              canWrite && selectedGroup ? () => setSettings("participants") : undefined
            }
            open={!!libraryOpen}
            placement={libraryOpen === "dock" ? "dock" : "selector"}
            onOpenChange={changeLibraryOpen}
            groups={groupOptions}
            onChange={switchLibrary}
            createGroupLabel={t("familyCreateNew")}
            onCreateGroup={() => setSettings("createGroup")}
            joinGroupLabel={t("familyJoinWithCode")}
            onJoinGroup={() => setSettings("joinGroup")}
          />
          {places.length > 0 && (
            <Tooltip text={t("manual")}>
              <button
                className="icon-button add-manual"
                disabled={!canWrite}
                onClick={() => {
                  if (canWrite) {
                    setEditor({});
                  }
                }}
                aria-label={t("manual")}
              >
                <Plus aria-hidden="true" />
              </button>
            </Tooltip>
          )}
        </div>
      )}
      {selectedFamily && !canWrite && (
        <div className="shared-library-notice">
          <p>{t("familyReadonly")}</p>
        </div>
      )}
      <BackupDialogs
        {...{ backups, session, workspaceController, t, notify, sync }}
        onAdded={(text) => setNotice({ text })}
      />
      <LibraryView
        compactHeader={!!account.account}
        onMapActionRow={setMapActionRow}
        emptyPosition={currentPosition?.coords}
        onDropPin={
          workspace && canWrite && !reconciling
            ? (view, trigger) => {
                const operation = workspaceController.beginWrite();
                if (renderedOperation.isCurrent() && operation.isCurrent()) {
                  setDropPin({ view, trigger, operation });
                }
              }
            : undefined
        }
        onMapSearch={(query, trigger) => {
          if (renderedOperation.isCurrent()) {
            setMapSearch({ query, trigger, operation: operations.capture() });
          }
        }}
        sharedItems={sharedItems}
        emptyActions={<EmptyActions {...firstActions} />}
        {...{ extra, setExtra, wide, collections, rememberPosition, navigate, fallback }}
        setCompact={(compactRows) => setPrefs((previous) => ({ ...previous, compactRows }))}
        onFocus={(id) =>
          setMapFocus((previous) => ({
            workspace: scope,
            id,
            request: (previous?.request ?? 0) + 1,
          }))
        }
        clearSelection={() => setSelected(null)}
        dismissFallback={() => setFallback(false)}
        onBrowse={controls.browse}
        view={libraryView}
        setView={(next) => {
          if (next !== libraryView) {
            setMapFocus(null);
            if (next === "split" || libraryView === "split") {
              setSelected(null);
            }
            setLibraryView(next);
          }
        }}
        showDetails={!mobile && !mapFullscreen}
        fullscreen={mapFullscreen}
        onFullscreenChange={(value) => {
          setFullscreenDetails(false);
          setFullscreenScope(value ? scope : null);
        }}
        setSelected={(id) => {
          setSelected(id);
          if (mapFullscreen) {
            setFullscreenDetails(true);
          }
        }}
        mapFocus={mapFocus}
        onClearMapFocus={() => setMapFocus(null)}
        workspace={workspace?.key ?? null}
        canWrite={canWrite}
        title={selectedFamily ? (selectedGroup?.name ?? t("familyLibrary")) : undefined}
        {...{
          t,
          places,
          filtered,
          categories,
          visitFilter,
          setVisitFilter,
          visits,
          filter,
          setFilter,
          search,
          setSearch,
          sort,
          canSortClosest: !!currentPosition,
          setSort,
          selected,
          categoryLabel,
          categoryFor,
          categoryColor,
          openMaps,
          setMenu,
          conflicts,
          current,
          renderDetails,
          prefs,
        }}
        setEditor={(value) => {
          if (canWrite) {
            setEditor(value);
          }
        }}
        onResolve={(id, choice) =>
          void editing.resolve(
            conflicts.find((r) => r.id === id)?.kind === "visit" ? visitOwner(scope) : scope,
            id,
            choice,
          )
        }
      />

      <div
        className={`save-dock${saveBar.enabled ? " auto-hide-dock" : ""}${controls.hidden ? " controls-hidden" : ""}`}
        ref={saveDock}
        inert={controls.hidden}
        aria-hidden={controls.hidden || undefined}
      >
        <div className={`dock-inner${current ? "" : " library-only"}`}>
          <div className="save-action">
            {!online && workspace && (
              <div className="dock-hint" role="status">
                {t("offlineSaved")}
              </div>
            )}
            {account.account && (
              <button
                className="save-destination"
                id="save-destination"
                aria-expanded={libraryOpen === "dock"}
                onClick={() => setLibraryOpen(libraryOpen === "dock" ? false : "dock")}
              >
                {selectedFamily ? (
                  <Users size={18} aria-hidden="true" />
                ) : (
                  <LockKeyhole size={18} aria-hidden="true" />
                )}
                <span className="save-destination-label">
                  {selectedFamily && !canWrite ? `${t("familyLocalCopyLabel")} ·` : t("saveTo")}{" "}
                  <span className="save-destination-name">
                    {selectedFamily
                      ? (selectedGroup?.name ?? t("familyLibrary"))
                      : t("privateLibrary")}
                  </span>
                </span>
                <ChevronUp size={18} aria-hidden="true" />
              </button>
            )}
            {recording.draft && (
              <RecordingView title={t("trackRoute")}>
                <div className="stack route-recording" role="region" aria-label={t("trackRoute")}>
                  <h2 className="route-recording-heading">
                    {recording.active ? (
                      <>
                        {t("routeElapsed")} ·{" "}
                        <span role="timer">{`${Math.floor(recording.draft.elapsed / 60000)}:${String(Math.floor(recording.draft.elapsed / 1000) % 60).padStart(2, "0")}`}</span>
                      </>
                    ) : (
                      t("routeRecovery")
                    )}
                  </h2>
                  {recording.active && (
                    <div className="route-location-status" role="status">
                      {(
                        [
                          ["waiting", "recordingWaiting"],
                          ["accuracy", "routeAccuracy"],
                          ["denied", "routeLocationDenied"],
                          ["paused", "routePaused"],
                          ["unavailable", "routeLocationUnavailable"],
                          ["stale", "routeLocationUnavailable"],
                          ["recording", "routeRecording"],
                        ] as const
                      ).map(([state, label]) => (
                        <p key={state} aria-hidden={recording.locationState !== state}>
                          {t(label)}
                          {state === "accuracy"
                            ? ` (${formatAccuracy(recording.accuracy ?? 100, prefs.units)})`
                            : ""}
                        </p>
                      ))}
                    </div>
                  )}
                  <p className="small muted">
                    {t(recording.active ? "recordingVisible" : "routeRetained")}
                  </p>
                  <RecordingPreview
                    active={recording.active}
                    language={prefs.language}
                    units={prefs.units}
                    key={recording.draft.id}
                    draft={recording.draft}
                    t={t}
                  />
                  <div className="route-recording-actions">
                    {recording.active ? (
                      <button
                        className="button primary"
                        disabled={recording.busy}
                        onClick={() => void recording.stop()}
                      >
                        <Square size={20} aria-hidden="true" />
                        {t("routeStop")}
                      </button>
                    ) : (
                      <>
                        <button
                          className="button primary"
                          disabled={recording.busy || !canWrite}
                          onClick={() => void recording.start()}
                        >
                          <Play size={20} aria-hidden="true" />
                          {t("routeResume")}
                        </button>
                        <button
                          className="button outline"
                          disabled={recording.busy || recording.draft.count < 2 || !canWrite}
                          onClick={() => void recording.edit()}
                        >
                          <Save size={20} aria-hidden="true" />
                          {t("routeSave")}
                        </button>
                        <DiscardRecording
                          key={recording.draft.id}
                          busy={recording.busy}
                          error={
                            recording.error
                              ? t(recording.error === "syncBusy" ? "routeBusy" : recording.error)
                              : ""
                          }
                          onDiscard={recording.discard}
                          t={t}
                        />
                      </>
                    )}
                  </div>
                  {recording.active &&
                    ["denied", "unavailable", "stale"].includes(recording.locationState) && (
                      <button
                        className="button outline"
                        onClick={recording.retry}
                        disabled={recording.busy}
                      >
                        <RefreshCw size={20} aria-hidden="true" />
                        {t("retry")}
                      </button>
                    )}
                  {recording.error && (
                    <p role="alert" className="error">
                      {t(recording.error === "syncBusy" ? "routeBusy" : recording.error)}
                    </p>
                  )}
                </div>
              </RecordingView>
            )}
            {recording.error && !recording.draft && (
              <p role="alert" className="error">
                {t(recording.error === "syncBusy" ? "routeBusy" : recording.error)}
              </p>
            )}
            <div className="save-controls" hidden={!!recording.draft}>
              <div className={`save-split${locating ? "" : " split-actions"}`}>
                <button
                  className="button primary save-here"
                  disabled={locating || !workspace || reconciling || !canWrite}
                  onClick={saveHere}
                  aria-describedby={account.account ? "save-destination" : undefined}
                >
                  {locating ? (
                    <LoaderCircle className="spin" size={22} />
                  ) : (
                    <LocateFixed size={24} />
                  )}{" "}
                  {t(locating ? "locating" : "saveHere")}
                </button>
                {!locating && (
                  <SaveOptions
                    open={saveOptionsOpen}
                    onOpenChange={setSaveOptionsOpen}
                    disabled={locating || !workspace || reconciling || !canWrite}
                    onDetails={() => setEditor({})}
                    onRoute={() => void recording.start()}
                    t={t}
                  />
                )}
              </div>
              {locating && (
                <button
                  className="icon-button"
                  aria-label={t("cancelCapture")}
                  onClick={editing.cancelCapture}
                >
                  <X />
                </button>
              )}
            </div>
          </div>
          {showBarShortcut && (
            <SaveBarShortcut
              t={t}
              saveBar={saveBar}
              open={barSettingsOpen}
              onOpenChange={setBarSettingsOpen}
            />
          )}
        </div>
      </div>
      {notice && (
        <Toast {...notice} closeLabel={t("dismissMessage")} onClose={() => setNotice(null)} />
      )}
      {session.unlinkedChatGPT && !account.account && (
        <Sheet
          title={t("chatGPTChoiceTitle")}
          closeLabel={t("close")}
          onClose={() => {
            if (!session.creating) {
              session.dismissChatGPT();
            }
          }}
        >
          <div className="stack">
            <p>{t("chatGPTChoiceBody")}</p>
            <button
              type="button"
              className="button primary"
              disabled={session.creating}
              onClick={() => {
                session.dismissChatGPT();
                completeAccountChoice();
                setSettings("account");
              }}
            >
              {t("chatGPTExisting")}
            </button>
            <button
              type="button"
              className="button outline"
              disabled={session.creating}
              onClick={() => void session.createWithChatGPT()}
            >
              {t(session.creating ? "working" : "chatGPTNew")}
            </button>
          </div>
        </Sheet>
      )}
      {accountChoice && !session.unlinkedChatGPT && !account.account && !settings && !shared && (
        <FieldStart
          {...firstActions}
          save={saveHere}
          chooseLanguage={(language) => setPrefs((previous) => ({ ...previous, language }))}
          close={completeAccountChoice}
          account={() => setSettings("account")}
        />
      )}
      <input
        ref={fileRef}
        hidden
        type="file"
        name="backupFile"
        accept=".json,application/json"
        onChange={(e) => {
          if (!importSelection.current || importSelection.current()) {
            void loadFile(e.target.files?.[0]);
          }
          importSelection.current = null;
          e.target.value = "";
        }}
      />
      {account.account && verifiedFamilyAccount === account.account.id && (
        <JoinRequests
          key={`join-requests:${account.account.id}`}
          account={account.account.id}
          families={familyCache.families}
          t={t}
          onChanged={familyChanged}
          onPending={workspaceController.membershipAction}
        />
      )}
      {recording.entity && (
        <Editor
          destination={destination}
          entity={recording.entity}
          categories={categories}
          categoryLabel={categoryLabel}
          t={t}
          workspace={scope}
          reviewGps={false}
          units={prefs.units}
          onSave={recording.save}
          onClose={() => recording.setEntity(null)}
          onDiscardPlace={recording.discard}
        />
      )}
      {mapSearch?.operation.isCurrent() && (
        <MapSearch
          initialQuery={mapSearch.query}
          isCurrent={mapSearch.operation.isCurrent}
          position={currentPosition}
          rememberPosition={rememberPosition}
          online={online}
          prefs={prefs}
          t={t}
          canAdd={canWrite && !!workspace && !reconciling}
          onAdd={(point) => editMapPoint(mapSearch.operation, point, point.name)}
          onClose={() => {
            setMapSearch(null);
            requestAnimationFrame(() => {
              if (mapSearch.operation.isCurrent() && mapSearch.trigger.isConnected) {
                mapSearch.trigger.focus({ preventScroll: true });
              }
            });
          }}
        />
      )}
      {dropPin?.operation.isCurrent() && (
        <DropPin
          view={dropPin.view}
          t={t}
          busy={reconciling}
          onUse={(point) => {
            if (editMapPoint(dropPin.operation, point)) {
              setDropPin(null);
            }
          }}
          onClose={() => {
            setDropPin(null);
            requestAnimationFrame(() => {
              if (dropPin.operation.isCurrent() && dropPin.trigger.isConnected) {
                dropPin.trigger.focus({ preventScroll: true });
              }
            });
          }}
        />
      )}
      <PlaceEditingDialogs
        destination={destination}
        {...{
          editing,
          scope,
          canWrite,
          categories,
          places,
          categoryLabel,
          prefs,
          t,
          notify,
          update,
          renderedOperation,
          setFilter,
        }}
        onUpdate={applyUpdate}
      />
      {following.record && (
        <FollowRoute
          key={`${scope}:${following.record.id}`}
          record={following.record}
          units={prefs.units}
          language={prefs.language}
          workspace={scope}
          t={t}
          categoryColor={categoryColor}
          onClose={following.close}
        />
      )}
      <SharingDialogs
        followRoute={following.start}
        {...{ sharing, editing, workspaceController, session, reconciling, t, openMaps }}
      />
      {settings && (
        <Settings
          saveBar={saveBar}
          workspace={scope}
          canWrite={canWrite}
          initial={
            settings === "participants" || settings === "createGroup" || settings === "joinGroup"
              ? "familySharing"
              : settings
          }
          familyPanel={(onSignIn) => (
            <FamilyPanel
              key={account.account?.id ?? "guest"}
              account={account.account}
              cache={familyCache}
              t={t}
              onChanged={familyChanged}
              preferredGroup={selectedFamily ?? undefined}
              focusParticipants={settings === "participants"}
              focusCreate={settings === "createGroup"}
              focusJoin={settings === "joinGroup"}
              onOpen={(groupId) => {
                if (account.account) {
                  switchLibrary(familyKey(account.account.id, groupId));
                  setSettings(null);
                }
              }}
              onSignIn={onSignIn}
              onExport={(groupId) => {
                if (account.account) {
                  void download(familyKey(account.account.id, groupId));
                }
              }}
            />
          )}
          t={t}
          preferences={prefs}
          onPreferences={setPrefs}
          onClose={() => setSettings(null)}
          onCheckUpdates={() => {
            const monitor = updateMonitor.current;
            if (!monitor) {
              notify(navigator.onLine ? "serviceUnavailable" : "offline", true);

              return;
            }
            void monitor
              .check(true)
              .then((result) => {
                if (result === "ready") {
                  setNotice(null);
                  setUpdate(true);

                  return;
                }
                notify(
                  result === "current"
                    ? "upToDate"
                    : result === "offline"
                      ? "offline"
                      : "checkingUpdates",
                );
              })
              .catch(() => notify("serviceUnavailable", true));
          }}
          onExport={() => void download()}
          onImport={() => {
            if (workspaceController.canWriteNow()) {
              importSelection.current = workspaceController.beginWrite().isCurrent;
              fileRef.current?.click();
            } else {
              notify("familyAccessEnded", true);
            }
          }}
          categories={categories}
          categoryLabel={categoryLabel}
          onCategory={(entity) => canWrite && setCategoryEdit({ entity })}
          onDeleteCategory={(entity) => {
            if (canWrite && entity.id !== "other") {
              setDeleteCategory({ entity, scope });
            }
          }}
          account={account}
          onAccount={async () => {
            await refreshAccount();
            await workspaceController.refreshFamilyData().catch(() => {});
          }}
          onSignOut={session.signOut}
          syncStatus={syncStatus}
          issues={online && scope !== "guest" ? issues : undefined}
          onSync={manualSync}
          onDeleteAccount={session.deleteAccount}
          onRemoveDevice={session.removeDevice}
        />
      )}
      {maps && (
        <MapAppChooser
          place={maps.place}
          action={maps.action}
          t={t}
          onClose={() => browsing.setMaps(null)}
          onChoose={browsing.chooseProvider}
          copy={copy}
        />
      )}
      {current &&
        (mobile ||
          (libraryView === "split" && !mapFullscreen) ||
          (mapFullscreen && fullscreenDetails)) &&
        !editor &&
        !menu &&
        !sharePlace &&
        !settings &&
        !maps && (
          <Sheet
            title={t(current?.kind === "route" ? "routeDetails" : "placeDetails")}
            onClose={() => setSelected(null)}
            closeLabel={t("close")}
          >
            {renderDetails(current)}
          </Sheet>
        )}
      {update && !editor && (
        <Sheet
          title={t("updateReady")}
          closeLabel={t("updateLater")}
          onClose={() => setUpdate(false)}
        >
          <div className="stack">
            <p>{t(updateDraftScope === scope ? "updateDraftHint" : "updateHint")}</p>
            <button className="button primary" onClick={() => void applyUpdate()}>
              <CircleArrowUp size={20} aria-hidden="true" />
              {t("update")}
            </button>
            <button className="button outline subdued" onClick={() => setUpdate(false)}>
              {t("updateLater")}
            </button>
          </div>
        </Sheet>
      )}
    </MapBackgroundContext>
  );
}
