import { test, expect, chooseSaveOption } from "./fixtures";

test.use({ serviceWorkers: "block" });

test("manual coordinates validate, survive drafts and save without GPS", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await chooseSaveOption(page, "details");
  const editor = page.getByRole("dialog", { name: "Add place", exact: true });
  const save = editor.getByRole("button", { name: "Save", exact: true });
  const toggle = editor.getByRole("button", { name: "Enter coordinates manually", exact: true });
  const locate = editor.getByRole("button", { name: "Use current location", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(locate).toBeVisible();
  await expect(editor.getByRole("textbox", { name: "Latitude", exact: true })).toBeHidden();
  await expect(save.locator("svg")).toHaveCount(1);
  const name = editor.getByRole("textbox", { name: "Name", exact: true });
  await name.fill("   ");
  await save.click();
  await expect(name).toBeFocused();
  expect(await name.evaluate((input: HTMLInputElement) => input.validity.patternMismatch)).toBe(
    true,
  );
  await name.fill("Manual fixture");
  await editor.getByRole("button", { name: "Add description" }).click();
  await expect(editor.locator("textarea")).toBeFocused();
  await save.click();
  await expect(editor.getByRole("alert")).toContainText("enter longitude and latitude");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(locate).toBeHidden();
  await expect(editor.locator(".editor-coordinates input").first()).toHaveAccessibleName(
    "Latitude",
  );
  const longitude = editor.getByRole("textbox", { name: "Longitude", exact: true });
  const latitude = editor.getByRole("textbox", { name: "Latitude", exact: true });
  await expect(longitude).toHaveAttribute("inputmode", "decimal");
  await longitude.fill("181");
  await latitude.fill("-91");
  await toggle.click();
  await save.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(editor.getByRole("alert")).toContainText("valid coordinates");
  await longitude.fill("0x10");
  await latitude.fill("0");
  await save.click();
  await expect(editor.getByRole("alert")).toContainText("valid coordinates");
  await expect(longitude).toBeFocused();
  await expect(longitude).toHaveAttribute("aria-invalid", "true");
  await longitude.fill("−18,5");
  await expect(editor.getByRole("status")).toHaveText("Manual location");
  await longitude.fill("-18,5");
  await latitude.fill("0");
  await toggle.click();
  await expect(latitude).toBeHidden();
  await expect(locate).toBeVisible();
  await expect(editor.getByRole("status")).toHaveText("Manual location");
  await toggle.press("Enter");
  await expect(locate).toBeHidden();
  await expect(latitude).toHaveValue("0");
  await expect(longitude).toHaveValue("-18,5");
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        const request = indexedDB.open("voltura-places");
        request.onsuccess = () => {
          const db = request.result;
          const draft = db.transaction("drafts").objectStore("drafts").get("guest");
          draft.onsuccess = () => {
            resolve(draft.result?.longitude === "-18,5" && draft.result?.latitude === "0");
            db.close();
          };
        };
      }),
  );
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(editor.getByRole("status")).toHaveText("Manual location");
  await page.screenshot({ path: testInfo.outputPath("manual-coordinates-collapsed.png") });
  await toggle.click();
  await expect(longitude).toHaveValue("-18,5");
  await expect(latitude).toHaveValue("0");
  await page.screenshot({ path: testInfo.outputPath("manual-coordinates.png") });
  await save.click();
  await expect(editor).toHaveCount(0);
  await page.reload();
  await page
    .getByRole("article")
    .getByRole("button", { name: /^Manual fixture Other/ })
    .click();
  await expect(page.locator(".details-content:visible")).toContainText("0.0, -18.5");
});

