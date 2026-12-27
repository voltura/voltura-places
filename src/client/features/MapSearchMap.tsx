import { useContext, useEffect, useRef, useState } from "react";
import { Crosshair } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapSearchResult } from "../../shared/map-search";
import type { Message } from "../foundation/i18n";
import { MapBackgroundContext } from "./MapBackgroundContext";
import { mapBackgroundLayers } from "./map-background-layers";
import { NaturkartanLegend } from "./NaturkartanLegend";
import type { Preferences } from "../foundation/preferences";

export type MapSearchPoint = Pick<MapSearchResult, "latitude" | "longitude">;
export type MapPinView = MapSearchPoint & { zoom: number };

export default function MapSearchMap({
  results,
  selected,
  onSelect,
  onPick,
  view,
  t,
}: {
  results: MapSearchResult[];
  selected: string | null;
  t: (key: Message) => string;
} & (
  | { onSelect: (id: string) => void; onPick?: never; view?: never }
  | { onPick: (point: MapSearchPoint | null) => void; view: MapPinView; onSelect?: never }
)) {
  const surface = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const background = useContext(MapBackgroundContext);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [failed, setFailed] = useState(false);
  const [source, setSource] = useState<Preferences["mapBackground"] | null>(null);

  useEffect(() => {
    const instance = L.map(surface.current!, {
      scrollWheelZoom: !!onPick,
      maxZoom: 19,
      zoomAnimation: false,
      fadeAnimation: false,
    });
    map.current = instance;
    instance.attributionControl.setPrefix(false);
    if (onPick) {
      instance.setView([view.latitude, view.longitude], view.zoom);

      const updatePoint = () => {
        const { lat, lng } = instance.getCenter().wrap();
        onPick({
          latitude: Math.max(-85.051128, Math.min(85.051128, Number(lat.toFixed(6)))),
          longitude: Number(lng.toFixed(6)),
        });
      };

      instance.on("movestart", () => onPick(null));
      instance.on("moveend", updatePoint);
      instance.on("click", (event: L.LeafletMouseEvent) =>
        instance.panTo(event.latlng, { animate: false }),
      );
      updatePoint();
    } else {
      const bounds = L.latLngBounds(
        results.map(({ latitude, longitude }) => [latitude, longitude]),
      );
      instance.fitBounds(bounds, { maxZoom: 15, padding: [32, 32], animate: false });
    }
    for (const result of results) {
      const label = [result.name, result.municipality, result.county].filter(Boolean).join(", ");
      const marker = L.marker([result.latitude, result.longitude], {
        icon: L.divIcon({ className: "map-search-pin", iconSize: [30, 30], iconAnchor: [15, 15] }),
      }).addTo(instance);
      marker.getElement()?.setAttribute("aria-label", label);
      const content = document.createElement("span");
      content.textContent = label;
      const tooltip = L.tooltip({
        className: "map-search-tooltip",
        direction: "top",
        offset: [0, -14],
        opacity: 1,
      }).setContent(content);
      if (onPick) {
        instance.on("movestart", () => tooltip.remove());
        marker.on("click", () => {
          instance.setView(marker.getLatLng(), instance.getZoom(), { animate: false });
          onPick({ latitude: result.latitude, longitude: result.longitude });
          tooltip.setLatLng(marker.getLatLng()).addTo(instance);
        });
      } else {
        marker.bindTooltip(tooltip);
        marker.on("click", () => onSelect?.(result.id));
      }
      marker.getElement()?.addEventListener("keydown", (event) => {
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
          marker.fire("click");
        }
      });
      markers.current.set(result.id, marker);
    }

    const resize = () => {
      instance.invalidateSize({ pan: true, animate: false });
    };

    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    observer?.observe(surface.current!);
    window.addEventListener("resize", resize);
    const installed = markers.current;

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      instance.remove();
      installed.clear();
      map.current = null;
    };
  }, [results, onSelect, onPick, view]);

  useEffect(() => {
    for (const [direction, label] of [
      ["in", t("zoomIn")],
      ["out", t("zoomOut")],
    ]) {
      const control = surface.current?.querySelector(`.leaflet-control-zoom-${direction}`);
      control?.removeAttribute("title");
      control?.setAttribute("data-tooltip", label);
      control?.setAttribute("aria-label", label);
    }
  }, [t, results, onSelect, onPick, view]);

  useEffect(
    () => mapBackgroundLayers(map.current!, background, setOffline, setFailed, setSource),
    [background, results, onSelect, onPick, view],
  );

  useEffect(() => {
    if (onPick) {
      return;
    }
    for (const [id, marker] of markers.current) {
      marker.getElement()?.setAttribute("aria-pressed", String(id === selected));
      marker.setZIndexOffset(id === selected ? 1000 : 0);
    }
    const instance = map.current;
    const marker = selected ? markers.current.get(selected) : null;
    if (instance && marker && !instance.getBounds().pad(-0.1).contains(marker.getLatLng())) {
      instance.panTo(marker.getLatLng(), { animate: false });
    }
  }, [selected, results, onSelect, onPick]);

  return (
    <div className="map-search-map">
      {(offline || failed) && (
        <p className="map-warning" role="status">
          {t("mapBackgroundUnavailable")}
        </p>
      )}
      <div className="map-search-canvas">
        <div
          ref={surface}
          role="region"
          className="places-map"
          aria-label={t(
            onPick ? (results.length ? "mapSearchAdjustHint" : "dropPinHint") : "mapInstructions",
          )}
        />
        {onPick && <Crosshair className="map-search-crosshair" size={38} aria-hidden="true" />}
      </div>
      {source === "naturkartan" && (
        <div className="map-search-map-credit">
          <NaturkartanLegend t={t} />
          <span>{t("naturkartan")}</span>
        </div>
      )}
    </div>
  );
}
