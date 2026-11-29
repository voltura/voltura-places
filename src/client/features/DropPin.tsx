import { lazy, Suspense, useMemo, useState } from "react";
import { Crosshair } from "lucide-react";
import type { MapSearchResult } from "../../shared/map-search";
import type { Message } from "../foundation/i18n";
import { Sheet } from "../ui/Sheet";
import type { MapPinView, MapSearchPoint } from "./MapSearchMap";

function UnavailableMap({ t }: { t: (key: Message) => string }) {
  return <p role="status">{t("mapModuleUnavailable")}</p>;
}

export const SearchMap = lazy<typeof import("./MapSearchMap").default>(() =>
  import("./MapSearchMap").catch(() => ({ default: UnavailableMap })),
);

export function DropPin({
  view,
  result,
  busy = false,
  t,
  onUse,
  onClose,
}: {
  view: MapPinView;
  result?: MapSearchResult;
  busy?: boolean;
  t: (key: Message) => string;
  onUse: (point: MapSearchPoint) => void;
  onClose: () => void;
}) {
  const [point, setPoint] = useState<MapSearchPoint | null>(null);
  const results = useMemo(() => (result ? [result] : []), [result]);

  return (
    <Sheet
      title={t(result ? "mapSearchAdjust" : "dropPin")}
      subtitle={result?.name}
      closeLabel={t("cancel")}
      onClose={onClose}
      className="map-search-view map-search-picker"
      footer={
        <button
          className="button primary"
          disabled={!point || busy}
          onClick={() => point && onUse(point)}
        >
          <Crosshair size={20} aria-hidden="true" />
          {t(result ? "mapSearchUsePoint" : "useThisSpot")}
        </button>
      }
    >
      <div className="map-search-content stack">
        <p>{t(result ? "mapSearchAdjustHint" : "dropPinHint")}</p>
        {busy && <p role="status">{t("dropPinTransferPending")}</p>}
        <Suspense fallback={<p role="status">{t("working")}</p>}>
          <SearchMap view={view} results={results} selected={null} onPick={setPoint} t={t} />
        </Suspense>
      </div>
    </Sheet>
  );
}