test("manual entry returns after GPS cancellation or denial and hides after a fix", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let requests = 0;
    let success: PositionCallback;
    let failure: PositionErrorCallback;
    const permission = Object.assign(new EventTarget(), { state: "granted" });
    Object.defineProperty(navigator, "permissions", {
      value: { query: async () => permission },
    });
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition: (onPosition: PositionCallback, onError: PositionErrorCallback) => {
          requests++;
          success = onPosition;
          failure = onError;
          if (permission.state === "denied") {
            queueMicrotask(() => onError({ code: 1 } as GeolocationPositionError));
          }

          return 1;
        },
        clearWatch: () => {},
      },
    });
    Object.assign(window, {
      manualRequests: () => requests,
      manualFix: () =>
        success({
          timestamp: Date.now(),
          coords: { latitude: 0, longitude: 0, accuracy: 8 },
        } as GeolocationPosition),
      manualGrant: () => {
        permission.state = "granted";
      },
      manualDeny: () => {
        permission.state = "denied";
        failure({ code: 1 } as GeolocationPositionError);
      },
    });
  });
  await page.goto("/");
  await chooseSaveOption(page, "details");
  const latitude = page.getByRole("textbox", { name: "Latitude", exact: true });
  const locate = page.getByRole("button", { name: "Use current location", exact: true });
  await page.getByRole("button", { name: "Enter coordinates manually", exact: true }).click();
  await latitude.fill("12");
  await page.getByRole("textbox", { name: "Longitude", exact: true }).fill("34");
  await page.getByRole("button", { name: "Enter coordinates manually", exact: true }).click();
  await expect(page.getByText("Manual location", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).manualRequests())).toBe(0);
  await locate.click();
  await expect(latitude).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel location update", exact: true }).click();
  await page.getByRole("button", { name: "Enter coordinates manually", exact: true }).click();
  await expect(latitude).toHaveValue("12");
  await expect(page.getByRole("textbox", { name: "Longitude", exact: true })).toHaveValue("34");
  await page.getByRole("button", { name: "Enter coordinates manually", exact: true }).click();
  await locate.click();
  await page.evaluate(() => (window as any).manualDeny());
  await page.getByRole("button", { name: "Enter coordinates manually", exact: true }).click();
  await expect(latitude).toHaveValue("12");
  await expect(page.getByText("Manual location", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Enter coordinates manually", exact: true }).click();
  expect(await page.evaluate(() => (window as any).manualRequests())).toBe(3);
  await page.evaluate(() => (window as any).manualGrant());
  await locate.click();
  await page.evaluate(() => (window as any).manualFix());
  await expect(latitude).toHaveCount(0);
  await expect(page.getByText("Manual location", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Update location", exact: true })).toBeVisible();
});

test("an uncached map cannot blank the library after an offline save", async ({
  page,
  context,
}) => {
  await page.goto("/?lang=en");
  await chooseSaveOption(page, "details");
  const editor = page.getByRole("dialog", { name: "Add place" });
  await editor.getByRole("textbox", { name: "Name", exact: true }).fill("Offline sample");
  await editor.getByRole("button", { name: "Enter coordinates manually" }).click();
  await editor.getByLabel("Latitude", { exact: true }).fill("10");
  await editor.getByLabel("Longitude", { exact: true }).fill("20");
  await context.setOffline(true);
  await editor.getByRole("button", { name: "Save", exact: true }).click();
  await page.locator(".card-main").click();
  await expect(page.getByText("The map could not load.", { exact: false })).toBeVisible();
  await expect(page.locator(".card-main")).toContainText("Offline sample");
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator(".card-main")).toContainText("Offline sample");
});

for (const retry of ["late grant", "silent"] as const) {
  test(`GPS retry after native denial handles a ${retry} response without losing manual input`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.addInitScript((mode) => {
      let requests = 0;
      const active = new Set<number>();
      const permission = Object.assign(new EventTarget(), { state: "prompt" });
      Object.defineProperty(navigator, "permissions", { value: { query: async () => permission } });
      Object.defineProperty(navigator, "geolocation", {
        value: {
          watchPosition(ok: PositionCallback, fail: PositionErrorCallback) {
            const id = ++requests;
            active.add(id);
            if (id === 1) {
              queueMicrotask(() => fail({ code: 1 } as GeolocationPositionError));
            }
            if (id === 2 && mode === "late grant") {
              permission.state = "granted";
              queueMicrotask(() =>
                ok({
                  timestamp: Date.now(),
                  coords: { latitude: 0, longitude: 0, accuracy: 7 },
                } as GeolocationPosition),
              );
            }

            return id;
          },
          clearWatch: (id: number) => active.delete(id),
        },
      });
      Object.assign(window, { gpsTestResult: () => [requests, active.size] });
    }, retry);
    await page.goto("/");
    await chooseSaveOption(page, "details");
    const editor = page.getByRole("dialog", { name: "Add place", exact: true });
    const manual = editor.getByRole("button", { name: "Enter coordinates manually" });
    await manual.click();
    const latitude = editor.getByRole("textbox", { name: "Latitude", exact: true });
    const longitude = editor.getByRole("textbox", { name: "Longitude", exact: true });
    await latitude.fill("12.34");
    await longitude.fill("-45.67");
    await manual.click();
    await editor.getByRole("button", { name: "Use current location", exact: true }).click();

    const watches = () =>
      page.evaluate(() => (window as unknown as { gpsTestResult: () => number[] }).gpsTestResult());

    await page.clock.fastForward(1100);
    if (retry === "late grant") {
      await expect(editor.locator(".editor-location [role=status]")).toContainText("±7 m");
      await expect(editor.getByRole("alert")).toHaveCount(0);
      // A successful explicit fix starts the one-minute refinement watch.
      expect(await watches()).toEqual([3, 1]);
      await page.clock.fastForward(60001);
      await expect(editor.locator(".editor-location [role=status]")).toContainText("±7 m");
    } else {
      await expect(editor.locator(".editor-location-spinner")).toBeVisible();
      await page.clock.fastForward(60001);
      await expect(editor.getByRole("alert")).toContainText("Couldn’t find your location.");
      await manual.click();
      await expect(latitude).toHaveValue("12.34");
      await expect(longitude).toHaveValue("-45.67");
    }
    expect(await watches()).toEqual([retry === "late grant" ? 3 : 2, 0]);
  });
}
