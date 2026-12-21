// Dev server only. Install in-memory stores BEFORE loading any of Places.
// Demo changes, photos, preferences and account state die with this document.
import "fake-indexeddb/auto";

if (!import.meta.env.DEV || location.hostname !== "127.0.0.1") {
  throw new Error("Local preview only");
}

function storage() {
  const entries = new Map();

  return {
    get length() {
      return entries.size;
    },
    key: (index) => [...entries.keys()][index] ?? null,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: (key) => entries.delete(key),
    clear: () => entries.clear(),
  };
}

Object.defineProperties(window, {
  localStorage: { value: storage() },
  sessionStorage: { value: storage() },
  BroadcastChannel: { value: undefined },
});
window.addEventListener("storage", (event) => event.stopImmediatePropagation(), true);
const nativeFetch = window.fetch.bind(window);
window.fetch = (resource, options) => {
  const url = new URL(resource instanceof Request ? resource.url : resource, location.href);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) {
    if (url.pathname === "/api/account" && (!options?.method || options.method === "GET")) {
      return Promise.resolve(Response.json({ enabled: false, account: null, providers: {} }));
    }
    if (url.pathname !== "/api/v1/map-search") {
      return Promise.resolve(new Response(null, { status: 403 }));
    }
  }

  return nativeFetch(resource, options);
};
const params = new URLSearchParams(location.search);
const swedish =
  params.get("locale") === "sv" || (!params.has("locale") && navigator.language.startsWith("sv"));
const language = swedish ? "sv" : "en";
if (swedish) {
  document.querySelector("#sample span").textContent =
    "Exempelbibliotek · Ändringar försvinner vid omladdning";
  document.querySelector("#sample a").textContent = "Öppna ditt bibliotek";
}
localStorage.setItem(
  "places-preferences",
  JSON.stringify({
    language,
    theme: params.get("theme") === "light" ? "light" : "dark",
    skin: params.get("skin") ?? "forest",
  }),
);
localStorage.setItem("places-account-choice", "done");
localStorage.setItem("places-activity-enabled", "false");

const { seedLibrary } = await import("./seed.mjs");
await seedLibrary(swedish);
await import("../src/client/main.tsx");
