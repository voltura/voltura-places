import { createPortal } from "react-dom";
import type { RouteGeometry } from "../../shared/routes";
import { routeLayers } from "./route-layers";
import { MapBackgroundContext } from "./MapBackgroundContext";
import { mapBackgroundLayers } from "./map-background-layers";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useMemo,
  useState,
  useContext,
  type ReactNode,
} from "react";
import L from "leaflet";
import { longitudeArcStart, wrapLongitude } from "../foundation/map-coordinates";
import { MapPinPlus, Maximize, Minimize } from "lucide-react";
import "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import type { PlaceRecord } from "../../shared/model";
import type { Message } from "../foundation/i18n";
import { Sheet } from "../ui/Sheet";
import { NaturkartanLegend } from "./NaturkartanLegend";
import type { MapPinView } from "./MapSearchMap";

type Props = {
  recording?: boolean;
  workspace?: string;
  geometry?: Record<string, RouteGeometry>;
  onExpand?: () => void;
  onBrowse?: () => void;
  onDropPin?: (view: MapPinView, trigger: HTMLButtonElement) => void;
  onMapActionRow?: (row: HTMLDivElement | null) => void;
  emptyPosition?: { latitude: number; longitude: number } | null;
  fullscreen?: boolean;
  onFullscreenChange?: (value: boolean) => void;
  preview?: boolean;
  focusId?: string | null;
  focusRequest?: number;
  places: PlaceRecord[];
  fitKey: string;
  selected: string | null;
  onSelect: (id: string, keyboard?: boolean) => void;
  categoryColor: (id: string) => string;
  t: (key: Message) => string;
};

