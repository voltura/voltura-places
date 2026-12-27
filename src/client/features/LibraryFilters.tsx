import { useEffect, useRef, useState } from "react";
import { collectionKey } from "../../shared/model";
import { ListFilter, LocateFixed, Navigation, X } from "lucide-react";
import {
  defaultFilters,
  hasLibraryFilters,
  type LibraryFilters,
} from "../foundation/library-selectors";
import { captureLocation } from "../foundation/location-review";
import { formatDistance } from "../foundation/distance";
import type { Preferences } from "../foundation/preferences";
import type { Message } from "../foundation/i18n";
import { SelectField } from "../ui/SelectField";
import { Sheet } from "../ui/Sheet";

export type FilterProps = {
  t: (key: Message) => string;
  prefs: Preferences;
  extra: LibraryFilters;
  setExtra: (next: LibraryFilters) => void;
  visitFilter: string;
  setVisitFilter: (value: string) => void;
  collections: string[];
  canSortClosest: boolean;
  rememberPosition: (p: GeolocationPosition) => void;
  setSort: (value: string) => void;
  setCompact: (compact: boolean) => void;
  onClearMapFocus: () => void;
};

type SheetProps = FilterProps & { clearFilters: () => void };

export function FilterButton(props: SheetProps) {
  const { t, extra, visitFilter } = props;
  const [open, setOpen] = useState(false);
  const active = hasLibraryFilters(extra) || visitFilter !== "all";

  return (
    <>
      <button
        type="button"
        className={"visit-filter icon-button" + (active ? " active" : "")}
        aria-label={t("visitFilter")}
        aria-description={active ? t("activeFilters") : undefined}
        data-tooltip={t("visitFilter")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <ListFilter size={22} aria-hidden="true" />
        {active && <span className="filter-dot" aria-hidden="true" />}
      </button>
      {open && <FilterSheet {...props} close={() => setOpen(false)} />}
    </>
  );
}

function FilterSheet({
  t,
  extra,
  setExtra,
  visitFilter,
  setVisitFilter,
  collections,
  close,
  prefs,
  setCompact,
  rememberPosition,
  canSortClosest,
  setSort,
  onClearMapFocus,
  clearFilters,
}: SheetProps & { close: () => void }) {
  const [reset, setReset] = useState(false);
  const [next, setNext] = useState(extra);
  const collection =
    collections.find((name) => collectionKey(name) === collectionKey(next.collection)) ?? "";
  const [visit, setVisit] = useState(visitFilter);
  const [compact, compactChange] = useState<boolean | undefined>(undefined);
  const [finding, setFinding] = useState(false);
  const [failure, setFailure] = useState<Message | null>(null);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);

  const locate = () => {
    cancel.current();
    setFailure(null);
    setFinding(true);
    cancel.current = captureLocation(
      (p) => {
        setFinding(false);
        rememberPosition(p);
      },
      (message) => {
        setFinding(false);
        setFailure(message);
      },
    );
  };

  const apply = () => {
    if (next.radius && !canSortClosest) {
      locate();

      return;
    }
    if (next.radius && !extra.radius) {
      setSort("closest");
    }
    if (reset) {
      clearFilters();
    }
    setExtra({ ...next, collection });
    setVisitFilter(visit);
    if (compact !== undefined) {
      setCompact(compact);
    }
    onClearMapFocus();
    close();
  };

  const radii =
    prefs.units === "imperial"
      ? [0.5, 1, 3, 10, 25, 50].map((n) => n * 1609.344)
      : [500, 1000, 5000, 10000, 25000, 50000];
  if (next.radius && !radii.includes(next.radius)) {
    radii.push(next.radius);
  }

  return (
    <Sheet
      title={t("visitFilter")}
      closeLabel={t("close")}
      onClose={close}
      footer={
        <div className="filter-actions">
          <button
            className="button outline"
            onClick={() => {
              setReset(true);
              setNext(defaultFilters);
              setVisit("all");
              cancel.current();
              setFinding(false);
              setFailure(null);
            }}
          >
            {t("clearFilters")}
          </button>
          <button className="button primary" disabled={finding} onClick={apply}>
            {t(next.radius && !canSortClosest ? "locateNearby" : "showResults")}
          </button>
        </div>
      }
    >
      <div className="stack filter-options">
        <label>
          {t("typeFilter")}
          <SelectField
            value={next.kind}
            onChange={(e) => setNext({ ...next, kind: e.target.value as LibraryFilters["kind"] })}
          >
            <option value="all">{t("all")}</option>
            <option value="places">{t("onlyPlaces")}</option>
            <option value="routes">{t("onlyRoutes")}</option>
          </SelectField>
        </label>
        <label>
          {t("myVisitStatus")}
          <SelectField value={visit} onChange={(e) => setVisit(e.target.value)}>
            <option value="all">{t("visitAll")}</option>
            <option value="want">{t("visitWant")}</option>
            <option value="visited">{t("visitVisited")}</option>
            <option value="none">{t("visitNone")}</option>
          </SelectField>
        </label>
        <label>
          {t("photoFilter")}
          <SelectField
            value={next.photo}
            onChange={(e) => setNext({ ...next, photo: e.target.value as LibraryFilters["photo"] })}
          >
            <option value="all">{t("anyPhotos")}</option>
            <option value="with">{t("withPhotos")}</option>
            <option value="without">{t("withoutPhotos")}</option>
          </SelectField>
        </label>
        {collections.length > 0 && (
          <label>
            {t("collections")}
            <SelectField
              value={collection}
              onChange={(e) => setNext({ ...next, collection: e.target.value })}
            >
              <option value="">{t("allCollections")}</option>
              {collections.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </SelectField>
          </label>
        )}
        <div className="radius-picker">
          <label>
            <span>
              <Navigation size={16} /> {t("nearbyPlaces")}
            </span>
            <SelectField
              value={next.radius}
              aria-describedby="nearby-help"
              onChange={(e) => {
                cancel.current();
                setFinding(false);
                setNext({ ...next, radius: Number(e.target.value) });
                setFailure(null);
              }}
            >
              <option value={0}>{t("anyDistance")}</option>
              {radii.map((r) => (
                <option key={r} value={r}>
                  {t("radius")} {formatDistance(r, prefs.units, prefs.language)}
                </option>
              ))}
            </SelectField>
          </label>
          <p className="small muted" id="nearby-help">
            {t("nearbyHelp")}
          </p>
          {failure && (
            <p role="alert" className="error">
              {t(failure)}
            </p>
          )}
          {finding && (
            <button
              className="button outline"
              onClick={() => {
                cancel.current();
                setFinding(false);
              }}
            >
              <X size={18} />
              {t("cancelCapture")}
            </button>
          )}
          {!finding && !canSortClosest && !next.radius && (
            <button className="button outline" onClick={locate}>
              <LocateFixed size={18} />
              {t("locateNearby")}
            </button>
          )}
        </div>
        <label>
          {t("compactRows")}
          <input
            type="checkbox"
            checked={compact ?? !!prefs.compactRows}
            onChange={(e) => compactChange(e.target.checked)}
          />
        </label>
      </div>
    </Sheet>
  );
}
