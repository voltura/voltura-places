import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, LocateFixed, Plus, RotateCw, Search } from "lucide-react";
import { mapSearchQuery, mapSearchResults, type MapSearchResult } from "../../shared/map-search";
import { distanceMetres } from "../foundation/distance";
import { api, ApiError } from "../foundation/http";
import type { Message } from "../foundation/i18n";
import { deviceLocation, validPosition } from "../foundation/location-review";
import type { Preferences } from "../foundation/preferences";
import { Sheet } from "../ui/Sheet";
import { DropPin, SearchMap } from "./DropPin";

type SearchState =
  | {
      status:
        | "mapSearchLoading"
        | "mapSearchOffline"
        | "mapSearchFailed"
        | "mapSearchTimedOut"
        | "mapSearchRateLimited"
        | "mapSearchInvalid";
    }
  | { status: "results"; results: MapSearchResult[] };

export function MapSearch({
  initialQuery,
  isCurrent,
  position,
  rememberPosition,
  online,
  prefs,
  t,
  canAdd,
  onAdd,
  onClose,
}: {
  initialQuery: string;
  isCurrent: () => boolean;
  position: GeolocationPosition | null;
  rememberPosition: (position: GeolocationPosition) => void;
  online: boolean;
  prefs: Pick<Preferences, "units" | "language">;
  t: (key: Message) => string;
  canAdd: boolean;
  onAdd: (result: MapSearchResult) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [state, setState] = useState<SearchState>({ status: "mapSearchLoading" });
  const [selected, select] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const [locationStatus, setLocationStatus] = useState<Message | null>(null);
  const search = useRef<AbortController | null>(null);
  const locate = useRef<AbortController | null>(null);
  const lastQuery = useRef(initialQuery);
  const queryField = useRef<HTMLInputElement>(null);
  const results = state.status === "results" ? state.results : null;
  const activeResult = results?.find(({ id }) => selected === id);
  const pickerView = useMemo(
    () =>
      activeResult && {
        latitude: activeResult.latitude,
        longitude: activeResult.longitude,
        zoom: 17,
      },
    [activeResult],
  );
  const ordered = useMemo(() => {
    const rows =
      results?.map((result) => ({
        result,
        distance: position ? distanceMetres(position.coords, result) : null,
      })) ?? [];

    return position ? rows.sort((a, b) => a.distance! - b.distance!) : rows;
  }, [results, position]);
  const imperial = prefs.units === "imperial";
  const distanceFormats = useMemo(
    () => ({
      short: new Intl.NumberFormat(prefs.language, {
        style: "unit",
        unit: imperial ? "foot" : "meter",
        maximumFractionDigits: 0,
      }),
      long: new Intl.NumberFormat(prefs.language, {
        style: "unit",
        unit: imperial ? "mile" : "kilometer",
        maximumFractionDigits: 1,
      }),
    }),
    [prefs.language, imperial],
  );

  const distanceLabel = (metres: number) => {
    const longDistance = metres / (imperial ? 1609.344 : 1000);

    return longDistance >= 1
      ? distanceFormats.long.format(longDistance)
      : distanceFormats.short.format(metres / (imperial ? 0.3048 : 1));
  };

  const submit = async (value: string) => {
    locate.current?.abort();
    setLocationStatus(null);
    search.current?.abort();
    const controller = new AbortController();
    search.current = controller;
    select(null);
    setAdjusting(false);
    lastQuery.current = value;
    const parsed = mapSearchQuery.safeParse(value);
    if (!parsed.success) {
      setState({ status: "mapSearchInvalid" });
      queryField.current?.focus();

      return;
    }
    if (!navigator.onLine) {
      setState({ status: "mapSearchOffline" });

      return;
    }
    setState({ status: "mapSearchLoading" });
    try {
      const response = await api<{ results: unknown }>(
        "/api/v1/map-search",
        { query: parsed.data },
        undefined,
        "POST",
        controller.signal,
      );
      if (!controller.signal.aborted && isCurrent()) {
        setState({ status: "results", results: mapSearchResults.parse(response.results) });
      }
    } catch (error) {
      if (!controller.signal.aborted && isCurrent()) {
        let status: SearchState["status"] = "mapSearchFailed";
        if (!navigator.onLine) {
          status = "mapSearchOffline";
        } else if (error instanceof ApiError && (error.status === 400 || error.status === 413)) {
          status = "mapSearchInvalid";
        } else if (error instanceof ApiError && error.status === 429) {
          status = "mapSearchRateLimited";
        } else if (
          (error instanceof ApiError && error.status === 504) ||
          (error instanceof DOMException && error.name === "TimeoutError")
        ) {
          status = "mapSearchTimedOut";
        }
        setState({ status });
      }
    }
  };

  useEffect(() => {
    const start = new AbortController();
    queueMicrotask(() => {
      if (!start.signal.aborted && isCurrent()) {
        void submit(initialQuery);
      }
    });

    return () => {
      start.abort();
      search.current?.abort();
      locate.current?.abort();
    };
  }, []);

  const sortByDistance = () => {
    locate.current?.abort();
    const controller = new AbortController();
    locate.current = controller;
    setLocationStatus("mapSearchLocating");
    const deadline = performance.now() + 15000;
    const timer = window.setTimeout(() => complete("mapSearchLocationUnavailable"), 15000);
    controller.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });

    const complete = (message: Message | null) => {
      if (!controller.signal.aborted && isCurrent()) {
        controller.abort();
        if (performance.now() >= deadline) {
          setLocationStatus("mapSearchLocationUnavailable");

          return false;
        }
        setLocationStatus(message);

        return true;
      }

      return false;
    };

    try {
      const geo = deviceLocation();
      if (!geo) {
        complete("gpsUnsupported");

        return;
      }
      geo.getCurrentPosition(
        (next) => {
          if (validPosition(next)) {
            if (complete(null)) {
              rememberPosition(next);
            }
          } else {
            complete("mapSearchLocationUnavailable");
          }
        },
        (error) =>
          complete(error?.code === 1 ? "mapSearchLocationDenied" : "mapSearchLocationUnavailable"),
        { maximumAge: 0, timeout: 15000, enableHighAccuracy: false },
      );
    } catch {
      complete("mapSearchLocationUnavailable");
    }
  };

  const retry =
    state.status === "mapSearchFailed" ||
    state.status === "mapSearchTimedOut" ||
    state.status === "mapSearchOffline" ||
    state.status === "mapSearchRateLimited";

  return (
    <>
      <Sheet
        title={t("mapSearch")}
        closeLabel={t("mapSearchBack")}
        onClose={onClose}
        className="map-search-view"
        footer={
          activeResult &&
          canAdd && (
            <div className="map-search-actions">
              <button
                className="button outline"
                aria-description={activeResult.name}
                aria-haspopup="dialog"
                onClick={() => setAdjusting(true)}
              >
                <Crosshair size={20} aria-hidden="true" />
                {t("mapSearchAdjust")}
              </button>
              <button
                className="button primary"
                aria-description={activeResult.name}
                onClick={() => {
                  if (isCurrent()) {
                    onAdd(activeResult);
                  }
                }}
              >
                <Plus size={20} aria-hidden="true" />
                {t("mapSearchAdd")}
              </button>
            </div>
          )
        }
      >
        <div className="map-search-content stack">
          <form
            className="map-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(query);
            }}
          >
            <input
              ref={queryField}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              aria-invalid={
                (state.status === "mapSearchInvalid" && query === lastQuery.current) || undefined
              }
              aria-describedby={
                state.status === "mapSearchInvalid" && query === lastQuery.current
                  ? "map-query-error"
                  : undefined
              }
              aria-label={t("mapSearchQuery")}
              placeholder={t("mapSearchQuery")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button className="button primary" type="submit" disabled={!query.trim()}>
              <Search size={20} aria-hidden="true" />
              {t("mapSearchSubmit")}
            </button>
          </form>
          {state.status !== "results" ? (
            <div className="stack">
              <p id="map-query-error" role="status">
                {t(state.status)}
              </p>
              {retry && query.trim() === lastQuery.current.trim() && (
                <button
                  className="button outline"
                  disabled={!online}
                  onClick={() => void submit(lastQuery.current)}
                >
                  <RotateCw size={20} aria-hidden="true" />
                  {t("retry")}
                </button>
              )}
            </div>
          ) : !state.results.length ? (
            <p role="status">{t("mapSearchEmpty")}</p>
          ) : (
            <>
              <Suspense fallback={<p role="status">{t("working")}</p>}>
                <SearchMap results={state.results} selected={selected} onSelect={select} t={t} />
              </Suspense>
              <div className="map-search-list-heading">
                <h3>{t("mapSearchResults")}</h3>
                <span role="status" className="sr-only">
                  {t("mapSearchResults")} · {ordered.length}
                </span>
                {!position && (
                  <button
                    className="button outline"
                    onClick={sortByDistance}
                    disabled={locationStatus === "mapSearchLocating"}
                  >
                    <LocateFixed size={18} aria-hidden="true" />
                    {t("mapSearchDistance")}
                  </button>
                )}
              </div>
              {position && <p className="muted small">{t("mapSearchDistanceEstimate")}</p>}
              {!position && locationStatus && <p role="status">{t(locationStatus)}</p>}
              <ul className="map-search-list" aria-label={t("mapSearchResults")}>
                {ordered.map(({ result, distance }) => (
                  <li key={result.id}>
                    <button
                      className="button outline"
                      aria-pressed={result.id === selected}
                      onClick={() => select(result.id)}
                    >
                      <span>
                        <strong>{result.name}</strong>
                        <span className="muted small">
                          {[result.municipality, result.county].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      {distance !== null && <span>≈ {distanceLabel(distance)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="muted small">{t("mapSearchAttribution")}</p>
        </div>
      </Sheet>
      {adjusting && canAdd && activeResult && pickerView && (
        <DropPin
          view={pickerView}
          result={activeResult}
          t={t}
          onClose={() => setAdjusting(false)}
          onUse={(point) => {
            if (isCurrent()) {
              setAdjusting(false);
              onAdd({ ...activeResult, ...point });
            }
          }}
        />
      )}
    </>
  );
}