// Keep the same children mounted while promoting the inline surface to the top layer.
function MapSurface({
  preview,
  fullscreen,
  onClose,
  label,
  children,
}: {
  preview: boolean;
  fullscreen: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inline = useRef<HTMLDivElement>(null);
  const [canvas] = useState(() => document.createElement("div"));
  const scroll = useRef({ x: 0, y: 0 });
  useLayoutEffect(() => {
    const surface = dialog.current;
    if (!surface || !inline.current) {
      return;
    }
    if (fullscreen) {
      scroll.current = { x: window.scrollX, y: window.scrollY };
      surface.appendChild(canvas);
      surface.showModal();
    } else {
      const returning = surface.open;
      inline.current.appendChild(canvas);
      if (!returning) {
        return;
      }
      surface.close();
      window.scrollTo(scroll.current.x, scroll.current.y);
    }
    canvas
      .querySelector<HTMLButtonElement>(".map-fullscreen-toggle")
      ?.focus({ preventScroll: true });
  }, [fullscreen, canvas]);
  if (preview) {
    return children;
  }

  return (
    <>
      <div className="map-surface" ref={inline} hidden={fullscreen} />
      <dialog
        ref={dialog}
        className={fullscreen ? "map-surface is-fullscreen" : "parked-map"}
        aria-label={label}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
      />
      {createPortal(children, canvas)}
    </>
  );
}

// Web Mercator cannot display the poles. Keep the stored destination unchanged.
function point(place: PlaceRecord, start = -180): L.LatLngTuple {
  return [
    Math.max(-85.05112878, Math.min(85.05112878, place.value.latitude)),
    wrapLongitude(place.value.longitude, start),
  ];
}

function placeBounds(places: PlaceRecord[], start: number, preview: boolean) {
  const bounds = L.latLngBounds([]);
  for (const place of places) {
    const location = L.latLng(point(place, start));
    bounds.extend(location);
    if (preview && place.value.accuracy !== null && place.value.accuracy > 0) {
      bounds.extend(location.toBounds(place.value.accuracy * 2));
    }
  }

  return bounds;
}

function fitPlaces(map: L.Map | null, bounds: L.LatLngBounds, preview: boolean) {
  if (!map || !bounds.isValid()) {
    return;
  }
  map.fitBounds(bounds, {
    padding: preview ? [24, 24] : [36, 36],
    maxZoom: 15,
    animate: false,
  });
}

export default function PlacesMap({
  recording = false,
  workspace = "guest",
  geometry,
  places,
  fitKey,
  selected,
  onSelect,
  categoryColor,
  t,
  preview = false,
  fullscreen = false,
  onFullscreenChange,
  onBrowse,
  onDropPin,
  onMapActionRow,
  emptyPosition,
  onExpand,
  focusId = null,
  focusRequest = 0,
}: Props) {
  const mapBackground = useContext(MapBackgroundContext);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupRef = useRef<L.MarkerClusterGroup | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  const pinsRef = useRef(new Map<string, HTMLSpanElement>());
  const previousSelected = useRef<string | null>(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [tileFailed, setTileFailed] = useState(false);
  const [terrainActive, setTerrainActive] = useState(false);
  const [choices, setChoices] = useState<string[]>([]);
  const [allVisible, setAllVisible] = useState(true);
  const start = useMemo(() => longitudeArcStart(places.map((p) => p.value.longitude)), [places]);
  const bounds = useMemo(() => placeBounds(places, start, preview), [places, start, preview]);
  const routeCount = useMemo(() => places.filter((p) => p.kind === "route").length, [places]);
  const placeCount = places.length - routeCount;
  const choiceIds = useMemo(() => new Set(choices), [choices]);
  const choiceRecords = useMemo(
    () => (choiceIds.size ? places.filter((place) => choiceIds.has(place.id)) : []),
    [places, choiceIds],
  );
  const browsing = useEffectEvent(() => {
    if (!preview && !fullscreen) {
      onBrowse?.();
    }
  });
  const live = useEffectEvent(() => ({ places, categoryColor, t, onSelect, selected, start }));
  const updateVisibility = useEffectEvent(() => {
    const map = mapRef.current;
    if (!map || preview) {
      return;
    }
    const size = map.getSize();
    if (!bounds.isValid()) {
      setAllVisible(true);

      return;
    }
    const topLeft = map.latLngToContainerPoint(bounds.getNorthWest());
    const bottomRight = map.latLngToContainerPoint(bounds.getSouthEast());
    setAllVisible(
      topLeft.x >= 24 &&
        topLeft.y >= 24 &&
        bottomRight.x <= size.x - 24 &&
        bottomRight.y <= size.y - 24,
    );
  });
  const fit = useEffectEvent(() => {
    fitPlaces(mapRef.current, bounds, preview);
    updateVisibility();
  });

  useEffect(() => {
    const map = L.map(container.current!, {
      zoomControl: false,
      attributionControl: true,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
      minZoom: 0,
      maxZoom: 19,
      dragging: !preview,
      touchZoom: !preview,
      scrollWheelZoom: !preview,
      doubleClickZoom: !preview,
      boxZoom: !preview,
      keyboard: !preview,
    }).setView([0, 0], 2);
    mapRef.current = map;
    if (!preview && !places.length) {
      if (emptyPosition) {
        map.setView([emptyPosition.latitude, emptyPosition.longitude], 15);
      } else {
        map.fitBounds(
          [
            [55.3, 10.9],
            [69.1, 24.2],
          ],
          { padding: [16, 16], animate: false },
        );
      }
    }

    // Drag is always user initiated; zoom/pan from fitBounds and resize must not hide UI.
    const userBrowse = () => {
      if (!preview) {
        browsing();
      }
    };

    const userKey = (event: KeyboardEvent) => {
      if (
        preview ||
        event.target !== map.getContainer() ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "+", "-", "="].includes(event.key)) {
        browsing();
      }
    };

    const userWheel = (event: WheelEvent) => {
      if (
        !preview &&
        event.deltaY &&
        (event.deltaY < 0 ? map.getZoom() < map.getMaxZoom() : map.getZoom() > map.getMinZoom())
      ) {
        browsing();
      }
    };

    const userTouch = (event: TouchEvent) => {
      if (!preview && event.touches.length > 1) {
        browsing();
      }
    };

    const userZoomButton = (event: MouseEvent) => {
      if ((event.target as Element).closest(".leaflet-control-zoom a:not(.leaflet-disabled)")) {
        browsing();
      }
    };

    const surface = map.getContainer();
    map.on("dragstart boxzoomend", userBrowse);
    surface.addEventListener("keydown", userKey);
    surface.addEventListener("wheel", userWheel, { passive: true });
    surface.addEventListener("touchmove", userTouch, { passive: true });
    surface.addEventListener("click", userZoomButton, true);
    surface.addEventListener("dblclick", userBrowse);

    const visibilityChanged = () => updateVisibility();

    map.on("moveend zoomend resize", visibilityChanged);
    fit();
    const { t } = live();
    if (!preview) {
      L.control.zoom({ zoomInTitle: t("zoomIn"), zoomOutTitle: t("zoomOut") }).addTo(map);
    }
    map.attributionControl.setPrefix(false);
    const group = L.markerClusterGroup({
      animate: false,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: false,
      spiderfyOnMaxZoom: false,
      maxClusterRadius: 48,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        const label = document.createElement("span");
        label.textContent = String(count);
        label.setAttribute("aria-label", `${count} ${live().t("mapPlaces")}`);

        return L.divIcon({ html: label, className: "places-map-cluster", iconSize: [48, 48] });
      },
    }).addTo(map);
    groupRef.current = group;
    group.on("clusterclick clusterkeypress", (event: L.LeafletEvent) => {
      if (event.type === "clusterkeypress") {
        const key = (event as L.LeafletKeyboardEvent).originalEvent;
        if (
          key.repeat ||
          key.altKey ||
          key.ctrlKey ||
          key.metaKey ||
          key.isComposing ||
          (key.key !== "Enter" && key.key !== " ")
        ) {
          return;
        }
        key.preventDefault();
      }
      const cluster = (event as L.LeafletEvent & { layer: L.MarkerCluster }).layer;
      const children: L.Marker[] = cluster.getAllChildMarkers();
      const first = children[0].getLatLng();
      if (
        map.getZoom() === map.getMaxZoom() ||
        children.every((marker) => marker.getLatLng().equals(first, 0))
      ) {
        const members = new Set(children);
        setChoices(
          [...markersRef.current].filter(([, marker]) => members.has(marker)).map(([id]) => id),
        );
      } else {
        browsing();
        cluster.zoomToBounds({ padding: [36, 36], animate: false });
      }
    });

    const invalidate = () => {
      map.invalidateSize({ pan: true, animate: false });
    };

    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(invalidate) : null;
    resize?.observe(container.current!);
    window.addEventListener("resize", invalidate);

    return () => {
      resize?.disconnect();
      window.removeEventListener("resize", invalidate);

      surface.removeEventListener("keydown", userKey);
      surface.removeEventListener("wheel", userWheel);
      surface.removeEventListener("touchmove", userTouch);
      surface.removeEventListener("click", userZoomButton, true);
      surface.removeEventListener("dblclick", userBrowse);
      map.off("dragstart boxzoomend", userBrowse);
      map.off("moveend zoomend resize", visibilityChanged);
      map.remove();
      markersRef.current.clear();
      pinsRef.current.clear();
      mapRef.current = null;
      groupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapRef.current) {
      return mapBackgroundLayers(
        mapRef.current,
        mapBackground,
        setOffline,
        setTileFailed,
        (source) => setTerrainActive(source === "naturkartan"),
      );
    }
  }, [mapBackground]);

  // Fit the overview first. A supplied route can fit its full path synchronously.
  useEffect(() => {
    setChoices([]);
    if (!preview && !recording) {
      fit();
    }
  }, [fitKey, preview, recording]);
  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    return routeLayers(
      mapRef.current,
      workspace,
      places,
      selected ?? focusId,
      categoryColor,
      preview || recording ? null : (id, keyboard) => live().onSelect(id, keyboard),
      { start: t("routeStartMarker"), end: t(recording ? "routeLatestMarker" : "routeEndMarker") },
      recording,
      geometry,
    );
  }, [workspace, places, selected, focusId, categoryColor, geometry, recording, preview, t]);
  useEffect(() => {
    if (!preview) {
      return;
    }
    const map = mapRef.current!;
    const circles = L.layerGroup().addTo(map);
    for (const place of places) {
      if (place.value.accuracy !== null && place.value.accuracy > 0) {
        L.circle(point(place, start), {
          radius: place.value.accuracy,
          className: "place-accuracy-radius",
          color: "#167b9b",
          weight: 1.5,
          opacity: 0.6,
          fillOpacity: 0.12,
          interactive: false,
        }).addTo(circles);
      }
    }
    if (!geometry) {
      fit();
    }

    return () => {
      circles.remove();
    };
  }, [places, start, preview, geometry]);

  useEffect(() => {
    const group = groupRef.current!;
    const liveState = live();
    const { categoryColor, start } = liveState;
    const places = liveState.places.filter((p) => p.kind === "place");
    const ids = new Set(places.map((place) => place.id));
    const removed: L.Marker[] = [];
    const added: L.Marker[] = [];
    const moved: { marker: L.Marker; position: L.LatLngTuple }[] = [];
    for (const [id, marker] of markersRef.current) {
      if (ids.has(id)) {
        continue;
      }
      removed.push(marker);
      markersRef.current.delete(id);
      pinsRef.current.delete(id);
    }
    for (const place of places) {
      const position = point(place, start);
      const className = `places-map-dot ${categoryColor(place.value.categoryId)}`;
      const existing = markersRef.current.get(place.id);
      if (existing) {
        const pin = pinsRef.current.get(place.id)!;
        if (pin.className !== className) {
          pin.className = className;
        }
        if (existing.options.alt !== place.value.name) {
          existing.options.alt = place.value.name;
          if (!preview) {
            existing.getElement()?.setAttribute("aria-label", place.value.name);
            existing.getElement()?.setAttribute("data-tooltip", place.value.name);
          }
        }
        if (!existing.getLatLng().equals(L.latLng(position), 0)) {
          removed.push(existing);
          moved.push({ marker: existing, position });
          added.push(existing);
        }
        continue;
      }
      const pin = document.createElement("span");
      pin.className = className;
      const marker = L.marker(position, {
        alt: place.value.name,
        keyboard: !preview,
        interactive: !preview,
        icon: L.divIcon({
          html: pin,
          className: "places-map-pin",
          iconSize: [48, 48],
          iconAnchor: [24, 24],
        }),
      });
      marker.on("click keypress", (event: L.LeafletEvent) => {
        if (event.type === "keypress") {
          const key = (event as L.LeafletKeyboardEvent).originalEvent;
          if (
            key.repeat ||
            key.altKey ||
            key.ctrlKey ||
            key.metaKey ||
            key.isComposing ||
            (key.key !== "Enter" && key.key !== " ")
          ) {
            return;
          }
          key.preventDefault();
        }
        setChoices([]);
        live().onSelect(place.id, event.type === "keypress");
      });
      marker.on("add", () => {
        const active = place.id === live().selected;
        marker.getElement()?.classList.toggle("is-selected", active);
        if (!preview) {
          marker.getElement()?.setAttribute("aria-pressed", String(active));
          marker.getElement()?.setAttribute("aria-label", marker.options.alt!);
          marker.getElement()?.setAttribute("data-tooltip", marker.options.alt!);
        }
      });
      markersRef.current.set(place.id, marker);
      pinsRef.current.set(place.id, pin);
      added.push(marker);
    }
    if (removed.length) {
      group.removeLayers(removed);
    }
    for (const { marker, position } of moved) {
      marker.setLatLng(position);
    }
    if (added.length) {
      group.addLayers(added);
    }
    updateVisibility();
  }, [places, categoryColor, start]);

  useEffect(() => {
    for (const id of new Set([previousSelected.current, selected])) {
      const element = id ? markersRef.current.get(id)?.getElement() : undefined;
      element?.classList.toggle("is-selected", id === selected);
      if (!preview) {
        element?.setAttribute("aria-pressed", String(id === selected));
      }
    }
    previousSelected.current = selected;
  }, [selected]);
  useEffect(() => {
    const surface = container.current;
    for (const [selector, label] of [
      [".leaflet-control-zoom-in", t("zoomIn")],
      [".leaflet-control-zoom-out", t("zoomOut")],
    ]) {
      const button = surface?.querySelector(selector);
      button?.removeAttribute("title");
      button?.setAttribute("data-tooltip", label);
      button?.setAttribute("aria-label", label);
    }
    for (const count of surface?.querySelectorAll(".places-map-cluster > span") ?? []) {
      count.setAttribute("aria-label", `${count.textContent} ${t("mapPlaces")}`);
    }
  }, [t]);
  const focusPlace = useEffectEvent(() => {
    const place = places.find((place) => place.id === focusId);
    if (place) {
      if (place.kind !== "route" || !geometry?.[place.value.geometryId]) {
        mapRef.current?.setView(point(place, start), 15, { animate: false });
      }
      if (!container.current?.closest(".split-view")) {
        container.current?.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }
  });
  useEffect(() => {
    if (focusId) {
      focusPlace();
    }
  }, [focusId, focusRequest]);

  return (
    <section
      className={`places-map-section${preview ? " places-map-preview" : ""}`}
      aria-label={fullscreen ? undefined : t(preview ? "mapPreview" : "mapView")}
    >
      <MapSurface
        preview={preview}
        fullscreen={fullscreen}
        onClose={() => onFullscreenChange?.(false)}
        label={t("mapView")}
      >
        <div className="map-toolbar sr-only" aria-live="polite">
          <p>
            {placeCount} {t(placeCount === 1 ? "mapPlace" : "mapPlaces")}{" "}
            {routeCount > 0 &&
              (routeCount === 1
                ? t("routeCountOne")
                : t("routeCountMany").replace("{count}", String(routeCount)))}
          </p>
        </div>
        {(offline || tileFailed) && (
          <p className="map-warning" role="status">
            {t(preview ? "mapPreviewUnavailable" : "mapBackgroundUnavailable")}
          </p>
        )}
        <div className="map-frame">
          <div
            ref={container}
            role="group"
            className="places-map"
            aria-label={t(preview ? "mapPreview" : "mapInstructions")}
          />
          {preview && onExpand && (
            <button
              type="button"
              className="icon-button map-preview-expand"
              aria-label={t("expandMap")}
              onClick={onExpand}
            >
              <Maximize aria-hidden="true" />
            </button>
          )}
          {!preview && (
            <div className="map-actions">
              <button
                type="button"
                className="icon-button map-fullscreen-toggle"
                aria-label={t(fullscreen ? "exitFullscreenMap" : "fullscreenMap")}
                aria-pressed={fullscreen}
                onClick={() => onFullscreenChange?.(!fullscreen)}
              >
                {fullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
              </button>
              {fullscreen && terrainActive && <NaturkartanLegend t={t} />}
              {!allVisible && (
                <button
                  className="button outline map-show-all"
                  onClick={() => {
                    fit();
                    mapRef.current?.getContainer().focus({ preventScroll: true });
                  }}
                >
                  {t("showAllPlaces")}
                </button>
              )}
            </div>
          )}
          {!preview && onDropPin && (
            <div className="map-action-row" ref={onMapActionRow}>
              <button
                type="button"
                className="button outline map-drop-pin"
                onClick={(event) => {
                  const map = mapRef.current;
                  if (map) {
                    const center = map.getCenter().wrap();
                    onDropPin(
                      {
                        latitude: Math.max(-85.05112878, Math.min(85.05112878, center.lat)),
                        longitude: center.lng,
                        zoom: map.getZoom(),
                      },
                      event.currentTarget,
                    );
                  }
                }}
              >
                <MapPinPlus size={20} aria-hidden="true" />
                {t("dropPin")}
              </button>
            </div>
          )}
        </div>
      </MapSurface>
      {choiceRecords.length > 0 && (
        <Sheet title={t("choosePlace")} closeLabel={t("close")} onClose={() => setChoices([])}>
          <div className="stack">
            {choiceRecords.map((place) => (
              <button
                key={place.id}
                className="button outline"
                onClick={(event) => {
                  setChoices([]);
                  onSelect(place.id, event.detail === 0);
                }}
              >
                {place.value.name}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </section>
  );
}
