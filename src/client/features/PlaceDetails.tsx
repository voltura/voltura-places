import { OfflineAssets } from "./OfflineAssets";
import { CollectionPicker } from "./CollectionPicker";
import { CategoryIcon } from "./CategoryAppearance";
import { mapProviders } from "../foundation/map-providers";
import { placeDetailsName } from "../foundation/place-labels";
import { Map, Route, ChevronDown, Share2, Pencil, Copy, Info } from "lucide-react";
import { Suspense, useId, useMemo, useState } from "react";
import { coordinateText } from "../../shared/model";
import type { LocalRecord, Place, Entity, VisitStatus, PlaceRecord } from "../../shared/model";
import { libraryErrorMessage, type Message } from "../foundation/i18n";
import { formatAccuracy, formatDistance, type DistanceUnits } from "../foundation/distance";
import { InstallPlaces } from "./InstallPlaces";
import { PlacePhoto } from "./PlacePhoto";
import { Tooltip } from "../ui/Tooltip";

import { SelectField } from "../ui/SelectField";
import { DeferredPlacesMap as PlacesMap } from "./DeferredPlacesMap";

export function PlaceDetails({
  offerInstall,
  canWrite,
  visitStatus,
  onPersonalChange,
  memberOf,
  collections,
  record,
  workspace,
  language,
  units,
  categoryColor,
  categoryFor,
  categoryLabel,
  t,
  formatDate,
  openMaps,
  navigate,
  followRoute,
  expandMap,
  chooseMapProvider,
  setSharePlace,
  setEditor,
  copy,
}: {
  offerInstall?: boolean;
  canWrite: boolean;
  visitStatus: VisitStatus;
  collections: string[];
  memberOf: string[];
  onPersonalChange: (
    change: { status: VisitStatus } | { names: string[]; original: string[] },
  ) => Promise<void>;
  record: PlaceRecord;
  workspace: string;
  language: string;
  units: DistanceUnits;
  categoryColor: (id: string) => string;
  categoryFor: (id: string) => LocalRecord | undefined;
  categoryLabel: (r: LocalRecord) => string;
  t: (key: Message) => string;
  formatDate: (date: string) => string;
  openMaps: (place: Place) => void;
  navigate: (place: Place) => void;
  followRoute: (record: PlaceRecord) => void;
  expandMap: (record: PlaceRecord) => void;
  chooseMapProvider: (place: Place, provider: "google" | "apple" | "geo") => void;
  setSharePlace: (place: PlaceRecord) => void;
  setEditor: (value: { entity: Entity }) => void;
  copy: (text: string) => Promise<void>;
}) {
  const previewPlaces = useMemo(() => [record], [record]);
  const [visitBusy, setVisitBusy] = useState(false);
  const [visitError, setVisitError] = useState<Message | null>(null);
  const [accuracyHelp, setAccuracyHelp] = useState(false);
  const accuracyHelpId = useId();
  const visitHintId = useId();
  const coordinates = [record.value.latitude, record.value.longitude].map((value) =>
    Number(value.toFixed(6)),
  );
  const decimals = Math.max(
    ...coordinates.map((value) => value.toString().split(".")[1]?.length ?? 0),
  );

  return (
    <div className="details-content">
      <h2>{placeDetailsName(record.value)}</h2>
      <div className="details-header">
        <span className={`detail-marker ${categoryColor(record.value.categoryId)}`}>
          <CategoryIcon record={categoryFor(record.value.categoryId)} size={20} />
        </span>
        <span className="details-category">
          {categoryFor(record.value.categoryId)
            ? categoryLabel(categoryFor(record.value.categoryId)!)
            : t("other")}
        </span>
      </div>
      {record.kind === "route" && (
        <p>
          <span className="sr-only">{t("route")}</span>
          <Route size={18} aria-hidden="true" />{" "}
          {record.value.duration > 0 && record.value.duration < 60000
            ? "<1"
            : Math.floor(record.value.duration / 60000)}{" "}
          min · {formatDistance(record.value.distance, units, language)}
        </p>
      )}
      {record.value.description && <p className="place-description">{record.value.description}</p>}
      <div className="personal-visit">
        <label className="visit-status-row" data-tooltip={t("personalVisitHint")}>
          <span>{t("myVisitStatus")}</span>
          <SelectField
            aria-label={t("myVisitStatus")}
            aria-describedby={visitHintId}
            value={visitStatus}
            disabled={visitBusy}
            onChange={async (e) => {
              const value = e.target.value as VisitStatus;
              setVisitBusy(true);
              setVisitError(null);
              try {
                await onPersonalChange({ status: value });
              } catch (error) {
                setVisitError(libraryErrorMessage(error));
              } finally {
                setVisitBusy(false);
              }
            }}
          >
            <option value="none">{t("visitNone")}</option>
            <option value="want">{t("visitWant")}</option>
            <option value="visited">{t("visitVisited")}</option>
          </SelectField>
        </label>
        <span className="sr-only" id={visitHintId}>
          {t("personalVisitHint")}
        </span>
        {visitError && (
          <p className="error" role="alert">
            {t(visitError)}
          </p>
        )}
      </div>
      <CollectionPicker
        t={t}
        names={collections}
        selected={memberOf}
        onSave={(names, original) => onPersonalChange({ names, original })}
      />
      <PlacePhoto workspace={workspace} id={record.value.photoId} t={t} />
      {record.kind === "route" && (
        <button
          className="button primary"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            followRoute(record);
          }}
        >
          <Route size={20} />
          {t("followRoute")}
        </button>
      )}
      <div
        className={`details-map-actions split-actions${record.kind === "route" ? " secondary" : ""}`}
      >
        <button
          className={`button ${record.kind === "route" ? "outline" : "primary"}`}
          onClick={() => openMaps(record.value)}
        >
          <Map size={20} />
          {t(record.kind === "route" ? "routeStart" : "openMaps")}
        </button>
        <div className="details-map-picker split-picker">
          <select
            aria-label={t("openWith")}
            value=""
            onChange={(event) => {
              const provider = event.target.value;
              if (provider === "google" || provider === "apple" || provider === "geo") {
                chooseMapProvider(record.value, provider);
              }
            }}
          >
            <option value="" disabled hidden>
              {t("openWith")}
            </option>
            {mapProviders().map((provider) => (
              <option key={provider} value={provider}>
                {t(provider)}
              </option>
            ))}
          </select>
          <ChevronDown size={20} aria-hidden="true" />
        </div>
      </div>
      <button className="button outline navigate-place" onClick={() => navigate(record.value)}>
        <Route size={20} />
        {t(record.kind === "route" ? "routeNavigate" : "navigate")}
      </button>

      <div className="details-secondary-actions">
        <button className="button outline" onClick={() => setSharePlace(record)}>
          <Share2 size={18} />
          {t("shareAction")}
        </button>
        <button
          className="button outline"
          disabled={!canWrite}
          onClick={() => setEditor({ entity: record })}
        >
          <Pencil size={18} />
          {t("editAction")}
        </button>
      </div>
      {(record.kind === "route" || record.value.photoId) && (
        <OfflineAssets
          canDownload={canWrite}
          key={JSON.stringify([
            workspace,
            record.value.photoId,
            record.kind === "route" && record.value.geometryId,
          ])}
          workspace={workspace}
          path={record.kind === "route" ? record.value.geometryId : undefined}
          photo={record.value.photoId ?? undefined}
          t={t}
        />
      )}
      <div className="details-map-preview">
        <Suspense
          fallback={
            <div className="map-preview-loading" role="status">
              {t("working")}
            </div>
          }
        >
          <PlacesMap
            workspace={workspace}
            key={`${workspace}:${record.id}`}
            preview
            onExpand={() => expandMap(record)}
            places={previewPlaces}
            fitKey={`${record.value.latitude},${record.value.longitude}`}
            selected={record.kind === "route" ? record.id : null}
            onSelect={() => {}}
            categoryColor={categoryColor}
            t={t}
          />
        </Suspense>
      </div>
      <dl className="details-metadata">
        <div>
          <dt>{t("coordinates")}</dt>
          <dd className="details-coordinates">
            <p className="coordinate-display" dir="ltr">
              {coordinates.map((value) => value.toFixed(decimals)).join(", ")}
            </p>
            <Tooltip text={t("copyCoordinates")}>
              <button
                className="icon-button"
                aria-label={t("copyCoordinates")}
                onClick={() =>
                  void copy(
                    `${coordinateText(record.value.latitude)}, ${coordinateText(record.value.longitude)}`,
                  )
                }
              >
                <Copy size={20} />
              </button>
            </Tooltip>
          </dd>
        </div>
        <div>
          <dt>{t("captured")}</dt>
          <dd className="metadata-date">{formatDate(record.value.capturedAt)}</dd>
        </div>
        {record.value.accuracy !== null && (
          <div>
            <dt>{t("accuracy")}</dt>
            <dd className="metadata-accuracy">
              <span className={record.value.accuracy >= 500 ? "accuracy-imprecise" : undefined}>
                {record.value.accuracy >= 500 && (
                  <span className="accuracy-dot" aria-hidden="true" />
                )}
                {formatAccuracy(record.value.accuracy, units)}
              </span>
              <button
                className="icon-button"
                aria-label={t("accuracyInfo")}
                aria-expanded={accuracyHelp}
                aria-controls={accuracyHelpId}
                onClick={() => setAccuracyHelp(!accuracyHelp)}
              >
                <Info size={20} />
              </button>
            </dd>
          </div>
        )}
      </dl>
      {record.value.accuracy !== null && (
        <p id={accuracyHelpId} className="accuracy-help" hidden={!accuracyHelp}>
          {t("accuracyExplanation")}
        </p>
      )}
      {offerInstall && <InstallPlaces t={t} afterSave />}
    </div>
  );
}
