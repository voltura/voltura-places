import { geometryUsage, watchGeometry } from "../foundation/route-store";
import { formatAccuracy, formatDistance, type DistanceUnits } from "../foundation/distance";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Map } from "lucide-react";
import { draftGeometry, type RouteDraft } from "../foundation/route-recording";
import {
  geometrySummary,
  type RouteGeometry,
  ROUTE_BYTES,
  ROUTE_QUOTA,
  ROUTE_POINTS,
} from "../../shared/routes";
import type { PlaceRecord } from "../../shared/model";
import type { Message } from "../foundation/i18n";
import { DeferredPlacesMap } from "./DeferredPlacesMap";

const select = () => {};

const color = () => "green";

const previewGeometryId = "0".repeat(64);

export function RecordingPreview({
  draft,
  t,
  active,
  language,
  units,
}: {
  active: boolean;
  language: string;
  units: DistanceUnits;
  draft: RouteDraft;
  t: (key: Message) => string;
}) {
  const { id, workspace, count, startedAt } = draft;
  const [space, setSpace] = useState<number | null>(null);
  const [usageFailed, setUsageFailed] = useState(false);
  const [refresh, refetch] = useState(0);
  useEffect(() => {
    const stop = watchGeometry(workspace, null, () => refetch((x) => x + 1));

    const focus = () => refetch((x) => x + 1);

    window.addEventListener("focus", focus);

    return () => {
      stop();
      window.removeEventListener("focus", focus);
    };
  }, [workspace]);
  useEffect(() => {
    let current = true;
    setSpace(null);
    void geometryUsage(workspace).then(
      (used) => {
        if (current) {
          setUsageFailed(false);
          setSpace(Math.min(ROUTE_BYTES, ROUTE_QUOTA - used));
        }
      },
      () => {
        if (current) {
          setUsageFailed(true);
          setSpace(null);
        }
      },
    );

    return () => {
      current = false;
    };
  }, [workspace, active, refresh]);
  const remainingBytes = Math.max(0, (space ?? ROUTE_BYTES) - (draft.bytes ?? 32));
  const lowBytes = space !== null && remainingBytes < ROUTE_BYTES * 0.05;
  const lowPoints = count >= ROUTE_POINTS - 250;
  const [snapshot, setSnapshot] = useState<{ id: string; geometry: RouteGeometry } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, requestRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    if (count) {
      void draftGeometry({ id })
        .then((geometry) => {
          if (current) {
            setSnapshot({ id, geometry });
            setFailed(false);
          }
        })
        .catch(() => {
          if (current) {
            setSnapshot(null);
            setFailed(true);
          }
        });
    }

    return () => {
      current = false;
    };
  }, [id, workspace, count, retry]);
  const geometry = count && snapshot?.id === id ? snapshot.geometry : null;
  const mapData = useMemo(() => {
    if (!geometry?.segments.length) {
      return null;
    }
    const timestamp = new Date(startedAt).toISOString();
    const record: PlaceRecord = {
      id,
      kind: "route",
      revision: 0,
      generation: 0,
      dirty: false,
      deleted: false,
      value: {
        name: "",
        categoryId: "other",
        capturedAt: timestamp,
        updatedAt: timestamp,
        startedAt: timestamp,
        stoppedAt: timestamp,
        duration: 0,
        geometryId: previewGeometryId,
        ...geometrySummary(geometry),
      },
    };

    return { places: [record], geometry: { [previewGeometryId]: geometry } };
  }, [geometry, id, startedAt]);
  const last = geometry?.segments.at(-1)?.at(-1);
  const gaps = (geometry?.segments.length ?? 1) - 1;
  const summary = mapData?.places[0];
  const placeholder = (
    <div className="recording-map-placeholder">
      <Map size={30} aria-hidden="true" />
      <p role={failed ? "alert" : undefined}>
        {t(failed ? "routePreviewFailed" : count ? "working" : "routePreviewEmpty")}
      </p>
      {failed && (
        <button className="button outline" onClick={() => requestRetry((n) => n + 1)}>
          {t("retry")}
        </button>
      )}
    </div>
  );

  return (
    <div className="recording-preview">
      <p className="small route-point-count">
        {count === 0
          ? t("routeNoPoints")
          : count === 1
            ? t("routeStartRecorded")
            : `${count} ${t("routePointsRecorded")}`}
      </p>
      {usageFailed && (
        <p className="error" role="status">
          {t("spaceFailure")}
        </p>
      )}
      <div className="recording-metrics">
        {!active && (
          <span>
            {t("routeElapsed")} ·{" "}
            <strong>
              {Math.floor(draft.elapsed / 60000)}:
              {String(Math.floor(draft.elapsed / 1000) % 60).padStart(2, "0")}
            </strong>
          </span>
        )}
        {summary?.kind === "route" && (
          <strong>{formatDistance(summary.value.distance, units, language)}</strong>
        )}
        {last && (
          <span>
            {t("lastRouteFix")} ·{" "}
            <time dateTime={new Date(last[2]).toISOString()}>
              {new Date(last[2]).toLocaleString(language, {
                ...(!active ? ({ month: "short", day: "numeric" } as const) : {}),
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23",
              })}
            </time>{" "}
            {formatAccuracy(last[3], units)}
          </span>
        )}
        {gaps > 0 && (
          <strong>
            {t("routeGaps")} · {gaps}
          </strong>
        )}
        {(lowPoints || lowBytes) && (
          <span className="error" role="alert">
            {active && t("spaceLow")}{" "}
            {[
              lowPoints &&
                t("recordingCapacity").replace(
                  "{count}",
                  Math.max(0, ROUTE_POINTS - count).toLocaleString(language),
                ),
              lowBytes &&
                t("recordingBytes").replace(
                  "{count}",
                  remainingBytes > 0 && remainingBytes < 1024
                    ? "<1"
                    : Math.floor(remainingBytes / 1024).toLocaleString(language),
                ),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </div>
      <Suspense fallback={placeholder}>
        {mapData ? (
          <DeferredPlacesMap
            recording
            workspace={workspace}
            places={mapData.places}
            geometry={mapData.geometry}
            selected={id}
            fitKey={id}
            onSelect={select}
            categoryColor={color}
            t={t}
            fullscreen={fullscreen}
            onFullscreenChange={setFullscreen}
          />
        ) : (
          placeholder
        )}
      </Suspense>
    </div>
  );
}
