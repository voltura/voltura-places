export function renderUsage(language) {
  const sv = language === "sv";

  const t = (en, se) => (sv ? se : en);

  const cards = [
    ["activeNow", t("Active now", "Aktiva nu")],
    ["activeToday", t("Active today", "Aktiva idag")],
    ["active30Days", t("Active · 30 days", "Aktiva · 30 dagar")],
    ["registeredAccounts", t("Registered accounts", "Registrerade konton")],
    ["cloudPlaces", t("Cloud places", "Platser i molnet")],
    ["averagePersonalPlaces", t("Avg. places / account", "Snittplatser / konto")],
  ];

  return `<p class="usage-no-script">${t("Enable JavaScript to load current usage statistics.", "Aktivera JavaScript för att läsa in aktuell användningsstatistik.")}</p><section class="usage-section" data-usage data-state="loading" aria-busy="true" aria-label="${t("Usage", "Användning")}">
<dl class="stats-summary usage-summary">${cards.map(([key, label]) => `<div class="stat-card"><dt>${label}</dt><dd data-metric="${key}"><span class="stat-skeleton" role="img" aria-label="${t("Loading", "Laddar")}"></span></dd></div>`).join("")}</dl>
<details class="usage-method"><summary aria-label="${t("How we count", "Så räknar vi")}"><span class="usage-status" data-usage-status role="status">${t("Loading…", "Laddar…")}</span><span class="disclosure-label">${t("How we count", "Så räknar vi")}</span></summary><div class="usage-method-panel">
<p>${t("Activity counts browsers, not people. Now: last two minutes. Today: Swedish time. One person may use several devices. Offline use and opted-out browsers are excluded.", "Aktivitet räknar webbläsare, inte personer. Nu: senaste två minuterna. Idag: svensk tid. En person kan använda flera enheter. Offlineanvändning och avstängd rapportering ingår inte.")}</p>
<p>${t("Cloud places exclude routes, deleted places and places saved only on a device. Shared places count once. The average covers personal places across all accounts, including empty ones.", "Rutter, borttagna platser och platser som bara finns på enheten ingår inte i antalet molnplatser. Delade platser räknas en gång. Snittet gäller personliga platser för alla konton, även tomma.")}</p>
<p>${t("A random browser ID is hashed on the server. The 30-day count covers the last 720 hours. Activity records expire after 31 days. Older entries are cleared during use. Disable reporting in Settings → Privacy.", "Ett slumpat webbläsar-ID hashas på servern. Antalet för 30 dagar gäller de senaste 720 timmarna. Aktivitetsposter sparas i 31 dagar. Äldre poster rensas vid användning. Stäng av rapportering i Inställningar → Integritet.")}</p>
<p data-activity-start></p></div></details>
</section><h2 class="code-title">${t("Code statistics", "Kodstatistik")}</h2>`;
}
