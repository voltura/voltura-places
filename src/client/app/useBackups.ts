import { useCallback, useEffect, useRef, useState } from "react";
import { workspaceIdentity } from "../../shared/families";
import { BACKUP_BYTES } from "../../shared/photos";
import { validateBackup, type Backup } from "../../shared/model";
import { exportWithPhotos } from "../foundation/photo-backup";
import { validateBackupRoutes, devicePlacePlan, readWorkspace } from "../foundation/library";
import type { Message } from "../foundation/i18n";
import type { Session } from "./useSession";
import { observeWorkspaceChanges, type WorkspaceController } from "./useWorkspace";

export function useBackups(
  session: Session,
  workspace: WorkspaceController,
  notify: (key: Message, error?: boolean) => void,
  onImport: () => void,
) {
  const { operations } = session;
  const [backup, setBackup] = useState<Backup | null>(null);
  const [reconciling, setReconciling] = useState(false);
  const [checkedAccount, setCheckedAccount] = useState<string | undefined>(undefined);
  const exportsInProgress = useRef(new Map<string, { isCurrent: () => boolean }>());
  const fileRequest = useRef(0);
  const planRequest = useRef(0);
  const deferredTransfers = useRef(new Set<string>());
  const callbacks = useRef({ notify, onImport });
  callbacks.current = { notify, onImport };
  const checkTransfer = useCallback(async () => {
    const operation = operations.capture("account");
    if (!operation.account) {
      setReconciling(false);
      setCheckedAccount(undefined);

      return;
    }
    const request = ++planRequest.current;
    const plan = await devicePlacePlan(operation.account);
    if (operation.isCurrent() && request === planRequest.current) {
      setReconciling(
        (previous) =>
          !deferredTransfers.current.has(operation.account!) && (plan.needed || previous),
      );
      setCheckedAccount(operation.account);
    }
  }, [operations]);
  useEffect(() => {
    if (!session.account.account) {
      return;
    }

    const check = () => void checkTransfer().catch(() => {});

    return observeWorkspaceChanges(["guest"], check);
  }, [session.account.account?.id, checkTransfer]);

  const accountId = session.account.account?.id;
  const privateReconciled = workspace.personalWorkspace?.reconciled;
  useEffect(() => {
    if (
      accountId &&
      checkedAccount === accountId &&
      privateReconciled === false &&
      !deferredTransfers.current.has(accountId)
    ) {
      setReconciling(true);
    }
  }, [accountId, checkedAccount, privateReconciled]);

  async function download(key = operations.workspace) {
    const operation = operations.capture("account");
    if (
      workspaceIdentity(key).account !== (operation.account ?? "guest") ||
      exportsInProgress.current.get(key)?.isCurrent()
    ) {
      return;
    }
    exportsInProgress.current.set(key, operation);
    try {
      const exporting = await readWorkspace(key);
      if (!operation.isCurrent()) {
        return;
      }
      const exported = await exportWithPhotos(exporting, operation.isCurrent);
      if (!operation.isCurrent()) {
        return;
      }
      const blob = new Blob([JSON.stringify(exported)], { type: "application/json" });
      if (blob.size > BACKUP_BYTES) {
        callbacks.current.notify("exportLimit", true);

        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `voltura-places-${exported.exportedAt.replace(/[:.]/g, "-")}.json`;
      a.hidden = true;
      try {
        document.body.appendChild(a);
        a.click();
      } finally {
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      callbacks.current.notify("exported");
    } catch (error) {
      if (operation.isCurrent()) {
        const cause = error instanceof Error ? error.message : "";
        callbacks.current.notify(
          cause === "familyAccessEnded" ||
            cause === "accountChanged" ||
            cause === "routeQuota" ||
            cause === "photoQuota"
            ? cause
            : cause === "signInAgain"
              ? "syncSignInDetail"
              : ["geometryUnavailable", "invalidGeometry"].includes(cause)
                ? "exportRouteFailed"
                : ["photoUnavailable", "invalidPhoto"].includes(cause)
                  ? "exportPhotoFailed"
                  : "exportFailed",
          true,
        );
      }
    } finally {
      if (exportsInProgress.current.get(key) === operation) {
        exportsInProgress.current.delete(key);
      }
    }
  }

  async function loadFile(file?: File) {
    if (!file) {
      return;
    }
    const operation = workspace.beginWrite();
    const request = ++fileRequest.current;

    const isCurrent = () => operation.isCurrent() && request === fileRequest.current;

    if (!isCurrent()) {
      return;
    }
    try {
      if (file.size > BACKUP_BYTES) {
        callbacks.current.notify("importLimit", true);

        return;
      }
      const bytes = await file.arrayBuffer();
      if (!isCurrent()) {
        return;
      }
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (!isCurrent()) {
        return;
      }
      const candidate = validateBackup(JSON.parse(text));
      await validateBackupRoutes(candidate, isCurrent);
      if (!isCurrent()) {
        return;
      }
      setBackup(candidate);
      callbacks.current.onImport();
    } catch (error) {
      if (isCurrent()) {
        const reason = error instanceof Error ? error.message : "";
        callbacks.current.notify(
          reason === "photoQuota" || reason === "routeQuota"
            ? reason
            : error instanceof DOMException
              ? "backupReadFailed"
              : "invalidImport",
          true,
        );
      }
    }
  }

  const reset = (reason: "account" | "workspace") => {
    fileRequest.current++;
    setBackup(null);
    if (reason === "account") {
      deferredTransfers.current.clear();
      setReconciling(false);
      setCheckedAccount(undefined);
    }
  };

  return {
    backup,
    setBackup,
    reconciling: !!accountId && (checkedAccount !== accountId || reconciling),
    setReconciling: (pending: boolean) => {
      planRequest.current++;
      setCheckedAccount(operations.account);
      setReconciling(pending);
    },
    deferredTransfers,
    download,
    loadFile,
    reset,
  };
}
