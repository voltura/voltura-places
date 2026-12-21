import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";

// The floating controls and the dock occupy the same space at different times.
// Measure whichever is active, including safe area insets and text scaling.
export function useDockClearance(
  saveDock: RefObject<HTMLDivElement | null>,
  hidden: boolean,
  mapActionRow: HTMLElement | null,
  onRebase: () => void,
) {
  const rebase = useEffectEvent(onRebase);
  useLayoutEffect(() => {
    const dock = saveDock.current!;
    const floatingRow = document.querySelector<HTMLElement>(".show-controls")?.parentElement;
    const header = document.querySelector<HTMLElement>(".app-header")!;
    const headerContent = header.querySelector<HTMLElement>(".header-inner")!;

    const measure = () => {
      // The fixed viewport can include a themed scrollbar gutter that the page excludes.
      dock.style.width = `${header.getBoundingClientRect().width}px`;
      if (floatingRow) {
        const bounds = headerContent.getBoundingClientRect();
        const padding = getComputedStyle(headerContent);
        floatingRow.style.setProperty(
          "--controls-left",
          `${bounds.left + parseFloat(padding.paddingLeft)}px`,
        );
        floatingRow.style.setProperty(
          "--controls-right-edge",
          `${bounds.right - parseFloat(padding.paddingRight)}px`,
        );
      }
      const clearance = floatingRow
        ? floatingRow.getBoundingClientRect().height +
          parseFloat(getComputedStyle(floatingRow).bottom)
        : dock.getBoundingClientRect().height;
      document.documentElement.style.setProperty("--save-dock-height", `${clearance}px`);
      document.documentElement.style.setProperty(
        "--floating-controls-clearance",
        `${floatingRow ? clearance + 8 : 0}px`,
      );
      // Changing bottom clearance can clamp the document scroll at its end.
      // That layout adjustment is not an upward browsing gesture.
      rebase();
    };

    // A scrollbar can resize the header and the dock in the same frame.
    // Avoid changing a second observed element during resize delivery.
    let pending = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    });
    observer.observe(dock);
    observer.observe(header);
    if (floatingRow) {
      observer.observe(floatingRow);
      window.addEventListener("resize", measure);
    }
    measure();

    return () => {
      cancelAnimationFrame(pending);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      document.documentElement.style.removeProperty("--save-dock-height");
      document.documentElement.style.removeProperty("--floating-controls-clearance");
    };
  }, [hidden, mapActionRow, saveDock]);
}

export function useMapViewport({
  mapView,
  split,
  layoutKey,
  selected,
  fullscreen,
  searchField,
}: {
  mapView: boolean;
  split: boolean;
  layoutKey: string;
  selected: string | undefined;
  fullscreen: boolean;
  searchField: RefObject<HTMLInputElement | null>;
}) {
  const frame = useRef<HTMLDivElement>(null);
  // Use the unscrolled position so scrolling the page cannot resize the map.
  useLayoutEffect(() => {
    const box = frame.current;
    if (!box || !mapView) {
      return;
    }

    const input = searchField.current;

    const keepVisible = () => {
      if (
        split ||
        fullscreen ||
        document.querySelector("dialog:modal") ||
        (input && document.activeElement === input)
      ) {
        return;
      }
      const rect = box.getBoundingClientRect();
      const dock = Math.min(
        window.innerHeight,
        document.querySelector(".save-dock")?.getBoundingClientRect().top ?? window.innerHeight,
      );
      if (rect.bottom > dock && rect.top > 6) {
        window.scrollBy({
          top: Math.min(rect.bottom - dock + 8, rect.top - 6),
          behavior: "instant",
        });
      }
    };

    const measure = () => {
      const top = split
        ? Math.max(
            12,
            box.parentElement!.getBoundingClientRect().top +
              parseFloat(getComputedStyle(box.parentElement!).paddingTop),
          )
        : box.getBoundingClientRect().top + window.scrollY;
      box.style.setProperty("--map-offset", String(Math.ceil(top || 0)) + "px");
      keepVisible();
    };

    let resize = 0;

    const schedule = () => {
      cancelAnimationFrame(resize);
      resize = requestAnimationFrame(measure);
    };

    const observer = new ResizeObserver(schedule);
    // The map loads lazily and can grow after filters, translations or a
    // warning arrive. Let people type without moving the field under them.
    if (!split) {
      observer.observe(box);
      input?.addEventListener("blur", schedule);
    }
    for (const element of document.querySelectorAll(
      ".app-header,.library-switcher,.library-tools,.shared-library-notice,.library-title,.map-selection,.map-warning,.save-dock",
    )) {
      observer.observe(element);
    }

    measure();
    window.addEventListener("resize", measure);
    if (split) {
      window.addEventListener("scroll", measure, { passive: true });
    }

    return () => {
      cancelAnimationFrame(resize);
      input?.removeEventListener("blur", schedule);
      observer.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [mapView, split, layoutKey, selected, fullscreen, searchField]);

  return frame;
}
