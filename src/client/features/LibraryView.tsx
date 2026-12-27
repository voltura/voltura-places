import { categoryName } from "../../shared/category-names";
import { workspaceIdentity } from "../../shared/families";
import { ViewSwitch } from "./ViewSwitch";
import { FilterButton, type FilterProps } from "./LibraryFilters";
import { LibraryRows, MapSelection } from "./LibraryRows";
import { categoryFilter, defaultFilters, hasLibraryFilters } from "../foundation/library-selectors";
import { formatDistance } from "../foundation/distance";
import { useMapViewport } from "../ui/useViewport";
import { CategoryIcon } from "./CategoryAppearance";
import {
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Plus, Search, X, ArrowDownUp } from "lucide-react";
import type { LocalRecord, Place, VisitStatus } from "../../shared/model";
import type { Message } from "../foundation/i18n";
import type { PlaceRecord } from "../../shared/model";
import { Tooltip } from "../ui/Tooltip";

import { DeferredPlacesMap as PlacesMap } from "./DeferredPlacesMap";

type Props = Pick<
  ComponentProps<typeof PlacesMap>,
  "onDropPin" | "emptyPosition" | "onMapActionRow" | "geometry"
> &
  FilterProps & {
    images?: Map<string, string>;
    view: "list" | "map" | "split" | "gallery";
    setView: (view: "list" | "map" | "split" | "gallery") => void;
    wide: boolean;
    fallback: boolean;
    dismissFallback: () => void;
    navigate?: (p: Place) => void;
    onFocus: (id: string) => void;
    clearSelection: () => void;
    showDetails: boolean;
    fullscreen: boolean;
    onFullscreenChange: (value: boolean) => void;
    onBrowse?: () => void;
    mapFocus: { workspace: string; id: string; request: number } | null;
    onClearMapFocus: () => void;
    workspace: string | null;
    canWrite: boolean;
    title?: string;
    compactHeader?: boolean;
    headerActions?: ReactNode;
    emptyActions?: ReactNode;
    sharedItems?: boolean;
    onMapSearch?: (query: string, trigger: HTMLButtonElement) => void;
    t: (key: Message) => string;
    places: PlaceRecord[];
    filtered: PlaceRecord[];
    categories: LocalRecord[];
    visitFilter: string;
    setVisitFilter: (value: string) => void;
    visits: Map<string, VisitStatus>;
    filter: string;
    setFilter: (value: string) => void;
    search: string;
    setSearch: (value: string) => void;
    sort: string;
    canSortClosest: boolean;
    setSort: (value: string) => void;
    selected: string | null;
    setSelected: (id: string) => void;
    setEditor?: (v: {}) => void;
    categoryLabel: (r: LocalRecord) => string;
    categoryFor: (id: string) => LocalRecord | undefined;
    categoryColor: (id: string) => string;
    openMaps: (p: Place) => void;
    setMenu?: (p: PlaceRecord) => void;
    conflicts: LocalRecord[];
    onResolve: (id: string, choice: "device" | "cloud" | "both") => void;
    current: PlaceRecord | undefined;
    renderDetails?: (p: PlaceRecord) => ReactNode;
  };

