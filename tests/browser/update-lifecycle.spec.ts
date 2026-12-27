import { expect, test } from "./fixtures";

test.use({ viewport: { width: 1366, height: 850 }, hasTouch: false, isMobile: false });

for (const activation of ["Update now", "another tab", "a delayed update"] as const) {
  test(
    "first-load tab clears its update prompt when " + activation + " activates the worker",
    async ({ page, context }) => {
      const delayed = activation === "a delayed update";
      if (delayed) {
        await page.clock.install();
      }
      // Give only the old installation a distinct URL. After the upgrade the
      // app registers /sw.js normally, without creating a third replacement.
      await page.addInitScript(() => {
        if (!sessionStorage.getItem("installed-test-worker")) {
          sessionStorage.setItem("installed-test-worker", "true");
          const workers = navigator.serviceWorker;
          const register = workers.register.bind(workers);
          workers.register = (_, options) => {
            workers.register = register;

            return register("/sw.js?previous-build", options);
          };
        }
      });
      await page.goto("/");
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      // First visit installed the worker, but this page did not load through it.
      expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
      const other = await context.newPage();
      await other.goto("/icon.svg");
      await expect
        .poll(() => other.evaluate(() => !!navigator.serviceWorker.controller))
        .toBe(true);
      await page.bringToFront();
      const prompt = page.getByRole("dialog", { name: "An update is ready" });
      await expect(prompt).toHaveCount(0);
      await page.evaluate(async () => {
        await navigator.serviceWorker.register("/sw.js");
      });
      await expect(prompt).toBeVisible();
      if (activation === "another tab") {
        await other.evaluate(async () => {
          (await navigator.serviceWorker.ready).waiting!.postMessage({ type: "SKIP_WAITING" });
        });
      } else {
        if (delayed) {
          // Hold the real activation message past any UI deadline, then deliver it.
          await page.evaluate(async () => {
            const worker = (await navigator.serviceWorker.ready).waiting!;
            const send = worker.postMessage.bind(worker);
            worker.postMessage = (message: unknown) => {
              sessionStorage.setItem("activation-requested", "yes");
              window.addEventListener("deliver-update", () => send(message), { once: true });
            };
          });
        }
        await prompt.getByRole("button", { name: "Update now", exact: true }).click();
        if (delayed) {
          await expect
            .poll(() => page.evaluate(() => sessionStorage.getItem("activation-requested")))
            .toBe("yes");
          await page.clock.fastForward(30000);
          await expect(prompt).toHaveCount(0);
          expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
          await page.evaluate(() => window.dispatchEvent(new Event("deliver-update")));
        }
      }
      await expect
        .poll(() =>
          other.evaluate(async () =>
            (await navigator.serviceWorker.ready).active?.scriptURL.endsWith("/sw.js"),
          ),
        )
        .toBe(true);
      await expect(prompt).toHaveCount(0);
      if (activation !== "another tab") {
        await expect
          .poll(() =>
            page
              .evaluate(() => !!navigator.serviceWorker.controller)
              .catch((error: Error) => {
                if (error.message.includes("Execution context was destroyed")) {
                  return false;
                }
                throw error;
              }),
          )
          .toBe(true);
      }
      await expect(page.locator(".save-here")).toBeEnabled();
    },
  );
}

test("a stalled offer leaves Settings usable and a vanished offer reloads safely on retry", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  const button = (name: string) => page.getByRole("button", { name, exact: true });

  await button("Settings").click();
  await expect(button("Check for updates")).toBeVisible();
  await page.evaluate(() => {
    const stalled = Object.assign(new EventTarget(), {
      state: "installed",
      scriptURL: location.origin + "/sw.js",
      postMessage() {},
    });
    Object.defineProperty(ServiceWorkerRegistration.prototype, "waiting", {
      configurable: true,
      get: () => stalled,
    });
  });

  await button("Check for updates").click();
  const prompt = page.getByRole("dialog", { name: "An update is ready" });
  await prompt.getByRole("button", { name: "Update now" }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.locator(".toast")).toContainText("Updating…");
  await expect(button("Check for updates")).toBeEnabled();
  await page.clock.fastForward(30000);
  await expect(prompt).toHaveCount(0);
  await expect(page.locator(".toast")).toHaveCount(0);
  await button("Check for updates").click();
  await expect(prompt).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(ServiceWorkerRegistration.prototype, "waiting", { get: () => null });
  });
  const reloaded = page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame());
  await button("Update now").click();
  await reloaded;
  await expect(page.locator(".save-here")).toBeEnabled();
  await expect(prompt).toHaveCount(0);
});
