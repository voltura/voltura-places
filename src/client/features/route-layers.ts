import { watchGeometry } from "../foundation/route-store";
import type { RouteGeometry } from "../../shared/routes";
import L from "leaflet";
import { loadGeometry } from "../foundation/route-geometry";
import { longitudeArcStart, wrapLongitude } from "../foundation/map-coordinates";
import type { PlaceRecord } from "../../shared/model";

export function routeLayers(
  map: L.Map,
  workspace: string,
  records: PlaceRecord[],
  selected: string | null,
  categoryColor: (id: string) => string,
  onSelect: ((id: string, keyboard?: boolean) => void) | null,
  labels: { start: string; end: string },
  recording: boolean,
  provided?: Record<string, RouteGeometry>,
  autoFit = true,
  emphasize = false,
) {
  const layer = L.layerGroup().addTo(map);
  let generation = 0;
  let disposed = false;
  let fitted = false;

  const markerFor = (
    route: PlaceRecord,
    point: readonly number[],
    finish: boolean,
    start: number,
  ) => {
    const label = document.createElement("span");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shape.setAttribute(
      "d",
      finish
        ? recording
          ? "M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12"
          : "M5 5h14v14H5z"
        : "M7 5l12 7-12 7z",
    );
    icon.appendChild(shape);
    label.appendChild(icon);
    label.className = `route-endpoint ${recording && finish ? "route-current" : ""} ${categoryColor(route.value.categoryId)}`;
    const name = `${finish ? labels.end : labels.start}${route.value.name ? `: ${route.value.name}` : ""}`;
    const marker = L.marker(
      [Math.max(-85.05112878, Math.min(85.05112878, point[0])), wrapLongitude(point[1], start)],
      {
        alt: name,
        keyboard: !!onSelect,
        interactive: !!onSelect,
        icon: L.divIcon({
          html: label,
          className: "route-marker",
          iconSize: [24, 24],
          iconAnchor: finish ? [-3, 12] : route.id === selected ? [27, 12] : [12, 12],
        }),
      },
    ).addTo(layer);
    const element = marker.getElement();
    element?.setAttribute("aria-label", name);
    if (!onSelect) {
      element?.setAttribute("role", "img");

      return;
    }
    element?.setAttribute("data-tooltip", name);
    element?.setAttribute("aria-pressed", String(route.id === selected));
    marker.on("click", () => onSelect(route.id));
    element?.addEventListener("keydown", (event) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        (event.key !== "Enter" && event.key !== " ")
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        onSelect(route.id, true);
      }
    });
  };

  const render = async () => {
    const version = ++generation;
    layer.clearLayers();
    const view = map.getBounds();
    const routes = records.filter(
      (r) =>
        r.kind === "route" &&
        (r.id === selected ||
          view.contains([
            Math.max(-85.05112878, Math.min(85.05112878, r.value.latitude)),
            wrapLongitude(r.value.longitude, map.getCenter().lng - 180),
          ])),
    );
    let index = 0;

    const current = () => !disposed && generation === version;

    const worker = async () => {
      while (index < routes.length && current()) {
        const route = routes[index++];
        if (route.kind !== "route") {
          continue;
        }
        if (route.id !== selected) {
          markerFor(
            route,
            [route.value.latitude, route.value.longitude],
            false,
            map.getCenter().lng - 180,
          );
          continue;
        }
        try {
          const geometry =
            provided?.[route.value.geometryId] ??
            (await loadGeometry(workspace, route.value.geometryId, current));
          if (!current()) {
            return;
          }
          const all = geometry.segments.flat();
          const start = longitudeArcStart(all.map((p) => p[1]));
          const bounds = L.latLngBounds([]);
          for (const segment of geometry.segments) {
            const points: L.LatLngTuple[] = [];
            for (let i = 0; i < segment.length; i++) {
              const p = segment[i];
              const point: L.LatLngTuple = [
                Math.max(-85.05112878, Math.min(85.05112878, p[0])),
                wrapLongitude(p[1], start),
              ];
              bounds.extend(point);
              points.push(point);
            }
            if (points.length === 1 && segment[0] !== all[0] && segment[0] !== all.at(-1)) {
              L.circleMarker(points[0], {
                radius: 3,
                weight: 2,
                fillOpacity: 1,
                interactive: false,
                className: `route-line ${categoryColor(route.value.categoryId)}`,
              }).addTo(layer);
            }
            if (points.length > 1) {
              if (emphasize || !recording) {
                L.polyline(points, {
                  color: "#fff",
                  weight: 9,
                  opacity: 1,
                  interactive: false,
                  className: emphasize ? "follow-route-outline" : "saved-route-outline",
                }).addTo(layer);
              }
              L.polyline(points, {
                className: `route-line ${categoryColor(route.value.categoryId)}`,
                interactive: !!onSelect,
                weight: 5,
                opacity: 1,
              })
                .on("click", () => onSelect?.(route.id))
                .addTo(layer);
            }
          }
          for (const [finish, p] of [
            [false, all[0]],
            [true, all.at(-1)!],
          ] as const) {
            if (recording && finish && all.length === 1) {
              continue;
            }
            markerFor(route, p, finish, start);
          }
          if (autoFit && !fitted && bounds.isValid()) {
            fitted = true;
            map.fitBounds(bounds, { maxZoom: 16, padding: [36, 36], animate: false });
          }
        } catch {
          if (current()) {
            markerFor(
              route,
              [route.value.latitude, route.value.longitude],
              false,
              map.getCenter().lng - 180,
            );
          }
        }
      }
    };

    await Promise.all([worker(), worker(), worker()]);
  };

  const changed = () => {
    void render();
  };

  const reconnect = () => {
    if (!provided && records.some((record) => record.kind === "route" && record.id === selected)) {
      changed();
    }
  };

  window.addEventListener("online", reconnect);

  const selectedRecord = records.find((r) => r.id === selected);
  const stopWatching =
    !provided && selectedRecord?.kind === "route"
      ? watchGeometry(workspace, selectedRecord.value.geometryId, changed)
      : undefined;
  map.on("moveend", changed);
  window.addEventListener("online", changed);
  changed();

  return () => {
    disposed = true;
    generation++;
    stopWatching?.();
    window.removeEventListener("online", reconnect);
    map.off("moveend", changed);
    window.removeEventListener("online", changed);
    layer.remove();
  };
}
