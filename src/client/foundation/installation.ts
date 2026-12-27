type InstallOffer = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type InstallState = {
  installed: boolean;
  available: boolean;
  pending: boolean;
  failed: boolean;
};

// Browser infrastructure starts before rendering, including while Settings is closed.
export function createInstallation(win: Window, nav: Navigator) {
  const display = win.matchMedia("(display-mode: standalone)");
  const fullscreen = win.matchMedia("(display-mode: fullscreen)");

  const minimal = win.matchMedia("(display-mode: minimal-ui)");
  const overlay = win.matchMedia("(display-mode: window-controls-overlay)");

  const installed = () =>
    display.matches ||
    minimal.matches ||
    overlay.matches ||
    (fullscreen.matches && !win.document?.fullscreenElement) ||
    (nav as Navigator & { standalone?: boolean }).standalone === true;

  let state: InstallState = {
    installed: installed(),
    available: false,
    pending: false,
    failed: false,
  };
  let offer: InstallOffer | null = null;
  let prompting: InstallOffer | null = null;
  let observedInstall = false;
  const consumed = new WeakSet<Event>();
  const listeners = new Set<() => void>();

  const update = (patch: Partial<InstallState>) => {
    if (Object.entries(patch).every(([key, value]) => state[key as keyof InstallState] === value)) {
      return;
    }
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  const refresh = () => {
    const isInstalled = observedInstall || installed();
    if (isInstalled) {
      offer = null;
      prompting = null;
    }
    update({
      installed: isInstalled,
      available: !!offer && !isInstalled,
      ...(isInstalled ? { pending: false, failed: false } : {}),
    });
  };

  const receive = (event: Event) => {
    if (installed() || state.installed || typeof (event as InstallOffer).prompt !== "function") {
      return;
    }
    event.preventDefault();
    if (event !== prompting && !consumed.has(event)) {
      prompting = null;
      offer = event as InstallOffer;
      update({ available: true, failed: false, pending: false });
    }
  };

  const onInstalled = () => {
    observedInstall = true;
    refresh();
  };

  win.addEventListener("beforeinstallprompt", receive);
  win.addEventListener("appinstalled", onInstalled);
  display.addEventListener("change", refresh);
  fullscreen.addEventListener("change", refresh);
  minimal.addEventListener("change", refresh);
  overlay.addEventListener("change", refresh);
  win.document?.addEventListener("fullscreenchange", refresh);
  win.addEventListener("pageshow", refresh);

  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    async install() {
      if (!offer || state.pending || state.installed) {
        return;
      }
      const current = offer;
      offer = null; // Browser offers can only be used once, including dismissal/failure.
      consumed.add(current);
      prompting = current;
      update({ available: false, pending: true, failed: false });
      try {
        await Promise.all([current.prompt(), current.userChoice]); // Called synchronously from the user's click.
      } catch {
        if (prompting === current) {
          update({ failed: true });
        }
      } finally {
        if (prompting === current) {
          prompting = null;
          update({ pending: false });
        }
      }
    },
    dispose() {
      win.removeEventListener("beforeinstallprompt", receive);
      win.removeEventListener("appinstalled", onInstalled);
      display.removeEventListener("change", refresh);
      fullscreen.removeEventListener("change", refresh);
      minimal.removeEventListener("change", refresh);
      overlay.removeEventListener("change", refresh);
      win.document?.removeEventListener("fullscreenchange", refresh);
      win.removeEventListener("pageshow", refresh);
      offer = null;
      prompting = null;
      listeners.clear();
    },
  };
}

export function installationPlatform(
  nav: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints">,
) {
  if (
    /iPhone|iPad|iPod/i.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)
  ) {
    return "ios";
  }

  return /Android/i.test(nav.userAgent) ? "android" : "other";
}

// Browser identity only tailors help text; native install availability is event-based.
export function appleInstallBrowser(nav: Pick<Navigator, "userAgent">) {
  if (
    /GSA\/|FBAN|FBAV|Instagram|\bLine\/|MicroMessenger|Snapchat|LinkedInApp|TikTok|BytedanceWebview/i.test(
      nav.userAgent,
    )
  ) {
    return "other";
  }
  if (/CriOS\//i.test(nav.userAgent)) {
    return "chrome";
  }
  if (
    /Safari\//i.test(nav.userAgent) &&
    /Version\//i.test(nav.userAgent) &&
    !/FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(nav.userAgent)
  ) {
    return "safari";
  }

  return "other";
}

export function appleInstallDevice(
  nav: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints">,
) {
  return /iPad/i.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)
    ? "ipad"
    : "iphone";
}

export function manualInstallBrowser(nav: Pick<Navigator, "userAgent">) {
  // Embedded and separately branded Chromium browsers must not inherit Chrome's menus.
  if (
    /;\s*wv\)|\bVersion\/.*Chrome\/|FBAN|FBAV|Instagram|\bLine\/|MicroMessenger|Snapchat|LinkedInApp|TikTok|BytedanceWebview|Electron\//i.test(
      nav.userAgent,
    )
  ) {
    return "other";
  }
  if (/Edg\//i.test(nav.userAgent)) {
    return "edge";
  }
  if (
    /Chrome\//i.test(nav.userAgent) &&
    !/EdgA|OPR|SamsungBrowser|Vivaldi|DuckDuckGo|YaBrowser|UCBrowser|HuaweiBrowser|Whale\/|Silk\/|Chromium\/|Puffin\//i.test(
      nav.userAgent,
    )
  ) {
    return "chrome";
  }
  if (/Macintosh/i.test(nav.userAgent) && appleInstallBrowser(nav) === "safari") {
    return "safari-mac";
  }

  return "other";
}
