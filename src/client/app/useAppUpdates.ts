import { useEffect, useEffectEvent, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";
import { watchForUpdates } from "../foundation/updates";
import { flushDrafts } from "../foundation/library";
import type { Message } from "../foundation/i18n";

export function useAppUpdates(
  notify: (key: Message, error?: boolean) => void,
  clearNotice: () => void,
) {
  const [ready, setReady] = useState(false);
  const monitor = useRef<ReturnType<typeof watchForUpdates> | null>(null);
  // User intent outlives the progress notice, even on a slow activation.
  const accepted = useRef<symbol | null>(null);
  const report = useEffectEvent(notify);

  const finish = () => {
    accepted.current = null;
    setReady(false);
  };

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
      return;
    }
    let disposed = false;
    let reloading = false;
    const workers = navigator.serviceWorker;
    let controller = workers.controller;

    const reloadAfterDrafts = () => {
      if (disposed || reloading) {
        return;
      }
      reloading = true;
      finish();
      void flushDrafts()
        .then(() => {
          if (!disposed) {
            location.reload();
          }
        })
        .catch(() => {
          reloading = false;
          if (!disposed) {
            report("storageFailure", true);
          }
        });
    };

    // The browser can transfer control before Workbox announces a replacement.
    const controllerChanged = () => {
      const previous = controller;
      controller = workers.controller;
      if (previous && controller && previous !== controller) {
        reloadAfterDrafts();
      }
    };

    const settled = (activated: boolean) => {
      if (accepted.current !== null && activated) {
        reloadAfterDrafts();

        return;
      }
      if (accepted.current !== null) {
        report("updateDelayed", true);
      }
      // A replacement may have finished in another tab without taking control here.
      finish();
    };

    workers.addEventListener("controllerchange", controllerChanged);
    registerSW({
      onRegisteredSW: (_url, registration) => {
        if (registration && !disposed) {
          monitor.current?.dispose();
          monitor.current = watchForUpdates(
            registration,
            () => {
              // A new replacement needs its own acceptance.
              accepted.current = null;
              setReady(true);
            },
            settled,
          );
        }
      },
      onNeedReload: reloadAfterDrafts,
      onRegisterError: () => {},
    });

    return () => {
      disposed = true;
      workers.removeEventListener("controllerchange", controllerChanged);
      monitor.current?.dispose();
      monitor.current = null;
      accepted.current = null;
    };
  }, []);

  const apply = async () => {
    const request = Symbol();
    accepted.current = request;
    setReady(false);
    notify("updating");
    try {
      await flushDrafts();
    } catch {
      if (accepted.current === request) {
        finish();
        setReady(true);
        notify("storageFailure", true);
      }

      return;
    }
    if (accepted.current !== request) {
      return;
    }
    try {
      if (!monitor.current?.activate()) {
        // A stale offer has no worker left to message. A normal navigation
        // attaches this tab to the active build without clearing local data.
        finish();
        location.reload();
      }
    } catch {
      finish();
      setReady(true);
      notify("updateDelayed", true);
    }
  };

  const check = () => {
    const current = monitor.current;
    if (!current) {
      notify(navigator.onLine ? "serviceUnavailable" : "offline", true);

      return;
    }
    void current
      .check(true)
      .then((result) => {
        if (monitor.current !== current) {
          return;
        }
        if (result === "ready") {
          clearNotice();
          setReady(true);

          return;
        }
        notify(
          result === "current" ? "upToDate" : result === "offline" ? "offline" : "checkingUpdates",
        );
      })
      .catch(() => {
        if (monitor.current === current) {
          notify(navigator.onLine ? "serviceUnavailable" : "offline", true);
        }
      });
  };

  return { ready, dismiss: () => setReady(false), apply, check };
}
