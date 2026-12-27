import { useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import {
  Route,
  Map as MapIcon,
  MoreHorizontal,
  Check,
  Bookmark,
  Navigation,
  Info,
  X,
} from "lucide-react";
import { CategoryIcon } from "./CategoryAppearance";
import { Thumbnail } from "./PlacePhoto";
import { dateAppearsInPlaceName } from "../foundation/place-labels";
import { distanceMetres, bearing, formatDistance } from "../foundation/distance";
import type { LocalRecord, PlaceRecord, VisitStatus, Place } from "../../shared/model";
import type { Message } from "../foundation/i18n";
import type { Preferences } from "../foundation/preferences";

type Shared = {
  images?: Map<string, string>;
  t: (key: Message) => string;
  prefs: Preferences;
  workspace: string;
  position?: { latitude: number; longitude: number; accuracy?: number } | null;
  categoryFor: (id: string) => LocalRecord | undefined;
  categoryLabel: (r: LocalRecord) => string;
  categoryColor: (id: string) => string;
  visits: Map<string, VisitStatus>;
};

function RowContent({
  record,
  formatter,
  t,
  prefs,
  images,
  workspace,
  position,
  categoryFor,
  categoryLabel,
  categoryColor,
  visits,
}: Shared & { record: PlaceRecord; formatter?: Intl.DateTimeFormat }) {
  const value = record.value;
  const category = categoryFor(value.categoryId);
  const visit = visits.get(record.id);
  const meters = position ? distanceMetres(position, value) : null;
  const heading =
    position && meters !== null && meters > Math.max(1, position.accuracy ?? 0)
      ? bearing(position, value)
      : null;
  const date =
    formatter && record.kind !== "route" && !dateAppearsInPlaceName(value)
      ? formatter.format(new Date(value.capturedAt))
      : null;

  return (
    <>
      <span className={"place-marker " + categoryColor(value.categoryId)}>
        {record.kind === "route" ? (
          <>
            <span className="sr-only">{t("route")}</span>
            <Route size={25} />
          </>
        ) : (
          <CategoryIcon record={category} size={24} />
        )}
        {value.photoId &&
          (images ? (
            <span className="row-thumbnail">
              <img
                loading="lazy"
                decoding="async"
                src={images.get(value.photoId)}
                alt=""
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            </span>
          ) : (
            <Thumbnail workspace={workspace} id={value.photoId} t={t} />
          ))}
      </span>
      <span className="card-text">
        <strong>
          {value.name}
          {visit && visit !== "none" && (
            <span
              className="card-visit"
              role="img"
              aria-label={t(visit === "visited" ? "visitVisited" : "visitWant")}
            >
              {visit === "visited" ? <Check size={15} /> : <Bookmark size={15} />}
            </span>
          )}
        </strong>
        <span className="row-meta">
          {category ? categoryLabel(category) : t("other")}
          {record.kind === "route" && (
            <span>
              {" "}
              ·{" "}
              {record.value.duration > 0 && record.value.duration < 60000
                ? "<1"
                : Math.floor(record.value.duration / 60000)}{" "}
              min ·{" "}
              <span className="keep-unit">
                {formatDistance(record.value.distance, prefs.units, prefs.language)}
              </span>
            </span>
          )}
          {meters !== null && (
            <span className="distance-readout" data-tooltip={t("directDistance")}>
              <span className="sr-only">{t("directDistance")} </span> ·{" "}
              {record.kind === "route" ? t("distanceStart") + " " : ""}
              {formatDistance(meters, prefs.units, prefs.language)}
              {heading !== null && (
                <span
                  className="heading-arrow"
                  role="img"
                  aria-label={(Math.round(heading) % 360) + "°"}
                >
                  <Navigation
                    size={14}
                    fill="currentColor"
                    style={{ transform: "rotate(" + (heading - 45) + "deg)" }}
                  />
                </span>
              )}
            </span>
          )}
          {date && meters === null && (
            <>
              <span className="middle-dot">·</span>
              <span className="card-date">{date}</span>
            </>
          )}
        </span>
        {value.description && <span className="row-note">{value.description}</span>}
      </span>
    </>
  );
}

type RowsProps = Shared & {
  filtered: PlaceRecord[];
  selected: string | null;
  select: (id: string) => void;
  openMaps: (value: Place) => void;
  setMenu?: (r: PlaceRecord) => void;
  gallery: boolean;
  split: boolean;
};

const batchSize = 48;

export function LibraryRows({
  filtered,
  selected,
  select,
  openMaps,
  setMenu,
  gallery,
  split,
  ...shared
}: RowsProps) {
  const { t, prefs } = shared;
  const [limit, setLimit] = useState(batchSize);
  const more = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!split || !selected || document.querySelector("dialog[open]")) {
      return;
    }
    const row = list.current?.querySelector(".place-card.selected");
    if (!row || row.contains(document.activeElement)) {
      return;
    }
    const bounds = row.getBoundingClientRect();
    const bottom = document.querySelector(".save-dock")?.getBoundingClientRect().top ?? innerHeight;
    const pane = row.closest(".library-pane")?.getBoundingClientRect();
    if (
      bounds.bottom > Math.min(bottom, pane?.bottom ?? innerHeight, innerHeight) ||
      bounds.top < Math.max(0, pane?.top ?? 0)
    ) {
      row.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }, [split, selected]);
  const formatter = useMemo(
    () => new Intl.DateTimeFormat(prefs.language, { day: "numeric", month: "short" }),
    [prefs.language],
  );
  const selectedIndex = split && selected ? filtered.findIndex((p) => p.id === selected) : -1;
  // A distant selection from the map should not mount thousands of intervening rows.
  const pinned = selectedIndex >= limit ? filtered[selectedIndex] : null;
  const visible = filtered.slice(0, limit);
  if (pinned) {
    visible.unshift(pinned);
  }
  const remaining = filtered.length - visible.length;

  const next = () => setLimit((n) => n + batchSize);

  useEffect(() => {
    if (!more.current || !remaining) {
      return;
    }
    if (typeof IntersectionObserver !== "function") {
      return;
    }
    let active = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (active && entry.isIntersecting && document.activeElement !== more.current) {
          next();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(more.current);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [remaining]);

  return (
    <>
      <div
        ref={list}
        className={
          "place-list field-rows" +
          (gallery ? " photo-gallery" : prefs.compactRows ? " compact-rows" : "")
        }
      >
        {visible.map((p) => (
          <article key={p.id} className={"place-card" + (selected === p.id ? " selected" : "")}>
            <button
              className="card-main"
              data-record={p.id}
              aria-current={selected === p.id ? "true" : undefined}
              onClick={() => select(p.id)}
            >
              <RowContent {...shared} record={p} formatter={formatter} />
            </button>
            <div className="card-actions">
              <button
                className="card-maps"
                aria-description={p.value.name}
                aria-label={t(
                  shared.images ? "exampleShowMap" : p.kind === "route" ? "routeStart" : "openMaps",
                )}
                data-tooltip={t(
                  shared.images ? "exampleShowMap" : p.kind === "route" ? "routeStart" : "openMaps",
                )}
                onClick={() => openMaps(p.value)}
              >
                <MapIcon size={21} />
              </button>
              {setMenu && (
                <button
                  className="icon-button"
                  aria-haspopup="dialog"
                  aria-label={t(p.kind === "route" ? "routeDetails" : "edit") + ": " + p.value.name}
                  onClick={() => setMenu(p)}
                >
                  <MoreHorizontal size={21} />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      {remaining > 0 && (
        <button
          ref={more}
          className="button outline load-more"
          onClick={(e) => {
            const first = e.currentTarget.previousElementSibling;
            const id = filtered[limit + (selectedIndex === limit ? 1 : 0)]?.id;
            next();
            requestAnimationFrame(() =>
              first
                ?.querySelector<HTMLButtonElement>(
                  `.card-main[data-record="${CSS.escape(id ?? "")}"]`,
                )
                ?.focus(),
            );
          }}
        >
          {t("morePlaces")} · {visible.length} / {filtered.length}
        </button>
      )}
    </>
  );
}

export function MapSelection({
  record,
  close,
  navigate,
  details,
  focusDetails,
  ...shared
}: Shared & {
  record: PlaceRecord;
  close: () => void;
  navigate?: (value: Place) => void;
  details: () => void;
  focusDetails?: boolean;
}) {
  const { t } = shared;
  const action = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    // Re-fitting the map can replace the endpoint that received Enter/Space.
    if (focusDetails) {
      action.current?.focus({ preventScroll: true });
    }
  }, [record.id, focusDetails]);

  return (
    <div className="map-selection">
      <button className="card-main" onClick={details}>
        <RowContent {...shared} record={record} />
      </button>
      <button className="icon-button dismiss-selection" aria-label={t("close")} onClick={close}>
        <X size={20} />
      </button>
      <div className={navigate ? "action-pair" : undefined}>
        {navigate && (
          <button className="button primary" onClick={() => navigate(record.value)}>
            <Navigation size={18} />
            {t(record.kind === "route" ? "routeNavigate" : "navigate")}
          </button>
        )}
        <button ref={action} className="button outline" onClick={details}>
          <Info size={18} />
          {t("quickDetails")}
        </button>
      </div>
    </div>
  );
}
