import { test, expect, vi } from "vitest";
import { watchForUpdates } from "../src/client/foundation/updates";

test("reconnection retries a failed update immediately; an in-progress install does not request the script again", async () => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "hidden" }));
  vi.stubGlobal("navigator", { onLine: true });
  const worker = Object.assign(new EventTarget(), { state: "installing" });
  const registration = Object.assign(new EventTarget(), {
    active: {},
    waiting: null,
    installing: null as EventTarget | null,
    update: vi.fn().mockRejectedValueOnce(Error("disconnected")).mockResolvedValue(undefined),
  });
  const monitor = watchForUpdates(registration as unknown as ServiceWorkerRegistration, () => {});
  try {
    await expect(monitor.check()).rejects.toThrow("disconnected");
    expect(await monitor.check()).toBe("current");
    registration.installing = worker;
    expect(await monitor.check(true)).toBe("checking");
    expect(registration.update).toHaveBeenCalledTimes(2);
  } finally {
    monitor.dispose();
    vi.unstubAllGlobals();
  }
});
test("first installation waits for activation without offering a replacement update", async () => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "hidden" }));
  vi.stubGlobal("navigator", { onLine: true });
  const worker = Object.assign(new EventTarget(), { state: "installed" });
  const registration = Object.assign(new EventTarget(), {
    active: null as typeof worker | null,
    waiting: worker as typeof worker | null,
    installing: null,
    update: vi.fn(async () => {}),
  });
  const ready = vi.fn();
  const monitor = watchForUpdates(registration as unknown as ServiceWorkerRegistration, ready);
  try {
    expect(ready).not.toHaveBeenCalled();
    expect(await monitor.check(true)).toBe("checking");
    registration.active = worker;
    registration.waiting = null;
    expect(await monitor.check(true)).toBe("current");
    expect(ready).not.toHaveBeenCalled();
    registration.waiting = Object.assign(new EventTarget(), { state: "installed" });
    expect(await monitor.check(true)).toBe("ready");
    expect(ready).toHaveBeenCalledTimes(1);
  } finally {
    monitor.dispose();
    vi.unstubAllGlobals();
  }
});
test("visible tabs check on return and each minute, deduplicate work and announce once", async () => {
  vi.useFakeTimers();
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const navigator = { onLine: true };
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", document);
  vi.stubGlobal("navigator", navigator);
  const update = vi.fn(async () => {});
  const ready = vi.fn();
  const registration = Object.assign(new EventTarget(), {
    update,
    active: {},
    waiting: null,
    installing: null,
  }) as unknown as ServiceWorkerRegistration;
  const monitor = watchForUpdates(registration, ready);
  try {
    await vi.advanceTimersByTimeAsync(60000);
    expect(update).toHaveBeenCalledTimes(2);
    document.visibilityState = "hidden";
    await vi.advanceTimersByTimeAsync(60000);
    expect(update).toHaveBeenCalledTimes(2);
    document.visibilityState = "visible";
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new Event("online"));
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(3);
    Object.assign(registration, {
      waiting: Object.assign(new EventTarget(), { state: "installed" }),
    });
    expect(await monitor.check(true)).toBe("ready");
    await monitor.check(true);
    expect(ready).toHaveBeenCalledTimes(1);
    Object.assign(registration, { waiting: null });
    navigator.onLine = false;
    expect(await monitor.check(true)).toBe("offline");
    monitor.dispose();
    navigator.onLine = true;
    await monitor.check(true);
    await vi.advanceTimersByTimeAsync(60000);
    expect(update).toHaveBeenCalledTimes(3);
  } finally {
    monitor.dispose();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

test("tracks delayed installations, including one already running, and detaches on disposal", async () => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "hidden" }));
  vi.stubGlobal("navigator", { onLine: true });
  const worker = Object.assign(new EventTarget(), { state: "installing" });
  const registration = Object.assign(new EventTarget(), {
    installing: worker as typeof worker | null,
    active: {},
    waiting: null as typeof worker | null,
    update: vi.fn(async () => {}),
  });
  const ready = vi.fn();
  const monitor = watchForUpdates(registration as unknown as ServiceWorkerRegistration, ready);
  try {
    expect(await monitor.check(true)).toBe("checking");
    registration.waiting = worker;
    registration.installing = null;
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
    expect(ready).toHaveBeenCalledTimes(1);
    worker.dispatchEvent(new Event("statechange"));
    expect(ready).toHaveBeenCalledTimes(1);

    registration.waiting = null;
    const next = Object.assign(new EventTarget(), { state: "installing" });
    registration.installing = next;
    registration.dispatchEvent(new Event("updatefound"));
    // A failed install never offers an update.
    next.state = "redundant";
    next.dispatchEvent(new Event("statechange"));
    expect(ready).toHaveBeenCalledTimes(1);

    const final = Object.assign(new EventTarget(), { state: "installing" });
    registration.installing = final;
    registration.dispatchEvent(new Event("updatefound"));
    registration.waiting = final;
    final.state = "installed";
    final.dispatchEvent(new Event("statechange"));
    expect(ready).toHaveBeenCalledTimes(2);

    monitor.dispose();
    registration.waiting = worker;
    final.dispatchEvent(new Event("statechange"));
    registration.dispatchEvent(new Event("updatefound"));
    expect(ready).toHaveBeenCalledTimes(2);
  } finally {
    monitor.dispose();
    vi.unstubAllGlobals();
  }
});

test("an already waiting worker settles once and a superseded offer is detached", async () => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "hidden" }));
  vi.stubGlobal("navigator", { onLine: true });

  const makeWorker = () =>
    Object.assign(new EventTarget(), { state: "installed", postMessage: vi.fn() });

  const first = makeWorker();
  const second = makeWorker();
  const registration = Object.assign(new EventTarget(), {
    active: {},
    waiting: first as typeof first | null,
    installing: null,
    update: vi.fn(),
  });
  const ready = vi.fn();
  const settled = vi.fn();
  const monitor = watchForUpdates(
    registration as unknown as ServiceWorkerRegistration,
    ready,
    settled,
  );
  try {
    expect(ready).toHaveBeenCalledOnce();
    registration.waiting = second;
    expect(await monitor.check(true)).toBe("ready");
    first.state = "redundant";
    first.dispatchEvent(new Event("statechange"));
    expect(settled).not.toHaveBeenCalled();
    expect(monitor.activate()).toBe(true);
    expect(second.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    registration.waiting = null;
    second.state = "activating";
    second.dispatchEvent(new Event("statechange"));
    expect(monitor.activate()).toBe(true);
    expect(second.postMessage).toHaveBeenCalledOnce();
    second.state = "activated";
    second.dispatchEvent(new Event("statechange"));
    second.dispatchEvent(new Event("statechange"));
    expect(settled).toHaveBeenCalledWith(true);
    expect(settled).toHaveBeenCalledOnce();
    expect(monitor.activate()).toBe(false);
    const third = makeWorker();
    registration.waiting = third;
    await monitor.check(true);
    third.state = "redundant";
    third.dispatchEvent(new Event("statechange"));
    expect(settled).toHaveBeenLastCalledWith(false);
    expect(settled).toHaveBeenCalledTimes(2);
  } finally {
    monitor.dispose();
    vi.unstubAllGlobals();
  }
});
