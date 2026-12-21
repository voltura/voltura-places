import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";

const desktopQuery = "(min-width: 701px) and (hover: hover) and (pointer: fine)";

export function useDesktopSaveBar() {
  const [desktop, setDesktop] = useState(() => matchMedia(desktopQuery).matches);
  useEffect(() => {
    const query = matchMedia(desktopQuery);

    const update = () => setDesktop(query.matches);

    query.addEventListener("change", update);
    update();

    return () => query.removeEventListener("change", update);
  }, []);

  return desktop;
}

const scrollPosition = () => {
  const end = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  return { y: Math.min(end, Math.max(0, window.scrollY)), end };
};

// Presentation-only state; saved places and capture never depend on visibility.
export function useAutoHideSaveBar(
  enabled: boolean,
  blocked: boolean,
  resetKey: string,
  timed: boolean,
  dock: RefObject<HTMLDivElement | null>,
) {
  const restart = useRef<(() => void) | null>(null);
  const [hidden, setHidden] = useState(false);
  const scroll = useRef({ y: 0, end: 0, distance: 0, direction: 0 });

  const resetScroll = () => {
    scroll.current = { ...scrollPosition(), distance: 0, direction: 0 };
  };

  const reveal = () => {
    setHidden(false);
    resetScroll();
    restart.current?.();
  };

  const browse = (idle = false) => {
    const active = document.activeElement;
    if (
      !enabled ||
      blocked ||
      document.querySelector("dialog:modal") ||
      active?.closest("input, textarea, select, [contenteditable]:not([contenteditable=false])") ||
      (active?.closest(".app-header, .save-dock") && (!idle || active.matches(":focus-visible"))) ||
      (idle && dock.current?.querySelector(".save-action:hover, .save-bar-preferences:hover"))
    ) {
      return;
    }
    setHidden(true);
  };

  useEffect(() => {
    reveal();
  }, [enabled, blocked, resetKey]);
  const isHidden = enabled && !blocked && hidden;
  const onTimeout = useEffectEvent(() => browse(true));
  useEffect(() => {
    const bar = dock.current;
    if (!bar || !timed || !enabled || blocked || isHidden) {
      return;
    }
    let timer: number | undefined;

    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden) {
        timer = window.setTimeout(onTimeout, 5000);
      }
    };

    // Browsing cards shouldn't extend the timer. Give a fresh interval after
    // using the bar, leaving a focused field or coming back to this tab.
    const leaveField = (event: FocusEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(".app-header, .save-dock, input, textarea, select, [contenteditable]")
      ) {
        schedule();
      }
    };

    restart.current = schedule;
    schedule();
    bar.addEventListener("pointerout", schedule);
    document.addEventListener("focusout", leaveField);
    document.addEventListener("visibilitychange", schedule);

    return () => {
      restart.current = null;
      window.clearTimeout(timer);
      bar.removeEventListener("pointerout", schedule);
      document.removeEventListener("focusout", leaveField);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [enabled, blocked, timed, isHidden, resetKey, dock]);

  const onScroll = useEffectEvent(() => {
    const { y, end } = scrollPosition();
    // Safari's elastic overscroll can exceed either edge. Returning from that
    // bounce, or clamping after the dock/viewport resizes, is not browsing up.
    const previousY = Math.min(end, scroll.current.y);
    const delta = y - previousY;
    if (end !== scroll.current.end) {
      scroll.current = { y: previousY, end, distance: 0, direction: 0 };
    }
    if (!delta) {
      return;
    }
    const direction = Math.sign(delta);
    const distance =
      direction === scroll.current.direction
        ? scroll.current.distance + Math.abs(delta)
        : Math.abs(delta);
    scroll.current = { y, end, direction, distance };
    if (direction < 0 && distance >= 24) {
      reveal();
    } else if (direction > 0 && distance >= 48) {
      browse();
    }
  });
  useEffect(() => {
    if (!enabled) {
      return;
    }
    resetScroll();

    const listener = () => onScroll();

    window.addEventListener("scroll", listener, { passive: true });

    return () => window.removeEventListener("scroll", listener);
  }, [enabled]);

  return { hidden: isHidden, reveal, browse: () => browse(), rebase: resetScroll };
}