export function LibraryView({
  geometry,
  images,
  view,
  extra,
  setExtra,
  collections,
  wide,
  rememberPosition,
  setCompact,
  navigate,
  onFocus,
  clearSelection,
  fallback,
  dismissFallback,
  setView,
  showDetails,
  fullscreen,
  onFullscreenChange,
  onBrowse,
  mapFocus,
  onClearMapFocus,
  workspace,
  canWrite,
  title,
  compactHeader,
  headerActions,
  emptyActions,
  sharedItems,
  onDropPin,
  onMapActionRow,
  emptyPosition,
  onMapSearch,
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
  canSortClosest,
  setSort,
  selected,
  setSelected,
  setEditor,
  categoryLabel,
  categoryFor,
  categoryColor,
  openMaps,
  setMenu,
  conflicts,
  onResolve,
  current,
  renderDetails,
  prefs,
}: Props) {
  const [fitRequest, setFitRequest] = useState(0);
  const searchField = useRef<HTMLInputElement>(null);
  const searchLabel = t(places.length ? "search" : "findFirstPlace");
  const mapSearchQuery = search.trim();
  const tagged = filter !== "all" || visitFilter !== "all" || hasLibraryFilters(extra);
  const hasFilters = !!mapSearchQuery || tagged;
  const [highlight, setHighlight] = useState<{ key: string; id: string; keyboard: boolean } | null>(
    null,
  );
  const split = view === "split";
  const mapView = split || view === "map";
  const signature = JSON.stringify([workspace, view, search, filter, visitFilter, extra]);
  const picked =
    highlight?.key === signature && mapView
      ? filtered.find((r) => r.id === highlight.id)
      : undefined;
  const shared = {
    t,
    prefs,
    images,
    workspace: workspace ?? "guest",
    position: emptyPosition,
    categoryFor,
    categoryLabel,
    categoryColor,
    visits,
  };
  useEffect(() => {
    setHighlight(null);
  }, [signature]);
  const frame = useMapViewport({
    mapView,
    split,
    fullscreen,
    selected: picked?.id,
    searchField,
    layoutKey: signature + ":" + places.length + ":" + !!compactHeader,
  });

  const choose = (id: string, keyboard = false) => {
    if (!fullscreen && (split || !showDetails)) {
      clearSelection();
      setHighlight({ key: signature, id, keyboard });
    } else {
      setHighlight(null);
      setSelected(id);
    }
  };

  const rendered = useMemo(
    () => (view === "gallery" ? filtered.filter((p) => p.value.photoId) : filtered),
    [view, filtered],
  );
  const mapSearchDisclosureId = useId();
  const visitFilterLabel = t(
    visitFilter === "places"
      ? "onlyPlaces"
      : visitFilter === "routes"
        ? "onlyRoutes"
        : visitFilter === "want"
          ? "visitWant"
          : visitFilter === "visited"
            ? "visitVisited"
            : visitFilter === "none"
              ? "visitNone"
              : "visitAll",
  );
  const selectedCategory = categories.find((category) => categoryFilter(category.id) === filter);

  const restoreFilterFocus = () => {
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        searchField.current
          ?.closest(".search-row")
          ?.querySelector<HTMLButtonElement>(".visit-filter")
          ?.focus({ preventScroll: true });
      }
    });
  };

  const clearFilters = () => {
    restoreFilterFocus();
    setSearch("");
    setFilter("all");
    setVisitFilter("all");
    setExtra(defaultFilters);
    onClearMapFocus();
    searchField.current?.blur();
  };

  const usedCategories = useMemo(
    () => new Set(places.map((p) => categoryFor(p.value.categoryId)?.id ?? "other")),
    [places, categoryFor],
  );

  const conflictPlaceNames = useMemo(() => {
    if (!conflicts.some((r) => r.kind === "visit")) {
      return null;
    }

    return new Map(places.map((place) => [place.id, place.value.name]));
  }, [places, conflicts]);

  const mapSearchDisclosure = mapSearchQuery && (
    <p id={mapSearchDisclosureId} className="small">
      {t("mapSearchDisclosure")}
    </p>
  );
  const mapSearchButton = onMapSearch && mapSearchQuery && (
    <button
      className="button primary"
      aria-describedby={mapSearchDisclosureId}
      onClick={(event) => onMapSearch(mapSearchQuery, event.currentTarget)}
    >
      {t("mapSearch")}
    </button>
  );

  const narrowMap = !wide && view === "map" && !compactHeader;
  const add = setEditor && places.length > 0 && !compactHeader && (
    <Tooltip text={t("manual")}>
      <button
        className="icon-button add-manual"
        disabled={!canWrite}
        onClick={() => setEditor({})}
        aria-label={t("manual")}
      >
        <Plus />
      </button>
    </Tooltip>
  );
  const map = mapView && workspace && (
    <div ref={frame} className="library-map">
      <Suspense fallback={<p role="status">{t("working")}</p>}>
        <PlacesMap
          onBrowse={onBrowse}
          onDropPin={onDropPin}
          onMapActionRow={onMapActionRow}
          geometry={geometry}
          emptyPosition={emptyPosition}
          fullscreen={fullscreen}
          onFullscreenChange={onFullscreenChange}
          focusId={mapFocus?.workspace === workspace ? mapFocus.id : null}
          focusRequest={mapFocus?.workspace === workspace ? mapFocus.request : 0}
          key={workspace}
          workspace={workspace}
          places={filtered}
          fitKey={signature + fitRequest}
          selected={picked?.id ?? selected}
          onSelect={choose}
          categoryColor={categoryColor}
          t={t}
        />
      </Suspense>
      {picked && !fullscreen && (
        <MapSelection
          {...shared}
          record={picked}
          focusDetails={highlight?.keyboard}
          navigate={navigate}
          close={() => setHighlight(null)}
          details={() => setSelected(picked.id)}
        />
      )}
    </div>
  );

  return (
    <main
      className={`app-main field-library${current && !split ? "" : " library-only"}${mapView ? " map-view" : ""}${split ? " split-view" : ""}`}
    >
      <section className="library-pane">
        {(compactHeader || narrowMap) && places.length > 0 && (
          <h1 className="sr-only">
            {title ?? t("library")} {rendered.length} / {places.length}
          </h1>
        )}
        {((places.length > 0 && !compactHeader && !narrowMap) || headerActions) && (
          <div className="library-title">
            {places.length > 0 && !compactHeader && (
              <h1>
                {title ?? t("library")}
                <span className="count" aria-live="polite" aria-atomic="true">
                  {hasFilters || view === "gallery"
                    ? `${rendered.length} / ${places.length}`
                    : places.length}
                </span>
              </h1>
            )}
            {headerActions}
            {add}
          </div>
        )}
        <div className="library-tools">
          <ViewSwitch
            view={view}
            setView={setView}
            t={t}
            wide={wide}
            gallery={places.length > 0 || view === "gallery"}
          />
          <div className="search-row">
            <div className="search-field">
              <Search size={20} />
              <input
                aria-label={searchLabel}
                ref={searchField}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={searchLabel}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  onClearMapFocus();
                }}
              />
              {search && (
                <button
                  className="icon-button"
                  aria-label={t("clearSearch")}
                  onClick={(event) => {
                    setSearch("");
                    onClearMapFocus();
                    if (event.detail === 0) {
                      searchField.current?.focus();
                    } else {
                      searchField.current?.blur();
                    }
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
            {narrowMap && add}
            {places.length > 0 && (
              <FilterButton
                clearFilters={clearFilters}
                key={workspace}
                {...{
                  t,
                  extra,
                  setExtra,
                  collections,
                  visitFilter,
                  setVisitFilter,
                  canSortClosest,
                  rememberPosition,
                  prefs,
                  setCompact,
                  setSort,
                  onClearMapFocus,
                }}
              />
            )}
            {places.length > 0 && view !== "map" && (
              <label
                className="sort-button"
                data-tooltip={
                  t("sort") +
                  " · " +
                  t(sort === "closest" ? "closest" : sort === "name" ? "byName" : "newest")
                }
              >
                <ArrowDownUp size={20} />
                <select
                  aria-label={t("sort")}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">{t("newest")}</option>
                  <option value="name">{t("byName")}</option>
                  {canSortClosest && <option value="closest">{t("closest")}</option>}
                </select>
              </label>
            )}
          </div>
          {mapSearchButton && (
            <div className="map-search-library-action">
              {mapSearchDisclosure}
              {mapSearchButton}
            </div>
          )}
          {fallback && (
            <div className="location-message" role="status">
              {t("sortFallback")}
              <button className="icon-button" aria-label={t("close")} onClick={dismissFallback}>
                <X size={18} />
              </button>
            </div>
          )}
          {places.length > 0 && (
            <nav className="category-chips" aria-label={t("categories")}>
              <button
                aria-pressed={filter === "all"}
                className={filter === "all" ? "active" : ""}
                onClick={() => {
                  setFilter("all");
                  onClearMapFocus();
                  setFitRequest((request) => request + 1);
                }}
              >
                {t("all")}
              </button>
              {categories
                .filter((c) => usedCategories.has(c.id))
                .map((c) => (
                  <button
                    key={c.id}
                    aria-pressed={filter === categoryFilter(c.id)}
                    className={filter === categoryFilter(c.id) ? "active" : ""}
                    onClick={() => {
                      setFilter(categoryFilter(c.id));
                      onClearMapFocus();
                    }}
                  >
                    <CategoryIcon record={c} size={18} />
                    {categoryLabel(c)}
                  </button>
                ))}
            </nav>
          )}
          {tagged && (
            <div
              className="active-filters"
              role="group"
              aria-label={t("activeFilters")}
              onClick={restoreFilterFocus}
            >
              {filter !== "all" && (
                <button
                  className="active-filter"
                  aria-label={`${t("removeFilter")}: ${selectedCategory ? categoryLabel(selectedCategory) : t("other")}`}
                  onClick={() => {
                    setFilter("all");
                    onClearMapFocus();
                  }}
                >
                  <span>{selectedCategory ? categoryLabel(selectedCategory) : t("other")}</span>
                  <X size={18} aria-hidden="true" />
                </button>
              )}
              {visitFilter !== "all" && (
                <button
                  className="active-filter"
                  aria-label={`${t("removeFilter")}: ${visitFilterLabel}`}
                  onClick={() => {
                    setVisitFilter("all");
                    onClearMapFocus();
                  }}
                >
                  <span>{visitFilterLabel}</span>
                  <X size={18} aria-hidden="true" />
                </button>
              )}
              {(
                [
                  [
                    "kind",
                    extra.kind === "all"
                      ? ""
                      : t(extra.kind === "routes" ? "onlyRoutes" : "onlyPlaces"),
                  ],
                  [
                    "photo",
                    extra.photo === "all"
                      ? ""
                      : t(extra.photo === "with" ? "withPhotos" : "withoutPhotos"),
                  ],
                  ["collection", extra.collection],
                  [
                    "radius",
                    extra.radius
                      ? t("radius") +
                        " " +
                        formatDistance(extra.radius, prefs.units, prefs.language)
                      : "",
                  ],
                ] as const
              ).map(([field, label]) =>
                label ? (
                  <button
                    className="active-filter"
                    key={field}
                    aria-label={t("removeFilter") + ": " + label}
                    onClick={() => {
                      setExtra({ ...extra, [field]: defaultFilters[field] });
                      onClearMapFocus();
                    }}
                  >
                    <span>{label}</span>
                    <X size={18} />
                  </button>
                ) : null,
              )}
              <button className="clear-filters" onClick={clearFilters}>
                {t("clearFilters")}
              </button>
            </div>
          )}
          {places.length > 0 && !rendered.length && (hasFilters || view === "gallery") && (
            <div className="no-results">
              <h2>
                {t(
                  extra.radius && !canSortClosest
                    ? "nearbyWaiting"
                    : view === "gallery" && filtered.length
                      ? "noPhotoPlaces"
                      : "noResults",
                )}
              </h2>
              {view === "gallery" && !!filtered.length && (
                <p className="muted small">
                  {t(extra.photo === "without" ? "excludedPhotos" : "noPhotoHint")}
                </p>
              )}
              {!tagged && mapSearchQuery && (
                <button
                  className="button outline"
                  onClick={(event) => {
                    clearFilters();
                    if (event.detail === 0) {
                      searchField.current?.focus();
                    }
                  }}
                >
                  {t("clearSearch")}
                </button>
              )}
            </div>
          )}
        </div>
        {view === "map" && !places.length && !hasFilters && (
          <h1 className="empty-map-title">{t(sharedItems ? "emptyPrivateTitle" : "emptyTitle")}</h1>
        )}
        {!split && map}
        {!places.length && view !== "map" && (
          <div className="empty-state">
            <h1>{t(sharedItems ? "emptyPrivateTitle" : "emptyTitle")}</h1>
            <p>{t(sharedItems ? "emptyPrivateGroups" : "emptyBody")}</p>
            {emptyActions}
          </div>
        )}
        {view !== "map" && rendered.length > 0 && (
          <LibraryRows
            key={signature + sort}
            {...shared}
            filtered={rendered}
            selected={picked?.id ?? selected}
            select={(id) => {
              if (split) {
                if (picked?.id === id) {
                  setSelected(id);

                  return;
                }
                choose(id);
                onFocus(id);
              } else {
                setSelected(id);
              }
            }}
            openMaps={openMaps}
            setMenu={setMenu}
            gallery={view === "gallery"}
            split={split}
          />
        )}
        {conflicts.length > 0 && (
          <section className="conflict-notice">
            <h2>{t("conflicts")}</h2>
            {conflicts.map((r) => (
              <div className="conflict stack" key={r.id}>
                {(r.kind === "visit" || r.deleted || r.conflict?.deleted) && (
                  <strong>
                    {r.kind === "visit"
                      ? ((r.value.libraryId === workspaceIdentity(workspace ?? "guest").family
                          ? conflictPlaceNames?.get(r.value.placeId)
                          : undefined) ?? t("myVisitStatus"))
                      : r.kind === "category"
                        ? categoryLabel(r)
                        : r.value.name}
                  </strong>
                )}
                {(["device", "cloud"] as const).map((choice) => {
                  const version = choice === "device" ? r : r.conflict;
                  if (!version) {
                    return null;
                  }
                  const label = version.deleted
                    ? t("deleted")
                    : version.kind === "visit"
                      ? t(
                          version.value.status === "visited"
                            ? "visitVisited"
                            : version.value.status === "want"
                              ? "visitWant"
                              : "visitNone",
                        ) +
                        (version.value.collections?.length
                          ? " · " + version.value.collections.join(", ")
                          : "")
                      : version.kind === "category"
                        ? categoryName(version.value, prefs.language)
                        : version.value.name;

                  return (
                    <div className="conflict-version" key={choice}>
                      <div>
                        <span>{t(choice)}</span>
                        <strong>{label}</strong>
                      </div>
                      <button
                        className="button outline"
                        aria-label={`${t("keepVersion")} · ${t(choice)} · ${label}`}
                        disabled={!canWrite}
                        onClick={() => onResolve(r.id, choice)}
                      >
                        {t("keepVersion")}
                      </button>
                    </div>
                  );
                })}
                {r.kind !== "visit" && (
                  <button
                    className="button outline"
                    disabled={!canWrite}
                    aria-description={r.value.name}
                    onClick={() => onResolve(r.id, "both")}
                  >
                    {t(
                      r.kind === "place" && !r.deleted && !r.conflict?.deleted
                        ? "keepBothPlaces"
                        : "keepBoth",
                    )}
                  </button>
                )}
              </div>
            ))}
          </section>
        )}
      </section>
      {split && map}
      {current && showDetails && !split && renderDetails && (
        <aside className="detail-pane">{renderDetails(current)}</aside>
      )}
    </main>
  );
}
