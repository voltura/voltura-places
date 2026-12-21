import type { AttachmentIssues } from "../foundation/sync-attachments";
import type { Preferences } from "../foundation/preferences";
import { skins, type Skin } from "../foundation/appearance";
import { activityEnabled, setActivityEnabled } from "../foundation/activity";
import { MapAppIcon } from "./MapAppIcon";
import { CategoryIcon } from "./CategoryAppearance";
import { mapProviders } from "../foundation/map-providers";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Download,
  Upload,
  Plus,
  Pencil,
  Trash2,
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  Tag,
  Archive,
  User,
  Users,
  RefreshCw,
} from "lucide-react";
import { Sheet } from "../ui/Sheet";
import { keepOfflineData, offlineDataProtected } from "../foundation/storage";
import { AccountPanel } from "./Account";
import { InstallPlaces } from "./InstallPlaces";
import type { AccountState } from "../foundation/account-contract";
import type { Language, Message } from "../foundation/i18n";
import type { LocalRecord } from "../../shared/model";
import type { DistanceUnits } from "../foundation/distance";
import type { ReactNode } from "react";
import type { SyncStatus } from "../foundation/sync";

const sectionIcons = {
  preferences: SlidersHorizontal,
  categories: Tag,
  backup: Archive,
  account: User,
  familySharing: Users,
};
type Section = keyof typeof sectionIcons;

import { LibraryStorage } from "./LibraryStorage";

