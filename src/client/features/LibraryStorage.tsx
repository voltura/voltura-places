import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import { ROUTE_QUOTA } from "../../shared/routes";
import { PHOTO_COUNT, PHOTO_QUOTA } from "../../shared/photos";
import { geometryUsage, watchGeometry } from "../foundation/route-store";
import { workspacePhotos, watchPhoto } from "../foundation/photo-store";
import type { Message } from "../foundation/i18n";

export function LibraryStorage({
  workspace,
  t,
  language,
}: {
  workspace: string;
  t: (key: Message) => string;
  language: string;
}) {
  const [usage, setUsage] = useState<{ paths: number; photos: number; count: number } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let generation = 0;
    setUsage(null);
    setFailed(false);

    const refresh = () => {
      const revision = ++generation;
      void Promise.all([geometryUsage(workspace), workspacePhotos(workspace)]).then(
        ([paths, photos]) => {
          if (active && generation === revision) {
            setUsage({
              paths,
              count: photos.length,
              photos: photos.reduce((sum, p) => sum + p.blob.size, 0),
            });
            setFailed(false);
          }
        },
        () => {
          if (active && generation === revision) {
            setFailed(true);
          }
        },
      );
    };

    let queued = false;

    const changed = () => {
      if (queued) {
        return;
      }
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (active) {
          refresh();
        }
      });
    };

    const photos = watchPhoto(workspace, null, changed);
    const routes = watchGeometry(workspace, null, changed);
    refresh();
    window.addEventListener("focus", refresh);

    return () => {
      active = false;
      photos();
      routes();
      window.removeEventListener("focus", refresh);
    };
  }, [workspace]);

  const size = (n: number) =>
    n > 0 && n < 10486
      ? "<" + (0.01).toLocaleString(language)
      : (n / 1048576).toLocaleString(language, { maximumFractionDigits: 2 });

  return (
    <section className="storage-meters">
      <h4>
        <HardDrive size={19} />
        {t("onThisDevice")}
      </h4>
      {failed ? (
        <p className="error" role="alert">
          {t("spaceFailure")}
        </p>
      ) : usage ? (
        (
          [
            ["routeSpace", usage.paths, ROUTE_QUOTA],
            ["photoSpace", usage.photos, PHOTO_QUOTA],
            ["photoCount", usage.count, PHOTO_COUNT],
          ] as const
        ).map(([key, used, total]) => {
          const label =
            key === "photoCount"
              ? t("countOf")
                  .replace("{used}", used.toLocaleString(language))
                  .replace("{total}", total.toLocaleString(language))
              : t("spaceOf")
                  .replace("{used}", size(used))
                  .replace("{total}", size(total))
                  .replace("{free}", size(Math.max(0, total - used)));

          return (
            <div key={key}>
              <span>{t(key)}</span>
              <strong className={used >= total * 0.9 ? "error" : undefined}>{label}</strong>
              <meter
                min={0}
                value={used}
                max={total}
                high={total * 0.9}
                optimum={0}
                aria-label={t(key)}
                aria-valuetext={label}
              />
            </div>
          );
        })
      ) : (
        <p role="status">{t("working")}</p>
      )}
      <p className="small muted">{t("spaceRetention")}</p>
    </section>
  );
}
