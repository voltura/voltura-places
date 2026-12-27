import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Map, Route } from "lucide-react";
import { collectionKey, type Place, type VisitStatus } from "../../shared/model";
import { exampleLibrary, type Examples } from "../foundation/examples";
import { defaultFilters } from "../foundation/library-selectors";
import { loadPreferences, sampleReturnUrl } from "../foundation/preferences";
import { applyAppearance } from "../foundation/appearance";
import { messages, type Message } from "../foundation/i18n";
import { LibraryView } from "../features/LibraryView";
import { CollectionPicker } from "../features/CollectionPicker";
import { FollowRoute } from "../features/FollowRoute";
import { PhotoView } from "../features/PlacePhoto";
import { categoryAppearance } from "../features/CategoryAppearance";
import { MapBackgroundContext } from "../features/MapBackgroundContext";
import { Brand } from "../ui/Brand";
import { Sheet } from "../ui/Sheet";
import { useBrowsing } from "./useBrowsing";
import { SelectField } from "../ui/SelectField";
import { useLibraryQueries } from "./useLibraryQueries";

// A separate entry point keeps the account, sync, editing and GPS controllers
// out of the tour. Nothing here writes preferences, drafts, or library data.
export default function ExampleLibrary() {
  const [prefs, setPrefs] = useState(() => loadPreferences());
  const [example, setExample] = useState<Examples | null>(null);
  const [failed, setFailed] = useState(false);
  const t = useMemo(() => messages(prefs.language), [prefs.language]);
  const demoText = useCallback(
    (key: Message) => t(key === "followLive" ? "examplePosition" : key),
    [t],
  );
  useEffect(() => {
    document.documentElement.lang = prefs.language;
    document.title = t("exampleLibrary") + " · Voltura Places";
    const scheme = matchMedia("(prefers-color-scheme: dark)");

    const refresh = () => applyAppearance(prefs.theme, prefs.skin, scheme.matches);

    refresh();
    scheme.addEventListener("change", refresh);
    let active = true;
    void exampleLibrary(prefs.language === "sv").then(
      (value) => {
        if (active) {
          setExample(value);
        }
      },
      () => {
        if (active) {
          setFailed(true);
        }
      },
    );

    return () => {
      active = false;
      scheme.removeEventListener("change", refresh);
    };
  }, [prefs.language, prefs.skin, prefs.theme, t]);

  const scope = "guest";
  const browsing = useBrowsing(scope, true, prefs, setPrefs);
  const {
    libraryView,
    setLibraryView,
    setSelected,
    setMapFocus,
    setFullscreenScope,
    wide,
    extra,
    setExtra,
    filter,
    setFilter,
    visitFilter,
    setVisitFilter,
    search,
    setSearch,
    sort,
    setSort,
  } = browsing;
  const {
    categories,
    categoryFor,
    categoryLabel,
    places,
    filtered,
    visits,
    current,
    collections,
    memberships,
  } = useLibraryQueries({
    ...browsing,
    workspace: example?.workspace ?? null,
    personalWorkspace: null,
    scope,
    selectedFamily: null,
    prefs,
    currentPosition: example?.position ?? null,
  });
  useEffect(() => {
    if (extra.collection && !collections.includes(extra.collection)) {
      setExtra({
        ...extra,
        collection:
          collections.find((n) => collectionKey(n) === collectionKey(extra.collection)) ?? "",
      });
    }
  }, [collections, extra, setExtra]);
  const categoryColor = useCallback(
    (id: string) => categoryAppearance(categoryFor(id)).color,
    [categoryFor],
  );
  const [following, setFollowing] = useState(false);
  const route = useMemo(
    () =>
      example && current?.kind === "route"
        ? { geometry: example.geometry[current.value.geometryId], position: example.position }
        : undefined,
    [example, current],
  );

  const focus = (id: string) =>
    setMapFocus((previous) => ({ workspace: scope, id, request: (previous?.request ?? 0) + 1 }));

  const showPlace = (value: Place) => {
    const place = places.find((p) => p.value === value);
    if (!place) {
      return;
    }
    if (!filtered.some((p) => p.id === place.id)) {
      setFilter("all");
      setSearch("");
      setExtra(defaultFilters);
      setVisitFilter("all");
    }
    setSelected(null);
    setLibraryView("map");
    focus(place.id);
  };

  const changeVisit = (
    placeId: string,
    update: { status: VisitStatus } | { collections: string[] },
  ) => {
    setExample(
      (previous) =>
        previous && {
          ...previous,
          workspace: {
            ...previous.workspace,
            records: previous.workspace.records.map((record) =>
              record.kind === "visit" && record.value.placeId === placeId
                ? { ...record, value: { ...record.value, ...update } }
                : record,
            ),
          },
        },
    );
  };

  return (
    <MapBackgroundContext value={prefs.mapBackground}>
      <header className="app-header example-header">
        <span className="terrain" aria-hidden="true" />
        <div className="header-inner">
          <Brand />
          <a className="example-exit link-highlight" href={sampleReturnUrl(prefs.language)}>
            <ArrowLeft size={17} aria-hidden="true" />
            {t("exampleReturn")}
          </a>
        </div>
      </header>
      {example ? (
        <>
          <aside className="example-note" aria-label={t("exampleLibrary")}>
            {t("exampleIntro")}
          </aside>
          <LibraryView
            title={t("exampleLibrary")}
            view={libraryView}
            workspace={scope}
            {...{
              t,
              prefs,
              wide,
              extra,
              setExtra,
              filter,
              setFilter,
              visitFilter,
              setVisitFilter,
              search,
              setSearch,
              sort,
              setSort,
              categories,
              categoryFor,
              categoryColor,
              categoryLabel,
              filtered,
              places,
              visits,
              collections,
              setSelected,
            }}
            setView={(next) => {
              if (next !== libraryView) {
                setSelected(null);
                setMapFocus(null);
                setLibraryView(next);
              }
            }}
            emptyPosition={example.position.coords}
            geometry={example.geometry}
            images={example.images}
            onFocus={focus}
            mapFocus={browsing.mapFocus}
            onClearMapFocus={() => setMapFocus(null)}
            openMaps={showPlace}
            canWrite={false}
            selected={browsing.selected}
            clearSelection={() => setSelected(null)}
            canSortClosest
            rememberPosition={() => {}}
            setCompact={(compactRows) => setPrefs((previous) => ({ ...previous, compactRows }))}
            fallback={false}
            dismissFallback={() => {}}
            current={undefined}
            showDetails={false}
            fullscreen={browsing.fullscreenScope === scope}
            onFullscreenChange={(open) => setFullscreenScope(open ? scope : null)}
            conflicts={[]}
            onResolve={() => {}}
          />
          {current && (
            <Sheet
              title={current.value.name}
              closeLabel={t("close")}
              onClose={() => setSelected(null)}
              className="example-details"
            >
              <div className="stack">
                <p className="muted">
                  {categoryLabel(categoryFor(current.value.categoryId)!)} ·{" "}
                  {current.value.description}
                </p>
                {current.value.photoId && (
                  <PhotoView url={example.images.get(current.value.photoId)!} t={t} />
                )}
                <p>{t(current.kind === "route" ? "exampleRouteHint" : "exampleTryVisit")}</p>
                {current.kind === "route" && (
                  <button className="button primary" onClick={() => setFollowing(true)}>
                    <Route size={20} />
                    {t("followRoute")}
                  </button>
                )}
                <label className="visit-status-row">
                  <span>{t("myVisitStatus")}</span>
                  <SelectField
                    value={visits.get(current.id) ?? "none"}
                    onChange={(event) =>
                      changeVisit(current.id, { status: event.target.value as VisitStatus })
                    }
                  >
                    <option value="none">{t("visitNone")}</option>
                    <option value="want">{t("visitWant")}</option>
                    <option value="visited">{t("visitVisited")}</option>
                  </SelectField>
                </label>
                <CollectionPicker
                  t={t}
                  names={collections}
                  selected={memberships.get(current.id) ?? []}
                  onSave={async (names) => changeVisit(current.id, { collections: names })}
                />
                <button className="button outline" onClick={() => showPlace(current.value)}>
                  <Map size={19} />
                  {t("exampleShowMap")}
                </button>
              </div>
            </Sheet>
          )}
          {current && route && following && (
            <FollowRoute
              record={current}
              workspace={scope}
              example={route}
              units={prefs.units}
              language={prefs.language}
              t={demoText}
              categoryColor={categoryColor}
              onClose={() => setFollowing(false)}
            />
          )}
        </>
      ) : (
        <p className="example-note" role="status">
          {t(failed ? "exampleUnavailable" : "working")}
        </p>
      )}
    </MapBackgroundContext>
  );
}
