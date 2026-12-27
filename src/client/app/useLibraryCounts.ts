import { useEffect, useMemo, useRef, useState } from "react";
import type { LibraryCount } from "../../shared/families";
import { fetchLibraryCounts } from "../foundation/family";
import { countLibraryItems, storedLibraryCounts, type Workspace } from "../foundation/library";
import { observeWorkspaceChanges } from "./useWorkspace";

type Totals = Map<string, LibraryCount>;

export function useLibraryCounts(
  account: string | undefined,
  groups: { value: string }[],
  current: Workspace | null,
  personal: Workspace | null,
  online: boolean,
  open: boolean,
  synced: boolean,
) {
  const keys = useMemo(() => groups.map((group) => group.value), [groups]);
  const [snapshot, setSnapshot] = useState<{ account: string; totals: Totals }>();
  const lastRead = useRef<string | null>(null);
  const updated = useRef(new Set<string>());
  const local = useMemo(() => {
    const values = new Map<string, ReturnType<typeof countLibraryItems>>();
    for (const w of new Set([current, personal])) {
      if (account && w && (w.key === account || keys.includes(w.key))) {
        values.set(w.key, countLibraryItems(w));
      }
    }

    return values;
  }, [account, keys, current, personal]);

  // Keep the last confirmed or edited count when leaving a library, even when
  // a quick selection interrupts a refresh of the open menu.
  useEffect(() => {
    if (!account || !keys.length) {
      return;
    }
    for (const [id, count] of local) {
      if (count.pending || synced || !online) {
        updated.current.add(id);
      }
    }
    setSnapshot((previous) => {
      const totals = new Map(previous?.account === account ? previous.totals : undefined);
      let changed = false;
      for (const [key, count] of local) {
        const old = totals.get(key);
        if (
          (count.pending || synced || !online) &&
          (old?.places !== count.places || old.routes !== count.routes)
        ) {
          totals.set(key, count);
          changed = true;
        }
      }

      return changed ? { account, totals } : previous;
    });
  }, [account, keys, local, online, synced]);

  // A copy to a different group, including in another tab, can change its
  // contents without ever selecting that group here.
  useEffect(() => {
    if (!account || !keys.length) {
      return;
    }
    let active = true;
    const stop = observeWorkspaceChanges(keys, (affected) => {
      for (const key of keys) {
        if (key === current?.key || (affected && !affected.includes(key))) {
          continue;
        }
        void storedLibraryCounts(key)
          .then((count) => {
            if (active && count) {
              updated.current.add(key);
              setSnapshot((previous) => ({
                account,
                totals: new Map(previous?.account === account ? previous.totals : undefined).set(
                  key,
                  count,
                ),
              }));
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      active = false;
      stop();
    };
  }, [account, keys, current?.key]);

  useEffect(() => {
    if (!account || !keys.length) {
      lastRead.current = null;
      updated.current.clear();
      setSnapshot(undefined);

      return;
    }
    const key = JSON.stringify([account, online, keys]);
    if (!open && lastRead.current === key) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const load = async (attempt = 0) => {
      const changedSinceStart = new Set<string>();
      updated.current = changedSinceStart;
      const remote = online
        ? await fetchLibraryCounts(account, signal).catch(() => undefined)
        : undefined;
      if (signal.aborted) {
        return;
      }
      if (!remote && online) {
        lastRead.current = null;
      }
      const totals: Totals = remote ?? new Map();
      // A downloaded library may have pending writes. Read it without
      // seeding any missing workspace or requesting group contents.
      for (const id of new Set([account, ...keys])) {
        const stored = await storedLibraryCounts(id).catch(() => undefined);
        if (signal.aborted) {
          return;
        }
        if (stored && (!totals.has(id) || stored.pending)) {
          totals.set(id, stored);
        }
      }
      if (remote || !online) {
        lastRead.current = key;
      } else if (!attempt) {
        retry = setTimeout(() => void load(1), 3000);
      }
      // A stale request must not overwrite edits made during the read, or
      // erase a known count if a menu refresh temporarily fails.
      const keep = new Set(changedSinceStart);
      setSnapshot((previous) => {
        const merged = new Map(totals);
        if (previous?.account === account) {
          for (const id of new Set([account, ...keys])) {
            const known = previous.totals.get(id);
            if (known && (keep.has(id) || (!remote && !merged.has(id)))) {
              merged.set(id, known);
            }
          }
        }

        return { account, totals: merged };
      });
    };

    void load();

    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, [account, keys, online, open]);

  return useMemo(() => {
    const totals: Totals = new Map(snapshot?.account === account ? snapshot?.totals : undefined);
    for (const [key, count] of local) {
      if (count.pending || synced || !online || !totals.has(key)) {
        totals.set(key, count);
      }
    }

    return totals;
  }, [account, local, online, snapshot, synced]);
}
