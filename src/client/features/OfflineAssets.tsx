import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CloudDownload, HardDrive, MinusCircle } from "lucide-react";
import { loadGeometry } from "../foundation/route-geometry";
import { getGeometry, watchGeometry } from "../foundation/route-store";
import { getPhoto, watchPhoto } from "../foundation/photo-store";
import { loadPhoto } from "../foundation/photos";
import type { Message } from "../foundation/i18n";

type Availability = { path: boolean; photo: boolean };

export function OfflineAssets({
  workspace,
  canDownload,
  path,
  photo,
  t,
}: {
  workspace: string;
  canDownload: boolean;
  path?: string;
  photo?: string;
  t: (key: Message) => string;
}) {
  const [stored, setStored] = useState<Availability | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [busy, setBusy] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [failure, setFailure] = useState(false);
  const generation = useRef(0);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;

    const refresh = () => {
      const version = ++generation.current;
      setOnline(navigator.onLine);
      void Promise.all([
        path ? getGeometry(workspace, path) : true,
        photo ? getPhoto(workspace, photo) : true,
      ]).then(
        ([hasPath, hasPhoto]) => {
          if (active && generation.current === version) {
            setReadFailed(false);
            setStored({ path: !!hasPath, photo: !!hasPhoto });
          }
        },
        () => {
          if (active && generation.current === version) {
            setStored(null);
            setReadFailed(true);
          }
        },
      );
    };

    const pathChanged = path && watchGeometry(workspace, path, refresh);
    const photoChanged = photo && watchPhoto(workspace, photo, refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    refresh();

    return () => {
      active = false;
      if (pathChanged) {
        pathChanged();
      }
      if (photoChanged) {
        photoChanged();
      }
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, [workspace, path, photo, attempt]);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;

    return () => {
      active.current = false;
    };
  }, []);

  const request = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setFailure(false);

    const valid = () => active.current;

    const results = await Promise.allSettled([
      path && !stored?.path ? loadGeometry(workspace, path, valid) : undefined,
      photo && !stored?.photo ? loadPhoto(workspace, photo, valid) : undefined,
    ]);
    if (!valid()) {
      return;
    }
    setBusy(false);
    setAttempt((n) => n + 1);
    setFailure(results.some((r) => r.status === "rejected"));
  };

  const ready = stored?.path && stored.photo;

  return (
    <section className="offline-assets" aria-label={t("offlineCheck")}>
      <h3>
        <HardDrive size={18} />
        {t("onThisDevice")}
      </h3>
      <div className="asset-states">
        {(
          [
            ["path", path, "pathLabel"],
            ["photo", photo, "placePhoto"],
          ] as const
        ).map(([key, id, label]) => {
          if (!id) {
            return null;
          }
          const Icon = stored?.[key] ? CheckCircle2 : MinusCircle;

          return (
            <span key={key} className={stored?.[key] ? "stored" : ""}>
              <Icon size={17} />
              {t(label)} ·{" "}
              {stored
                ? t(stored[key] ? "assetStored" : "assetMissing")
                : readFailed
                  ? "—"
                  : t("working")}
            </span>
          );
        })}
      </div>
      <p className="small muted">{t("needInternet")}</p>
      {readFailed && (
        <>
          <p role="alert" className="error">
            {t("spaceFailure")}
          </p>
          <button className="button outline" onClick={() => setAttempt((n) => n + 1)}>
            {t("retry")}
          </button>
        </>
      )}
      {!ready && !readFailed && failure && (
        <p role="alert" className="error">
          {t("assetRetryError")}
        </p>
      )}
      {!ready && !readFailed && canDownload && (stored || failure) && workspace !== "guest" && (
        <button
          className="button outline"
          disabled={!online || busy}
          onClick={() => void request()}
        >
          <CloudDownload size={18} />
          {t(busy ? "working" : "fetchAssets")}
        </button>
      )}
    </section>
  );
}
