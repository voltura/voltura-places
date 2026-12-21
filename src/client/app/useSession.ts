import { useCallback, useEffect, useRef, useState } from "react";
import {
  cachedAccount,
  currentAccount,
  finishPendingLogout,
  signOutLocally,
} from "../foundation/account";
import type { AccountState } from "../foundation/account-contract";
import { initialWorkspace } from "../foundation/family";
import { Operations } from "./operations";
import { api, ApiError } from "../foundation/http";
import { removeAccountWorkspaces } from "../foundation/library";
import type { Message } from "../foundation/i18n";

export function useSession(
  onIdentityChange: (next: AccountState) => void,
  notify: (key: Message, error?: boolean) => void,
) {
  const [account, setAccount] = useState(cachedAccount);
  const [operations] = useState(
    () => new Operations(account.account?.id, initialWorkspace(account.account?.id)),
  );
  const callbacks = useRef(onIdentityChange);
  callbacks.current = onIdentityChange;
  const notices = useRef(notify);
  notices.current = notify;
  const request = useRef(0);
  const connection = useRef<{
    method: string;
    result: Promise<{ needsRegistration?: boolean }>;
  } | null>(null);
  const [unlinkedChatGPT, setUnlinkedChatGPT] = useState(false);
  const [creating, setCreating] = useState(false);
  const registering = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    operations.activate();

    return () => {
      active.current = false;
      request.current++;
      operations.dispose();
    };
  }, [operations]);
  const accept = useCallback(
    (next: AccountState) => {
      const changed = operations.account !== next.account?.id;
      operations.changeAccount(next.account?.id);
      if (changed) {
        setUnlinkedChatGPT(false);
        callbacks.current(next);
      }
      setAccount((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    },
    [operations],
  );
  const readAccount = useCallback(async () => {
    if (!active.current) {
      return;
    }
    const version = ++request.current;
    try {
      const next = await currentAccount();
      if (active.current && version === request.current) {
        accept(next);

        return next;
      }
    } catch (error) {
      if (active.current && version === request.current) {
        throw error;
      }
    }
  }, [accept]);
  // The return handler reads the new session once the provider request settles.
  // Avoid accepting a previous account from a simultaneous startup/focus read.
  const refreshAccount = useCallback(async () => {
    if (!connection.current && !registering.current) {
      await readAccount();
    }
  }, [readAccount]);
  const discardStaleIdentity = useCallback(() => {
    if (operations.account && cachedAccount().account?.id !== operations.account) {
      request.current++;
      accept({ ...account, account: null });
    }
  }, [account, accept, operations]);

  const signOut = useCallback(async () => {
    const id = operations.account;
    request.current++;
    connection.current = null;
    // Invalidate before any await, including a repeated guest logout.
    operations.invalidate();
    accept({ ...account, account: null });
    await signOutLocally(id);
    if (active.current) {
      await refreshAccount().catch(() => {});
    }
  }, [account, accept, operations, refreshAccount]);

  const createWithChatGPT = async () => {
    if (!unlinkedChatGPT || operations.account || registering.current) {
      return;
    }
    const operation = operations.capture("account");
    registering.current = true;
    setCreating(true);
    try {
      await finishPendingLogout();
      if (!operation.isCurrent()) {
        return;
      }
      await api("/api/account/connect", { provider: "chatgpt", linking: false });
      if (operation.isCurrent()) {
        const next = await readAccount();
        if (!next?.account?.methods.some((item) => item.provider === "chatgpt")) {
          throw new Error("chatGPTConnectFailed");
        }
      }
    } catch {
      if (operation.isCurrent()) {
        setUnlinkedChatGPT(false);
        notices.current("chatGPTConnectFailed", true);
      }
    } finally {
      registering.current = false;
      setCreating(false);
    }
  };

  const deleteAccount = async () => {
    const operation = operations.capture("account");
    if (!operation.account) {
      return;
    }
    await api("/api/account", { confirm: "delete-places-account" }, operation.account, "DELETE");
    if (operation.isCurrent()) {
      await signOut();
    }
    await removeAccountWorkspaces(operation.account);
  };

  const removeDevice = async () => {
    const id = operations.account;
    if (!id) {
      return;
    }
    await signOut();
    await removeAccountWorkspaces(id);
  };

  useEffect(() => {
    let current = true;
    const url = new URL(location.href);
    const value = url.searchParams.get("account");

    const clearReturnParameter = () => {
      url.searchParams.delete("account");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    };

    const operation = operations.capture("account");
    if (value && /^(google|chatgpt)(-link)?$/.test(value)) {
      connection.current = {
        method: value,
        result: finishPendingLogout().then(() =>
          api<{ needsRegistration?: boolean }>("/api/account/connect", {
            provider: value.startsWith("google") ? "google" : "chatgpt",
            linking: value.endsWith("-link"),
            ...(value === "chatgpt" ? { existingOnly: true } : {}),
          }),
        ),
      };
      clearReturnParameter();
    }
    // Replay the subscription, not the connect request, under React StrictMode.
    if (connection.current) {
      const { method, result } = connection.current;

      const complete = async () => {
        let response;
        let failure: Message | undefined;
        try {
          response = await result;
        } catch (error) {
          failure =
            method === "chatgpt-link" && error instanceof ApiError && error.status === 409
              ? "chatGPTLinkConflict"
              : method.startsWith("chatgpt")
                ? "chatGPTConnectFailed"
                : "serviceUnavailable";
        }
        if (!current || connection.current?.result !== result) {
          return;
        }
        const next = operation.isCurrent() ? await readAccount().catch(() => undefined) : undefined;
        if (connection.current?.result !== result) {
          return;
        }
        connection.current = null;
        if (!current || (!next && !operation.isCurrent())) {
          return;
        }
        // Accepting a session clears prior notices. Report callback failures afterwards.
        if (!response || !next) {
          notices.current(failure ?? "serviceUnavailable", true);

          return;
        }
        if (method === "chatgpt" && response.needsRegistration) {
          if (!next.account) {
            setUnlinkedChatGPT(true);
          } else {
            notices.current("chatGPTLinkHint");
          }
        } else if (method.startsWith("chatgpt")) {
          if (!next.account?.methods.some((item) => item.provider === "chatgpt")) {
            notices.current("chatGPTConnectFailed", true);
          } else if (method === "chatgpt-link") {
            notices.current("chatGPTLinked");
          }
        }
      };

      void complete();
    }
    if (value === "error") {
      notices.current("serviceUnavailable", true);
      clearReturnParameter();
    }

    return () => {
      current = false;
    };
  }, [operations, readAccount]);

  return {
    account,
    unlinkedChatGPT,
    dismissChatGPT: () => setUnlinkedChatGPT(false),
    createWithChatGPT,
    creating,
    operations,
    refreshAccount,
    discardStaleIdentity,
    signOut,
    deleteAccount,
    removeDevice,
  };
}

export type Session = ReturnType<typeof useSession>;
