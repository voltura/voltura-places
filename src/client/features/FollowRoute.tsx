import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { PlaceRecord } from "../../shared/model";
import type { RouteGeometry } from "../../shared/routes";
import type { Message } from "../foundation/i18n";
import { watchGeometry } from "../foundation/route-store";
import { loadGeometry } from "../foundation/route-geometry";
import { followLocation, type FollowLocation } from "../foundation/route-following";
import { indexPath, pathProgress } from "../foundation/route-progress";
import { formatDistance, formatAccuracy, type DistanceUnits } from "../foundation/distance";
import { Sheet } from "../ui/Sheet";

function UnavailableMap({ t, retryMap }: { t: (key: Message) => string; retryMap: () => void }) {
  return (
    <div className="stack" role="alert">
      <p>{t("mapModuleUnavailable")}</p>
      <button className="button outline" onClick={retryMap}>
        {t("retry")}
      </button>
    </div>
  );
}

export function FollowRoute({
  record,
  example,
  workspace,
  units,
  language,
  t,
  categoryColor,
  onClose,
}: {
  units: DistanceUnits;
  language: string;
  example?: { geometry: RouteGeometry; position: GeolocationPosition };
  record: PlaceRecord;
  workspace: string;
  t: (key: Message) => string;
  categoryColor: (id: string) => string;
  onClose: () => void;
}) {
  const [mapAttempt, setMapAttempt] = useState(0);
  const FollowRouteMap = useMemo(
    () => lazy(() => import("./FollowRouteMap").catch(() => ({ default: UnavailableMap }))),
    [mapAttempt],
  );
  const [geometry, setGeometry] = useState<RouteGeometry | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [location, setLocation] = useState<FollowLocation>({ position: null, status: "finding" });
  const locator = useRef<ReturnType<typeof followLocation> | null>(null);
  useEffect(() => {
    if (example) {
      setLocation({ position: example.position, status: "live" });

      return;
    }
    locator.current = followLocation(setLocation);

    return () => locator.current?.stop();
  }, [example]);
  const geometryId = record.kind === "route" ? record.value.geometryId : "";
  useEffect(() => {
    if (example) {
      setGeometry(example.geometry);

      return;
    }
    let active = true;
    setFailed(false);
    setGeometry(null);
    void loadGeometry(workspace, geometryId, () => active)
      .then((value) => {
        if (active) {
          setGeometry(value);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [workspace, geometryId, attempt, example]);
  useEffect(() => {
    if (!failed || example) {
      return;
    }

    const retry = () => setAttempt((previous) => previous + 1);

    const stop = watchGeometry(workspace, geometryId, retry);
    window.addEventListener("online", retry);

    return () => {
      stop();
      window.removeEventListener("online", retry);
    };
  }, [failed, workspace, geometryId, example]);
  const path = useMemo(() => (geometry ? indexPath(geometry) : null), [geometry]);
  const progress = useMemo(
    () =>
      path && location.status === "live" && location.position
        ? pathProgress(path, location.position.coords)
        : null,
    [path, location],
  );

  const distance = (metres: number) => formatDistance(metres, units, language);

  const status = {
    finding: "followFinding",
    live: "followLive",
    denied: "followDenied",
    unavailable: "followUnavailable",
    stale: "followStale",
    paused: "followPaused",
  } as const;

  return (
    <Sheet
      title={record.value.name || t("followRoute")}
      closeLabel={t("close")}
      onClose={onClose}
      className="follow-route-view"
    >
      <div className="follow-route-status" role="status">
        <span className="follow-route-key">
          <span className="follow-route-swatch" aria-hidden="true" />
          {t("followSavedRoute")}
        </span>
        {t(status[location.status])}
        {location.position && (
          <span>{formatAccuracy(location.position.coords.accuracy, units)}</span>
        )}
        {["denied", "unavailable", "stale"].includes(location.status) && (
          <button
            className="button outline"
            aria-description={t(status[location.status])}
            onClick={() => locator.current?.retry()}
          >
            {t("retry")}
          </button>
        )}
      </div>
      {progress && (
        <div className="route-progress">
          {progress.status === "near" ? (
            <>
              <div className="progress-stats">
                <span>
                  {t("progressAlong")} <strong>{distance(progress.along)}</strong>
                </span>
                <span>
                  {t("progressLeft")} <strong>{distance(progress.remaining)}</strong>
                </span>
                <span>
                  {t("progressOffset")} <strong>{distance(progress.offset)}</strong>
                </span>
              </div>
              <meter
                min={0}
                value={progress.along}
                max={progress.total}
                aria-label={t("progressEstimate")}
                data-tooltip={t("progressEstimate")}
                aria-valuetext={t("countOf")
                  .replace("{used}", distance(progress.along))
                  .replace("{total}", distance(progress.total))}
              />
            </>
          ) : (
            <p role="status">
              {progress.status === "away" && (
                <strong>
                  {t("progressOffset")} · {distance(progress.offset)}{" "}
                </strong>
              )}
              {t(
                progress.status === "poor"
                  ? "progressPoor"
                  : progress.status === "crossing"
                    ? "progressCrossing"
                    : "progressAway",
              )}
            </p>
          )}
        </div>
      )}
      {failed ? (
        <div className="stack" role="alert">
          <p>{t("followGeometryFailed")}</p>
          <button
            className="button outline"
            aria-description={t("followGeometryFailed")}
            onClick={() => setAttempt((value) => value + 1)}
          >
            {t("retry")}
          </button>
        </div>
      ) : geometry ? (
        <Suspense fallback={<p role="status">{t("working")}</p>}>
          <FollowRouteMap
            {...{ record, geometry, location, categoryColor, t }}
            retryMap={() => setMapAttempt((value) => value + 1)}
          />
        </Suspense>
      ) : (
        <p role="status">{t("working")}</p>
      )}
    </Sheet>
  );
}
