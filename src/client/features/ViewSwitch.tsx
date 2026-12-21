import { useLayoutEffect, useRef } from "react";
import { Columns2, Images, Map as MapIcon, List } from "lucide-react";
import type { Message } from "../foundation/i18n";

const modes = [
  ["list", "listView", List],
  ["map", "mapView", MapIcon],
  ["split", "splitView", Columns2],
  ["gallery", "galleryView", Images],
] as const;
export type ViewMode = (typeof modes)[number][0];

export function ViewSwitch({
  view,
  setView,
  wide,
  gallery,
  t,
}: {
  view: ViewMode;
  setView: (view: ViewMode) => void;
  wide: boolean;
  gallery: boolean;
  t: (key: Message) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = ref.current!;
    const labels = [...bar.querySelectorAll<HTMLElement>(".view-label")];

    const fit = () => {
      const style = getComputedStyle(bar);
      const width =
        bar.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) -
        parseFloat(style.columnGap) * (labels.length - 1);
      // A hidden label keeps its intrinsic size, so remeasure on zoom, font
      // load or translation without briefly expanding a button into two rows.
      const widths = labels.map((label) => {
        const button = label.parentElement!;
        const rule = getComputedStyle(button);

        return Math.ceil(
          label.getBoundingClientRect().width +
            button.querySelector("svg")!.getBoundingClientRect().width +
            parseFloat(rule.columnGap) +
            parseFloat(rule.paddingLeft) +
            parseFloat(rule.paddingRight),
        );
      });
      const total = widths.reduce((sum, value) => sum + value, 0);
      const fit =
        Math.max(...widths) * labels.length <= width
          ? "equal"
          : total <= width
            ? "flex"
            : gallery && total - widths.at(-1)! + 48 <= width
              ? "compact"
              : "icons";
      if (bar.dataset.fit !== fit) {
        bar.dataset.fit = fit;
      }
      for (const label of labels) {
        const button = label.parentElement!;
        if (fit === "icons" || (fit === "compact" && button.classList.contains("gallery-toggle"))) {
          button.dataset.tooltip = label.textContent ?? "";
        } else {
          delete button.dataset.tooltip;
        }
      }
    };

    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    for (const label of labels) {
      observer.observe(label);
    }
    fit();

    return () => observer.disconnect();
  }, [wide, gallery, t, view]);

  return (
    <div ref={ref} className="library-view-switch" role="group" aria-label={t("libraryView")}>
      {modes
        .filter(([mode]) => (mode === "split" ? wide : mode === "gallery" ? gallery : true))
        .map(([mode, key, Icon]) => (
          <button
            className={mode === "gallery" ? "gallery-toggle" : undefined}
            key={mode}
            aria-label={t(key)}
            aria-pressed={view === mode}
            onClick={() => setView(mode)}
          >
            <Icon size={20} aria-hidden="true" />
            <span className="view-label">{t(key)}</span>
          </button>
        ))}
    </div>
  );
}