export function Settings({
  workspace,
  canWrite,
  t,
  preferences,
  onPreferences,
  onClose,
  onCheckUpdates,
  onExport,
  onImport,
  categories,
  categoryLabel,
  onCategory,
  onDeleteCategory,
  account,
  onAccount,
  onSignOut,
  onSync,
  syncStatus,
  issues,
  onDeleteAccount,
  onRemoveDevice,
  initial = "preferences",
  familyPanel,
}: {
  workspace: string;
  canWrite: boolean;
  t: (k: Message) => string;
  preferences: Preferences;
  onPreferences: (p: Preferences) => void;
  onClose: () => void;
  onCheckUpdates: () => void;
  onExport: () => void;
  onImport: () => void;
  categories: LocalRecord[];
  categoryLabel: (r: LocalRecord) => string;
  onCategory: (r?: LocalRecord) => void;
  onDeleteCategory: (r: LocalRecord) => void;
  account: AccountState;
  onAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSync: () => Promise<SyncStatus | undefined>;
  syncStatus: Message;
  issues?: AttachmentIssues;
  onDeleteAccount: () => Promise<void>;
  onRemoveDevice: () => Promise<void>;
  initial?: string;
  familyPanel: (onSignIn: (focusDisplayName?: boolean) => void) => ReactNode;
}) {
  const [tab, setTab] = useState(initial);
  const [focusDisplayName, setFocusDisplayName] = useState(false);
  const [reportActivity, setReportActivity] = useState(activityEnabled);
  useEffect(() => {
    const refresh = () => setReportActivity(activityEnabled());

    window.addEventListener("storage", refresh);

    return () => window.removeEventListener("storage", refresh);
  }, []);
  useEffect(() => setTab(initial), [initial]);
  const [storageStatus, setStorageStatus] = useState<boolean | null>(null);
  const [requestingStorage, setRequestingStorage] = useState(false);
  useEffect(() => {
    let active = true;
    void offlineDataProtected().then((protectedStorage) => {
      if (active && protectedStorage) {
        setStorageStatus(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);
  const navigation = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLElement>(null);
  useEffect(() => {
    if (tab !== "account" || !focusDisplayName) {
      return;
    }
    const input = navigation.current?.parentElement?.querySelector<HTMLInputElement>(
      'input[name="displayName"]',
    );
    input?.focus();
    input?.scrollIntoView({ block: "nearest" });
    setFocusDisplayName(false);
  }, [tab, focusDisplayName]);
  const [compactNavigation, setCompactNavigation] = useState(true);
  const sections = ["preferences", "categories", "backup", "account", "familySharing"] as const;
  const activeSection = sections.includes(tab as Section) ? (tab as Section) : "preferences";
  const SectionIcon = sectionIcons[activeSection];
  useLayoutEffect(() => {
    const container = navigation.current!;
    const strip = tabs.current!;

    const measure = () => setCompactNavigation(strip.scrollWidth > container.clientWidth);

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(strip);
    measure();

    return () => observer.disconnect();
  }, []);

  return (
    <Sheet
      title={t("settings")}
      onClose={onClose}
      closeLabel={t("close")}
      wide
      topAligned
      className="settings-sheet"
    >
      <div ref={navigation} className="settings-navigation" data-compact={compactNavigation}>
        <div
          className="settings-section-selector"
          role="heading"
          aria-level={3}
          aria-label={t(activeSection)}
          hidden={!compactNavigation}
        >
          <div className="settings-section-label" aria-hidden="true">
            <SectionIcon size={22} />
            <span>{t(activeSection)}</span>
            <ChevronDown size={22} />
          </div>
          <select
            name="settingsSection"
            aria-label={t("settings")}
            value={tab}
            onChange={(e) => setTab(e.target.value)}
            hidden={!compactNavigation}
          >
            {sections.map((k) => {
              const Icon = sectionIcons[k];

              return (
                <option key={k} value={k}>
                  <Icon size={22} aria-hidden="true" />
                  <span>{t(k)}</span>
                </option>
              );
            })}
          </select>
        </div>
        <nav
          ref={tabs}
          className="settings-tabs"
          aria-label={t("settings")}
          inert={compactNavigation}
          aria-hidden={compactNavigation}
        >
          {sections.map((k) => (
            <button key={k} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>
              {t(k)}
            </button>
          ))}
        </nav>
      </div>
      {tab === "familySharing" &&
        familyPanel((focusName = false) => {
          setFocusDisplayName(focusName);
          setTab("account");
        })}
      {tab === "preferences" && (
        <div className="stack preferences-panel">
          <h3>{t("preferences")}</h3>
          <div className="preferences-options">
            <label className="preference-row">
              <span>{t("colorMode")}</span>
              <span className="preference-value" aria-hidden="true">
                {t(preferences.theme)}
              </span>
              <ChevronRight size={20} aria-hidden="true" />
              <select
                value={preferences.theme}
                onChange={(e) =>
                  onPreferences({ ...preferences, theme: e.target.value as Preferences["theme"] })
                }
              >
                {(["light", "dark", "system"] as const).map((k) => (
                  <option key={k} value={k}>
                    {t(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="preference-row">
              <span>{t("theme")}</span>
              <span className="preference-value" aria-hidden="true">
                {t(preferences.skin)}
              </span>
              <ChevronRight size={20} aria-hidden="true" />
              <select
                value={preferences.skin}
                onChange={(e) => onPreferences({ ...preferences, skin: e.target.value as Skin })}
              >
                {skins.map((skin) => (
                  <option key={skin} value={skin}>
                    {t(skin)}
                  </option>
                ))}
              </select>
            </label>
            <label className="preference-row">
              <span>{t("language")}</span>
              <span className="preference-value language-value" aria-hidden="true">
                <img
                  className="language-flag"
                  src={`/flags/${preferences.language === "sv" ? "se" : "gb"}.svg`}
                  width="24"
                  height="18"
                  alt=""
                />
                <span>{preferences.language === "sv" ? "Svenska" : "English"}</span>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
              <select
                className="language-select"
                value={preferences.language}
                onChange={(e) =>
                  onPreferences({ ...preferences, language: e.target.value as Language })
                }
              >
                <option value="en" lang="en">
                  <img
                    className="language-flag"
                    src="/flags/gb.svg"
                    width="24"
                    height="18"
                    alt=""
                  />
                  English
                </option>
                <option value="sv" lang="sv">
                  <img
                    className="language-flag"
                    src="/flags/se.svg"
                    width="24"
                    height="18"
                    alt=""
                  />
                  Svenska
                </option>
              </select>
            </label>
            <label className="preference-row">
              <span>{t("mapBackground")}</span>
              <span className="preference-value language-value" aria-hidden="true">
                {preferences.mapBackground === "naturkartan" && (
                  <img
                    className="language-flag"
                    src="/flags/se.svg"
                    width="24"
                    height="18"
                    alt=""
                  />
                )}
                <span>
                  {t(preferences.mapBackground === "naturkartan" ? "naturkartan" : "openStreetMap")}
                </span>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
              <select
                aria-label={t("mapBackground")}
                className="language-select"
                name="map-background"
                value={preferences.mapBackground}
                onChange={(e) =>
                  onPreferences({
                    ...preferences,
                    mapBackground: e.target.value as Preferences["mapBackground"],
                  })
                }
              >
                <option value="osm">{t("openStreetMap")}</option>
                <option value="naturkartan">
                  <img
                    className="language-flag"
                    src="/flags/se.svg"
                    width="24"
                    height="18"
                    alt=""
                  />
                  {t("naturkartan")}
                </option>
              </select>
            </label>
            <label className="preference-row">
              <span>{t("mapsPreference")}</span>
              <span className="preference-value map-provider-value" aria-hidden="true">
                {preferences.provider && mapProviders().includes(preferences.provider) ? (
                  <>
                    <MapAppIcon provider={preferences.provider} size={24} />
                    <span>{t(preferences.provider)}</span>
                  </>
                ) : (
                  t("chooseMaps")
                )}
              </span>
              <ChevronRight size={20} aria-hidden="true" />
              <select
                name="map-provider"
                className="language-select"
                value={
                  preferences.provider && mapProviders().includes(preferences.provider)
                    ? preferences.provider
                    : ""
                }
                onChange={(e) =>
                  onPreferences({
                    ...preferences,
                    provider: e.target.value as Preferences["provider"],
                  })
                }
              >
                <option value="">{t("chooseMaps")}</option>
                {mapProviders().map((k) => (
                  <option key={k} value={k}>
                    <MapAppIcon provider={k} size={24} />
                    {t(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="preference-row">
              <span>{t("distanceUnits")}</span>
              <span className="preference-value" aria-hidden="true">
                {t(preferences.units === "imperial" ? "feet" : "metres")}
              </span>
              <ChevronRight size={20} aria-hidden="true" />
              <select
                value={preferences.units}
                onChange={(e) =>
                  onPreferences({ ...preferences, units: e.target.value as DistanceUnits })
                }
              >
                <option value="metric">{t("metres")}</option>
                <option value="imperial">{t("feet")}</option>
              </select>
            </label>
          </div>
          <label className="gps-setting">
            <span>{t("reviewGpsSetting")}</span>
            <input
              type="checkbox"
              role="switch"
              aria-label={t("reviewGpsSetting")}
              aria-describedby="gps-review-help"
              checked={preferences.reviewGps}
              onChange={(e) => onPreferences({ ...preferences, reviewGps: e.target.checked })}
            />
            <small id="gps-review-help">{t("reviewGpsHint")}</small>
          </label>
          <label className="gps-setting">
            <span>{t("autoHideControls")}</span>
            <input
              type="checkbox"
              role="switch"
              aria-label={t("autoHideControls")}
              aria-describedby="auto-hide-help"
              checked={preferences.autoHideControls}
              onChange={(e) =>
                onPreferences({ ...preferences, autoHideControls: e.target.checked })
              }
            />
            <small id="auto-hide-help">{t("autoHideControlsHint")}</small>
          </label>
          <div className="preferences-disclosures">
            <a
              className="sample-row link-highlight"
              href={"/?sample=1&lang=" + preferences.language}
            >
              <span>{t("exploreExamples")}</span>
              <ChevronRight size={20} aria-hidden="true" />
            </a>
            <InstallPlaces t={t} />
            <details>
              <summary>
                <span>{t("privacy")}</span>
                <ChevronRight aria-hidden="true" size={20} />
              </summary>
              <div className="privacy-topics">
                <div>
                  <h4>{t("privacyLocation")}</h4>
                  <p className="muted">{t("privacyLocationText")}</p>
                </div>
                <div>
                  <h4>{t("privacyPlaces")}</h4>
                  <p className="muted">{t("privacyPlacesText")}</p>
                </div>
                <div>
                  <h4>{t("privacyMaps")}</h4>
                  <p className="muted">{t("privacyMapsText")}</p>
                </div>
              </div>
              <label className="preference-row">
                <span>{t("recordingInterval")}</span>
                <span className="preference-value" aria-hidden="true">
                  {preferences.recordingInterval} s
                </span>
                <ChevronRight size={20} aria-hidden="true" />
                <select
                  value={preferences.recordingInterval}
                  onChange={(e) =>
                    onPreferences({
                      ...preferences,
                      recordingInterval: Number(e.target.value) as 5 | 10 | 30,
                    })
                  }
                >
                  {[5, 10, 30].map((seconds) => (
                    <option key={seconds} value={seconds}>
                      {seconds} s
                    </option>
                  ))}
                </select>
              </label>
              <label className="gps-setting">
                <span>{t("activityReporting")}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={reportActivity}
                  aria-label={t("activityReporting")}
                  aria-describedby="activity-help"
                  onChange={(event) => {
                    setActivityEnabled(event.target.checked);
                    setReportActivity(event.target.checked);
                  }}
                />
                <small id="activity-help">{t("activityReportingHint")}</small>
              </label>
            </details>
          </div>
          <button className="button outline" onClick={onCheckUpdates}>
            <RefreshCw size={20} aria-hidden="true" />
            {t("checkUpdates")}
          </button>
          <footer className="preferences-footer">
            <div className="preferences-links">
              <a
                className="text-link link-highlight"
                href={
                  preferences.language === "sv"
                    ? "https://voltura.se/places/sv/"
                    : "https://voltura.se/places/"
                }
                target="_blank"
                rel="noreferrer"
              >
                {t("promo")}
                <ArrowUpRight size={17} />
              </a>
              <a
                className="text-link link-highlight"
                href="https://github.com/voltura/voltura-places"
                target="_blank"
                rel="noreferrer"
              >
                {t("github")}
                <ArrowUpRight size={17} />
              </a>
            </div>
          </footer>
        </div>
      )}
      {tab === "categories" && (
        <div className="stack">
          <h3>{t("categories")}</h3>
          <button className="button outline" disabled={!canWrite} onClick={() => onCategory()}>
            <Plus size={19} />
            {t("newCategory")}
          </button>
          <div className="category-list">
            {categories.map((c) => (
              <div key={c.id}>
                <CategoryIcon record={c} />
                <span>{categoryLabel(c)}</span>
                <button
                  className="icon-button"
                  aria-label={`${t("editCategory")} ${categoryLabel(c)}`}
                  disabled={!canWrite}
                  onClick={() => onCategory(c)}
                >
                  <Pencil size={18} />
                </button>
                {c.id !== "other" ? (
                  <button
                    className="icon-button danger"
                    aria-label={`${t("delete")} ${categoryLabel(c)}`}
                    disabled={!canWrite}
                    onClick={() => onDeleteCategory(c)}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                ) : (
                  <span aria-hidden="true" className="category-delete-slot" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === "backup" && (
        <div className="stack backup-panel">
          <h3>{t("backup")}</h3>
          <p className="muted">{t("recoveryText")}</p>
          <div className="backup-files stack">
            <div className="backup-actions">
              <button className="button outline" onClick={onExport}>
                <Download size={19} />
                {t("export")}
              </button>
              <button className="button outline" disabled={!canWrite} onClick={onImport}>
                <Upload size={19} />
                {t("import")}
              </button>
            </div>
            <small className="muted">{t("backupEncryption")}</small>
            <LibraryStorage
              key={workspace}
              workspace={workspace}
              t={t}
              language={preferences.language}
            />
          </div>
          <div className="offline-storage stack">
            <h4>{t("deviceStorage")}</h4>
            {storageStatus !== true && (
              <button
                className="button outline"
                disabled={requestingStorage}
                aria-describedby="offline-storage-help"
                onClick={async () => {
                  setRequestingStorage(true);
                  setStorageStatus(await keepOfflineData());
                  setRequestingStorage(false);
                }}
              >
                {t(requestingStorage ? "working" : "persist")}
              </button>
            )}
            <p id="offline-storage-help" className="muted">
              {t("persistHelp")}
            </p>
            <p role="status" className="muted">
              {storageStatus !== null && t(storageStatus ? "persistGranted" : "persistNotGranted")}
            </p>
          </div>
        </div>
      )}
      {tab === "account" && (
        <AccountPanel
          key={account.account?.id ?? "guest"}
          state={account}
          t={t}
          onRefresh={onAccount}
          onSignOut={onSignOut}
          onSync={onSync}
          syncStatus={syncStatus}
          issues={issues}
          onDelete={onDeleteAccount}
          onRemoveDevice={onRemoveDevice}
        />
      )}
    </Sheet>
  );
}
