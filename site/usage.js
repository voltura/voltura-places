const section = document.querySelector("[data-usage]");
if (section) {
  const sv = document.documentElement.lang === "sv";

  const t = (en, se) => (sv ? se : en);

  const locale = sv ? "sv-SE" : "en-GB";
  const status = section.querySelector("[data-usage-status]");
  const metrics = [...section.querySelectorAll("[data-metric]")];
  const endpoint = ["http://127.0.0.1:5175", "http://localhost:5175"].includes(location.origin)
    ? "http://127.0.0.1:5173/api/v1/statistics"
    : "https://places.voltura.se/api/v1/statistics";
  const counts = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const averages = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  let active;
  let timer;
  const history = section.querySelector("[data-activity-start]");
  const stockholm = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  let lastSuccess = -Infinity;
  let lastWallTime = -Infinity;
  let today;

  function unavailable() {
    lastSuccess = lastWallTime = -Infinity;
    section.dataset.state = "unavailable";
    for (const node of metrics) {
      node.textContent = t("Unavailable", "Saknas");
    }
    history.textContent = "";
    status.textContent = t("Usage unavailable.", "Användning ej tillgänglig.");
    section.setAttribute("aria-busy", "false");
  }

  function cancel() {
    clearTimeout(timer);
    if (active) {
      clearTimeout(active.timeout);
      active.controller.abort();
      active = undefined;
    }
    section.setAttribute("aria-busy", "false");
  }

  async function refresh() {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      if (active?.controller === controller) {
        cancel();
        unavailable();
      }
    }, 8000);
    active = { controller, timeout };
    section.setAttribute("aria-busy", "true");
    try {
      const response = await fetch(endpoint, {
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok || active?.controller !== controller) {
        void response.body?.cancel().catch(() => {});
        throw new Error("unavailable");
      }
      const data = await response.json();
      if (active?.controller !== controller) {
        return;
      }
      if (
        data.version !== 1 ||
        !Number.isSafeInteger(data.generatedAt) ||
        data.generatedAt <= 0 ||
        !Number.isFinite(new Date(data.generatedAt).getTime()) ||
        !Number.isSafeInteger(data.activityStartedAt) ||
        data.activityStartedAt <= 0 ||
        data.activityStartedAt > data.generatedAt ||
        data.active30Days < Math.max(data.activeNow, data.activeToday) ||
        (data.registeredAccounts === 0 && data.averagePersonalPlaces !== 0) ||
        data.averagePersonalPlaces * data.registeredAccounts > data.cloudPlaces + 1e-6 ||
        metrics.some(
          (node) =>
            !Number.isFinite(data[node.dataset.metric]) ||
            data[node.dataset.metric] < 0 ||
            (node.dataset.metric !== "averagePersonalPlaces" &&
              !Number.isSafeInteger(data[node.dataset.metric])),
        )
      ) {
        throw new Error("invalidStatistics");
      }
      lastSuccess = performance.now();
      lastWallTime = Date.now();
      today = stockholm.format(lastWallTime);
      section.dataset.state = "ready";
      for (const node of metrics) {
        const formatter = node.dataset.metric === "averagePersonalPlaces" ? averages : counts;
        node.textContent = formatter.format(data[node.dataset.metric]);
      }
      status.textContent = `${t("Updated", "Uppdaterad")} ${new Date(data.generatedAt).toLocaleString(locale)}`;
      history.textContent = `${t("Activity history since", "Aktivitetshistorik sedan")} ${new Date(data.activityStartedAt).toLocaleDateString(locale, { timeZone: "Europe/Stockholm" })}.`;
    } catch {
      if (active?.controller === controller) {
        unavailable();
      }
    } finally {
      clearTimeout(timeout);
      if (active?.controller === controller) {
        section.setAttribute("aria-busy", "false");
        active = undefined;
      }
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (document.visibilityState !== "visible" || !navigator.onLine) {
      cancel();
      if (!navigator.onLine) {
        unavailable();
      }

      return;
    }
    const now = Date.now();
    const elapsed = Math.max(performance.now() - lastSuccess, now - lastWallTime);
    const remaining = today === stockholm.format(now) ? Math.max(0, 60_000 - elapsed) : 0;
    if (remaining === 0 && !active) {
      void refresh();
    }
    // A cached result for yesterday cannot be used for today's count.
    let delay = remaining || 60_000;
    if (stockholm.format(now + delay) !== stockholm.format(now)) {
      delay = 60_000 - (now % 60_000);
    }
    timer = setTimeout(schedule, delay);
  }

  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("online", schedule);
  window.addEventListener("offline", schedule);
  window.addEventListener("pagehide", cancel);
  window.addEventListener("pageshow", schedule);
  schedule();
}
