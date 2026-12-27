import { useCallback, useEffect, useRef, useState } from "react";
import { deviceLocation, validPosition } from "../foundation/location-review";

// Session-only location: never infer the user's position from a saved place.
export function useCurrentPosition() {
  const [position, setPosition] = useState<GeolocationPosition | null>(null);
  const [listPosition, setListPosition] = useState<GeolocationPosition | null>(null);
  const expiry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const locationRequest = useRef(0);
  const rememberPosition = useCallback((next: GeolocationPosition | null) => {
    locationRequest.current++;
    clearTimeout(expiry.current);
    if (document.hidden || !next || !validPosition(next)) {
      setPosition(null);
      setListPosition(null);

      return;
    }
    setPosition(next);
    // Keep live distances moving, but don't reorder the row being read,
    // clicked or reached by keyboard. Location loss still clears both fixes.
    if (!readingList()) {
      setListPosition(next);
    }
    expiry.current = setTimeout(
      () => {
        setPosition(null);
        setListPosition(null);
      },
      60000 - (Date.now() - next.timestamp),
    );
  }, []);

  useEffect(() => {
    let active = true;
    const geo = deviceLocation();
    let generation = 0;
    let permission: PermissionStatus | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;

    const stop = () => {
      generation++;
      clearInterval(poll);
      poll = undefined;
    };

    const update = () => {
      if (!active) {
        return;
      }
      stop();
      if (document.hidden || permission?.state !== "granted") {
        rememberPosition(null);

        return;
      }
      const request = generation;

      const locate = () => {
        if (!active || generation !== request) {
          return;
        }
        if (document.hidden || permission?.state !== "granted") {
          update();

          return;
        }
        const attempt = ++locationRequest.current;

        const isCurrent = () =>
          active && request === generation && attempt === locationRequest.current;

        const failed = () => {
          if (isCurrent()) {
            rememberPosition(null);
          }
        };

        try {
          if (!geo) {
            failed();

            return;
          }
          geo.getCurrentPosition(
            (next) => {
              if (isCurrent()) {
                rememberPosition(next);
              }
            },
            failed,
            { maximumAge: 0, timeout: 15000, enableHighAccuracy: false },
          );
        } catch {
          failed();
        }
      };

      locate();
      poll = setInterval(locate, 30000);
    };

    // Save position can supply a fix even without a usable Permissions API.
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) {
        update();
      }
    };

    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", update);
    // Querying permission never opens the browser's location prompt.
    if (geo) {
      void Promise.resolve()
        .then(() => navigator.permissions?.query?.({ name: "geolocation" }))
        .then((result) => {
          if (!active || !result) {
            return;
          }
          permission = result;
          try {
            permission.addEventListener?.("change", update);
          } catch {}
          update();
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      stop();
      clearTimeout(expiry.current);
      try {
        permission?.removeEventListener?.("change", update);
      } catch {}
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", update);
    };
  }, [rememberPosition]);

  useEffect(() => {
    if (!position || position === listPosition) {
      return;
    }

    let active = true;

    const release = () => {
      if (active && !readingList()) {
        setListPosition(position);
      }
    };

    const afterMove = () => queueMicrotask(release);

    const events = [
      "focusin",
      "focusout",
      "pointerover",
      "pointerout",
      "pointerup",
      "pointercancel",
      "close",
    ];
    for (const name of events) {
      document.addEventListener(name, afterMove, true);
    }
    release();

    return () => {
      active = false;
      for (const name of events) {
        document.removeEventListener(name, afterMove, true);
      }
    };
  }, [position, listPosition]);

  return { position, listPosition: position ? (listPosition ?? position) : null, rememberPosition };
}

function readingList() {
  return (
    !!document.querySelector(
      ".place-list:focus-within,.place-list:active,.load-more:focus,dialog[open]",
    ) ||
    (matchMedia("(hover: hover)").matches && !!document.querySelector(".place-list:hover"))
  );
}
