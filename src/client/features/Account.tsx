import type { AttachmentIssues } from "../foundation/sync-attachments";
import { useEffect, useId, useRef, useState } from "react";
import { z } from "zod";
import {
  Cloud,
  ArrowRight,
  Mail,
  Trash2,
  MonitorX,
  RotateCw,
  Check,
  X,
  RefreshCw,
  LogOut,
} from "lucide-react";
import { api, ApiError } from "../foundation/http";
import { finishPendingLogout } from "../foundation/account";
import { displayNameSchema } from "../../shared/display-name";
import { type Account, type AccountState } from "../foundation/account-contract";
import type { Message } from "../foundation/i18n";
import { Toast } from "../ui/Toast";
import { SyncStatusIcon, syncStatusWarning, syncStatusDetail } from "./SyncStatus";
import type { SyncStatus } from "../foundation/sync";

function ProfileName({
  account,
  defaultName,
  t,
  busy,
  setBusy,
  onRefresh,
  onSaved,
}: {
  account: Account;
  defaultName: string;
  t: (k: Message) => string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onRefresh: () => Promise<void>;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Message | null>(null);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [acknowledged, setAcknowledged] = useState<string | null>();
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const hint = useId();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const error = useId();
  const saved = acknowledged !== undefined ? acknowledged : (account.displayName ?? null);
  const value = draft ?? saved ?? "";
  const parsed = displayNameSchema.safeParse(value);
  const changed = parsed.success && parsed.data !== saved;

  async function submit() {
    if (busy || pending.current || !parsed.success || (!needsRefresh && !changed)) {
      return;
    }
    pending.current = true;
    setSaving(true);
    setBusy(true);
    let persisted = needsRefresh && !changed;
    try {
      if (!persisted) {
        const result = await api<{ account?: { id?: unknown; displayName?: unknown } }>(
          "/api/account/display-name",
          { displayName: parsed.data },
          account.id,
        );
        if (result?.account?.id !== account.id || result.account.displayName !== parsed.data) {
          throw new Error("invalidResponse");
        }
        persisted = true;
        setAcknowledged(parsed.data);
        setNeedsRefresh(true);
        setDraft(parsed.data ?? "");
      }
      await onRefresh();
      setAcknowledged(undefined);
      setNeedsRefresh(false);
      setDraft(null);
      setFeedback(null);
      onSaved();
    } catch (error) {
      setFeedback(
        persisted
          ? "profileRefreshFailed"
          : error instanceof ApiError && (error.status === 401 || error.status === 409)
            ? "accountChanged"
            : "profileSaveFailed",
      );
    } finally {
      pending.current = false;
      setSaving(false);
      setBusy(false);
    }
  }

  return (
    <form
      className="stack profile-name"
      aria-label={t("profileName")}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="profile-name-field">
        <label htmlFor={inputId}>{t("profileName")}</label>
        <div className="profile-name-input">
          <input
            id={inputId}
            ref={input}
            name="displayName"
            autoComplete="off"
            placeholder={defaultName}
            value={value}
            disabled={busy}
            aria-invalid={!parsed.success}
            aria-describedby={parsed.success ? hint : hint + " " + error}
            onChange={(event) => {
              setDraft(Array.from(event.target.value.normalize("NFC")).slice(0, 60).join(""));
            }}
          />
          {value && (
            <button
              type="button"
              className="icon-button profile-name-clear"
              aria-label={t("profileClear")}
              disabled={busy}
              onClick={() => {
                setDraft("");
                input.current?.focus();
              }}
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <p id={hint} className="muted small">
        {t("profileNameHint")}
      </p>
      {!parsed.success && (
        <p id={error} className="error" role="alert">
          {t("profileInvalid")}
        </p>
      )}
      <div className="profile-name-actions">
        <button
          type="submit"
          className="button primary"
          disabled={busy || (!changed && !needsRefresh) || !parsed.success}
        >
          {needsRefresh && !changed ? (
            <RotateCw size={20} aria-hidden="true" />
          ) : (
            <Check size={20} aria-hidden="true" />
          )}
          {t(saving ? "profileSaving" : needsRefresh && !changed ? "retry" : "profileSave")}
        </button>
      </div>
      {feedback && (
        <p role="alert" className="error">
          {t(feedback)}
        </p>
      )}
    </form>
  );
}

const validEmail = z
  .email()
  .max(254)
  .refine((value) => !value.toLowerCase().endsWith("@identity.voltura.invalid"));

export function AccountPanel({
  state,
  t,
  onRefresh,
  onSignOut,
  onSync,
  syncStatus,
  issues,
  onDelete,
  onRemoveDevice,
}: {
  state: AccountState;
  t: (k: Message) => string;
  onRefresh: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSync: () => Promise<SyncStatus | undefined>;
  syncStatus: Message;
  issues?: AttachmentIssues;
  onDelete: () => Promise<void>;
  onRemoveDevice: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const emailField = useRef<HTMLInputElement>(null);
  const codeField = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [invalid, setInvalid] = useState<"email" | "code" | null>(null);
  const [phase, setPhase] = useState<"email" | "code" | "verified" | "connected">("email");
  const sent = phase !== "email";
  const [linking, setLinking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ key: Message } | null>(null);
  const focusCode = useRef(false);
  useEffect(() => {
    if (!busy && phase === "code" && focusCode.current) {
      focusCode.current = false;
      codeField.current?.focus();
      codeField.current?.select();
    }
  }, [phase, busy]);
  const [manualSyncBusy, setManualSyncBusy] = useState(false);
  const [manualSyncFailed, setManualSyncFailed] = useState(false);
  const syncDetail =
    issues &&
    ["syncRouteUnavailable", "syncPhotoUnavailable", "syncLimitReached"].includes(syncStatus)
      ? "syncFileDetail"
      : syncStatusDetail(syncStatus);
  const accountName = state.account?.methods.find((method) => method.label)?.label ?? t("signedIn");
  useEffect(() => {
    if (!success) {
      return;
    }
    const timer = setTimeout(() => setSuccess(null), 3000);

    return () => clearTimeout(timer);
  }, [success]);

  const synchronizeNow = async () => {
    setManualSyncBusy(true);
    setManualSyncFailed(false);
    setSuccess(null);
    try {
      const result = await onSync();
      if (result === "synced") {
        setSuccess({ key: "syncComplete" });
      } else if (result === "syncGroupLocalOnly") {
        setSuccess({ key: "syncPrivateComplete" });
      } else if (result) {
        setManualSyncFailed(true);
      }
    } finally {
      setManualSyncBusy(false);
    }
  };

  const execute = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(
        t(
          error instanceof Error && error.message === "familyTransferFirst"
            ? "familyTransferFirst"
            : "serviceUnavailable",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const startLink = async (provider: string) => {
    await finishPendingLogout();
    if (state.account) {
      await api("/api/account/link", { provider }, state.account.id);
    }
  };

  const google = () =>
    execute(async () => {
      await startLink("google");
      const result = await api<{ url: string }>("/api/auth/sign-in/social", {
        provider: "google",
        linking: !!state.account,
      });
      const url = new URL(result.url);
      if (url.protocol !== "https:" || url.hostname !== "accounts.google.com") {
        throw new Error("Invalid provider");
      }
      location.assign(url.href);
    });

  const native = () =>
    execute(async () => {
      await startLink("chatgpt");
      const returnTo = `/?account=chatgpt${state.account ? "-link" : ""}`;
      // Sites owns the top-level sign-in flow and expects this exact query key.
      const link = document.createElement("a");
      link.href = `/signin-with-chatgpt?return_to=${encodeURIComponent(returnTo)}`;
      link.target = "_top";
      link.click();
    });

  const send = () =>
    execute(async () => {
      await startLink("email");
      setLinking(!!state.account);
      try {
        await api("/api/auth/email-otp/send-verification-otp", {
          email: email.trim(),
          type: "sign-in",
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 429) {
          setError(t("codeTooSoon"));

          return;
        }
        throw error;
      }
      focusCode.current = true;
      setPhase("code");
    });

  const verify = () =>
    execute(async () => {
      if (phase === "code") {
        try {
          await api("/api/auth/sign-in/email-otp", { email: email.trim(), otp });
        } catch (error) {
          if (error instanceof ApiError && [400, 401, 403].includes(error.status)) {
            focusCode.current = true;
            setError(t("invalidSignInCode"));

            return;
          }
          throw error;
        }
        setPhase("verified");
      }
      if (phase !== "connected") {
        try {
          await api("/api/account/connect", { provider: "email", linking });
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            setPhase("email");
            setOtp("");
            setError(t("invalidSignInCode"));

            return;
          }
          throw error;
        }
        setPhase("connected");
      }
      await onRefresh();
      setPhase("email");
      setOtp("");
    });

  const signInControls = (
    <div className="stack">
      {state.providers.google &&
        (!state.account || !state.account.methods.some((m) => m.provider === "google")) && (
          <button
            className="button outline"
            disabled={busy}
            data-tooltip={t(state.account ? "linkMethodHint" : "googleSignInHint")}
            onClick={() => void google()}
          >
            <span className="google-g">G</span>
            {t(state.account ? "linkGoogle" : "continueGoogle")}
            <ArrowRight size={18} />
          </button>
        )}
      {import.meta.env.DEV &&
        !state.providers.google &&
        !state.account?.methods.some((m) => m.provider === "google") && (
          <p className="muted small">{t("googlePreviewUnavailable")}</p>
        )}
      {import.meta.env.DEV && !state.account?.methods.some((m) => m.provider === "chatgpt") && (
        <p className="muted small">{t("chatGPTPublishedOnly")}</p>
      )}
      {!import.meta.env.DEV &&
        state.providers.chatgpt &&
        (!state.account || !state.account.methods.some((m) => m.provider === "chatgpt")) && (
          <button
            className="button outline"
            disabled={busy}
            data-tooltip={t(state.account ? "linkMethodHint" : "chatGPTSignInHint")}
            onClick={() => void native()}
          >
            {t(state.account ? "linkChatGPT" : "continueChatGPT")}
            <ArrowRight size={18} />
          </button>
        )}
      {import.meta.env.DEV &&
        !state.providers.email &&
        !state.account?.methods.some((m) => m.provider === "email") && (
          <p className="muted small">{t("emailPreviewUnavailable")}</p>
        )}
      {state.providers.email &&
        (!state.account || !state.account.methods.some((m) => m.provider === "email")) && (
          <form
            className="stack"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) {
                return;
              }
              if (!sent && !validEmail.safeParse(email.trim()).success) {
                setInvalid("email");
                emailField.current?.focus();

                return;
              }
              if (phase === "code" && !/^[0-9]{6}$/.test(otp)) {
                setInvalid("code");
                codeField.current?.focus();

                return;
              }
              setInvalid(null);
              void (sent ? verify() : send());
            }}
          >
            <label>
              {t("email")}
              <input
                ref={emailField}
                type="email"
                autoComplete="email"
                aria-invalid={invalid === "email" || undefined}
                aria-describedby={invalid === "email" ? hintId : undefined}
                aria-description={!invalid && !sent ? t("emailFieldHint") : undefined}
                data-tooltip={invalid === "email" || sent ? "" : t("emailFieldHint")}
                maxLength={254}
                required
                value={email}
                disabled={sent || busy}
                onChange={(e) => {
                  setInvalid(null);
                  setEmail(e.target.value);
                }}
              />
            </label>
            {invalid === "email" && (
              <p className="account-validation" id={hintId} role="alert">
                {t("emailFieldError")}
              </p>
            )}
            {sent && (
              <>
                {phase === "code" && <p className="notice">{t("codeSent")}</p>}
                <label>
                  {t("code")}
                  <input
                    ref={codeField}
                    disabled={busy || phase !== "code"}
                    aria-invalid={invalid === "code" || undefined}
                    aria-describedby={invalid === "code" ? hintId : undefined}
                    aria-description={!invalid && phase === "code" ? t("codeFieldHint") : undefined}
                    data-tooltip={invalid === "code" || phase !== "code" ? "" : t("codeFieldHint")}
                    value={otp}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    onPaste={(event) => {
                      const digits = event.clipboardData.getData("text").replace(/\D/g, "");
                      if (digits.length === 6) {
                        event.preventDefault();
                        setOtp(digits);
                        setInvalid(null);
                        setError("");
                      }
                    }}
                    onChange={(e) => {
                      setInvalid(null);
                      setError("");
                      setOtp(e.target.value.replace(/\D/g, ""));
                    }}
                    required
                  />
                </label>
                {invalid === "code" && (
                  <p className="account-validation" id={hintId} role="alert">
                    {t("codeFieldError")}
                  </p>
                )}
              </>
            )}
            <button
              className="button primary"
              disabled={busy}
              type="submit"
              data-tooltip={phase === "code" ? t("codeFieldHint") : sent ? "" : t("emailFieldHint")}
            >
              <Mail size={18} />
              {t(
                sent
                  ? linking
                    ? "linkEmail"
                    : "verify"
                  : state.account
                    ? "linkEmail"
                    : "sendCode",
              )}
            </button>
            {sent && (
              <button
                className="button outline subdued"
                type="button"
                disabled={busy}
                onClick={() => {
                  setPhase("email");
                  setInvalid(null);
                  setOtp("");
                  setError("");
                }}
              >
                {t("cancel")}
              </button>
            )}
          </form>
        )}
    </div>
  );

  return (
    <section className="stack account-panel">
      <h3>{t("account")}</h3>
      {!state.account && (
        <>
          <p className="notice account-status">
            <span className="account-cloud" aria-hidden="true">
              <Cloud />
              <svg className="account-cloud-slash" viewBox="0 0 24 24">
                <path d="M5 19 19 5" />
              </svg>
            </span>
            {t("notSignedIn")}
          </p>
          <p className="muted">{t("accountIntro")}</p>
        </>
      )}
      {!state.enabled && (
        <div className="stack">
          <p className="notice">{t("accountUnavailable")}</p>
          <button
            className="button outline"
            disabled={busy}
            onClick={() => void execute(onRefresh)}
          >
            <RotateCw size={20} aria-hidden="true" />
            {t("retry")}
          </button>
        </div>
      )}
      {state.account && (
        <>
          <div className="account-summary">
            <Cloud className="account-cloud" aria-hidden="true" />
            <div>
              <strong>{state.account.displayName || accountName}</strong>
              {(state.account.displayName || accountName !== t("signedIn")) && (
                <span>{t("signedIn")}</span>
              )}
            </div>
          </div>
          <ProfileName
            key={state.account.id}
            account={state.account}
            defaultName={accountName}
            t={t}
            busy={busy}
            setBusy={setBusy}
            onRefresh={onRefresh}
            onSaved={() => setSuccess({ key: "profileSaved" })}
          />
          <div className="account-sync-summary">
            <p className="muted">{t("accountSyncIntro")}</p>
            <p
              id="settings-sync-status"
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className={`account-sync-pill ${syncStatusWarning(syncStatus) ? "warning" : ""}`}
            >
              <SyncStatusIcon status={syncStatus} />
              <span>{t(syncStatus)}</span>
            </p>
          </div>
          {syncDetail && (
            <p
              key={`${syncStatus}:${manualSyncFailed}`}
              id="settings-sync-detail"
              className="muted small"
              role={manualSyncFailed ? "alert" : undefined}
            >
              {issues && (
                <>
                  {t("syncFileCounts")
                    .replace("{routes}", String(issues.routes))
                    .replace("{photos}", String(issues.photos))}
                  <br />
                  {issues.routeQuota && <>{t("syncRouteQuota")} </>}
                  {issues.photoQuota && <>{t("syncPhotoQuota")} </>}
                </>
              )}
              {t(syncDetail)}
            </p>
          )}
          <div className="account-actions">
            <button
              className="button outline"
              onClick={() => void synchronizeNow()}
              disabled={busy || manualSyncBusy || syncStatus === "syncing"}
              aria-describedby={
                syncDetail ? "settings-sync-status settings-sync-detail" : "settings-sync-status"
              }
            >
              <RefreshCw size={20} aria-hidden="true" />
              {t(manualSyncBusy || syncStatus === "syncing" ? "syncing" : "syncNow")}
            </button>
            <button
              className="button outline"
              disabled={busy}
              onClick={() => void execute(onSignOut)}
            >
              <LogOut size={20} aria-hidden="true" />
              {t("signOut")}
            </button>
          </div>

          <p className="muted small">{t("signOutNotice")}</p>
          <details>
            <summary>{t("linkedMethods")}</summary>
            <div className="stack">
              <p className="muted small">{t("linkedMethodsIntro")}</p>
              <ul className="methods">
                {state.account.methods.map((m) => (
                  <li key={m.provider}>
                    {m.provider === "email"
                      ? t("email")
                      : m.provider === "google"
                        ? "Google"
                        : "ChatGPT"}
                    <span>{m.label}</span>
                  </li>
                ))}
              </ul>
              {signInControls}
            </div>
          </details>
        </>
      )}
      {!state.account && signInControls}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {state.account && (
        <>
          <details>
            <summary>{t("deleteAccount")}</summary>
            <p className="muted small">{t("deleteAccountBody")}</p>
            <button
              className="button danger"
              disabled={busy}
              onClick={() => {
                if (confirm(t("deleteAccountBody"))) {
                  void execute(onDelete);
                }
              }}
            >
              <Trash2 size={20} aria-hidden="true" />
              {t("deleteAccount")}
            </button>
          </details>
          <details>
            <summary>{t("removeDevice")}</summary>
            <p className="muted small">{t("removeDeviceBody")}</p>
            <button
              className="button danger"
              disabled={busy}
              onClick={() => {
                if (confirm(t("removeDeviceBody"))) {
                  void execute(onRemoveDevice);
                }
              }}
            >
              <MonitorX size={20} aria-hidden="true" />
              {t("removeDevice")}
            </button>
          </details>
        </>
      )}
      {success && (
        <Toast
          text={t(success.key)}
          closeLabel={t("dismissMessage")}
          onClose={() => setSuccess(null)}
        />
      )}
    </section>
  );
}
