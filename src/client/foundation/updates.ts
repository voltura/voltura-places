export function watchForUpdates(
  registration: ServiceWorkerRegistration,
  onReady: () => void,
  onSettled?: (activated: boolean) => void,
) {
  let lastCheck = -Infinity;
  let pending: Promise<"ready" | "current" | "checking" | "offline"> | undefined;
  let announced: ServiceWorker | null = null;
  let disposed = false;
  let installing: ServiceWorker | null = null;

  // A tab loaded from the network can be uncontrolled. It won't receive
  // controllerchange when this or another tab activates the waiting worker.
  const settled = () => {
    const worker = announced;
    if (!worker || (worker.state !== "activated" && worker.state !== "redundant")) {
      return;
    }
    worker.removeEventListener("statechange", settled);
    announced = null;
    if (!disposed) {
      onSettled?.(worker.state === "activated");
    }
  };

  const announce = () => {
    // First installation briefly passes through waiting before activating itself.
    const worker = registration.waiting;
    if (disposed || !registration.active || !worker || worker.state !== "installed") {
      return false;
    }
    if (worker !== announced) {
      announced?.removeEventListener("statechange", settled);
      announced = worker;
      worker.addEventListener("statechange", settled);
      onReady();
    }

    return true;
  };

  const activate = () => {
    // Recheck after the draft write. The original offer may already be gone.
    if (disposed || !announced) {
      return false;
    }
    if (announced.state === "activating") {
      return true;
    }
    if (registration.waiting !== announced || announced.state !== "installed") {
      return false;
    }
    announced.postMessage({ type: "SKIP_WAITING" });

    return true;
  };

  const stateChanged = () => {
    announce();
    if (installing?.state === "activated" || installing?.state === "redundant") {
      installing.removeEventListener("statechange", stateChanged);
      installing = null;
    }
  };

  const trackInstallation = () => {
    if (disposed) {
      return;
    }
    if (installing !== registration.installing) {
      installing?.removeEventListener("statechange", stateChanged);
      installing = registration.installing;
      installing?.addEventListener("statechange", stateChanged);
    }
    announce();
  };

  registration.addEventListener("updatefound", trackInstallation);
  trackInstallation();

  const check = (force = false) => {
    if (disposed) {
      return Promise.resolve("checking" as const);
    }
    if (announce()) {
      return Promise.resolve("ready" as const);
    }
    if (!navigator.onLine) {
      return Promise.resolve("offline" as const);
    }
    if (pending) {
      return pending;
    }
    if (registration.installing) {
      trackInstallation();

      return Promise.resolve("checking" as const);
    }
    if (!force && performance.now() - lastCheck < 10000) {
      return Promise.resolve("checking" as const);
    }
    lastCheck = performance.now();
    pending = (async () => {
      await registration.update();
      trackInstallation();
      if (announce()) {
        return "ready" as const;
      }

      return registration.installing || registration.waiting
        ? ("checking" as const)
        : ("current" as const);
    })()
      .catch((error: unknown) => {
        lastCheck = -Infinity;
        throw error;
      })
      .finally(() => {
        pending = undefined;
      });

    return pending;
  };

  const foreground = () => {
    if (document.visibilityState === "visible") {
      void check().catch(() => {});
    }
  };

  const timer = setInterval(foreground, 60000);
  window.addEventListener("pageshow", foreground);
  window.addEventListener("focus", foreground);
  window.addEventListener("online", foreground);
  document.addEventListener("visibilitychange", foreground);
  foreground();

  return {
    check,
    activate,
    dispose() {
      disposed = true;
      announced?.removeEventListener("statechange", settled);
      registration.removeEventListener("updatefound", trackInstallation);
      installing?.removeEventListener("statechange", stateChanged);
      clearInterval(timer);
      window.removeEventListener("pageshow", foreground);
      window.removeEventListener("focus", foreground);
      window.removeEventListener("online", foreground);
      document.removeEventListener("visibilitychange", foreground);
    },
  };
}
