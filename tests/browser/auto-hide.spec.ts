import { chromium, webkit, devices, expect, test, mockMapTiles, type Page } from "./fixtures";

async function seedLibrary(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("voltura-places", 1);
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction("workspaces", "readwrite");
    tx.objectStore("workspaces").put({
      key: "guest",
      reconciled: true,
      presetRevision: 2,
      records: Array.from({ length: 20 }, (_, i) => ({
        id: `place-${i}`,
        kind: "place",
        value: {
          name: `Place ${i}`,
          categoryId: "other",
          latitude: 59.33 + i * 0.001,
          longitude: 18.07,
          accuracy: 8,
          capturedAt: "2026-10-30T10:00:00Z",
          updatedAt: "2026-10-30T10:00:00Z",
        },
        deleted: false,
        revision: 0,
        generation: 1,
        dirty: true,
      })),
    });
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
    });
    db.close();
    window.dispatchEvent(new Event("places-library"));
  });
  await expect(page.locator(".place-card")).toHaveCount(20);
}

for (const engine of [chromium, webkit]) {
  test(engine.name() + " desktop idle, restore, focus and persisted switch", async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        locale: "sv-SE",
        reducedMotion: "reduce",
        baseURL: "http://127.0.0.1:5174",
        serviceWorkers: "block",
        isMobile: false,
        hasTouch: false,
      });
      await mockMapTiles(context);
      await context.addInitScript(() => localStorage.setItem("places-account-choice", "done"));
      const page = await context.newPage();
      await page.clock.install();
      await page.goto("/?lang=sv");
      const dock = page.locator(".save-dock");
      const shortcut = page.getByRole("button", {
        name: "Dölj sparfältet automatiskt",
        exact: true,
      });
      const restore = page.getByRole("button", { name: "Visa sparfältet", exact: true });
      await expect(shortcut).toBeVisible();
      await page.clock.fastForward(6000);
      await expect(dock).toBeVisible();
      await seedLibrary(page);
      await shortcut.hover();
      await page.clock.fastForward(6000);
      await expect(page.getByRole("tooltip")).toHaveText("Dölj sparfältet automatiskt");
      await expect(restore).toHaveCount(0);
      await shortcut.click();
      await page.mouse.move(10, 10);
      await page.clock.fastForward(6000);
      await expect(page.getByRole("switch")).toBeChecked();
      await page.keyboard.press("Escape");
      await page.clock.fastForward(6000);
      await expect(shortcut).toBeFocused();
      await page.mouse.click(10, 10);
      await page.clock.fastForward(4000);
      await expect(restore).toHaveCount(0);
      await page.clock.fastForward(1500);
      await expect(restore).toBeVisible();
      await expect(dock).toHaveAttribute("inert", "");
      await expect(dock).toHaveCSS("transition-duration", /0.2s/);
      await restore.click();
      await expect(dock).toBeVisible();
      await page.mouse.move(10, 10);
      await page.clock.fastForward(5500);
      await expect(restore).toBeVisible();
      await restore.press("Enter");
      await expect(page.locator(".save-here")).toBeFocused();
      await page.clock.fastForward(6000);
      await expect(restore).toHaveCount(0);
      await shortcut.click();
      await page.getByRole("switch").uncheck();
      await page.reload();
      await expect(page.locator(".place-card")).toHaveCount(20);
      await page.mouse.move(10, 10);
      await page.clock.fastForward(6000);
      await expect(dock).toBeVisible();
      await expect(dock).not.toHaveClass(/auto-hide-dock/);
      await page.setViewportSize({ width: 740, height: 720 });
      await expect(shortcut).toBeVisible();
      // Dock width follows the header in ResizeObserver's next animation frame.
      await expect
        .poll(() =>
          shortcut.evaluate((button) => {
            const save = document.querySelector(".save-split")!.getBoundingClientRect();
            const arrow = button.getBoundingClientRect();

            return arrow.left > save.right && arrow.right <= window.innerWidth;
          }),
        )
        .toBe(true);
      await page.setViewportSize({ width: 680, height: 720 });
      await expect(shortcut).toHaveCount(0);
    } finally {
      await browser.close();
    }
  });

  for (const desktop of [false, true]) {
    test(`${engine.name()} ${desktop ? "desktop" : "phone"} auto-hide save bar`, async () => {
      // This scenario drives repeated scroll and focus transitions and captures screenshots.
      test.setTimeout(60_000);
      const browser = await engine.launch();
      const context = await browser.newContext({
        ...(desktop
          ? { hasTouch: false, isMobile: false, viewport: { width: 1280, height: 800 } }
          : devices["iPhone 13"]),
        baseURL: "http://127.0.0.1:5174",
        locale: "en-US",
        reducedMotion: desktop ? "no-preference" : "reduce",
      });
      await context.addInitScript(() => localStorage.setItem("places-account-choice", "done"));
      await mockMapTiles(context);
      const page = await context.newPage();
      try {
        await page.goto("/");
        await expect(
          page.getByRole("button", { name: "Save position", exact: true }),
        ).toBeEnabled();
        await seedLibrary(page);
        const shortcut = page.getByRole("button", { name: "Auto-hide save bar", exact: true });
        const setting = page.getByRole("switch", { name: "Auto-hide save bar", exact: true });
        if (desktop) {
          await expect(shortcut).toBeVisible();
          await shortcut.hover();
          await expect(page.getByRole("tooltip", { name: "Auto-hide save bar" })).toHaveCSS(
            "background-image",
            /linear-gradient/,
          );
          await shortcut.click();
          await expect(setting).toBeChecked();
          await expect(setting).toBeFocused();
          await expect(setting).toHaveAccessibleDescription(/5 seconds/);
          await setting.uncheck();
          await page.keyboard.press("Escape");
          await expect(shortcut).toBeFocused();
          await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        } else {
          await expect(shortcut).toHaveCount(0);
        }
        await page.evaluate(() => window.scrollTo(0, 300));
        await expect(page.locator(".save-dock")).not.toHaveClass(/controls-hidden/);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        await expect(setting).not.toBeChecked();
        await setting.check();
        await page.getByRole("button", { name: "Close", exact: true }).click();
        await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        await page.evaluate(() => window.scrollTo(0, 30));
        await expect(page.locator(".save-dock")).not.toHaveClass(/controls-hidden/);
        await page.getByRole("textbox", { name: "Search places", exact: true }).focus();
        await page.evaluate(async () => {
          window.scrollBy(0, 100);
          await new Promise(requestAnimationFrame);
        });
        await expect(page.locator(".save-dock")).not.toHaveClass(/controls-hidden/);
        await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        await page.evaluate(() => window.scrollTo(0, 300));
        const reveal = page.getByRole("button", { name: "Show save bar", exact: true });
        await expect(reveal).toBeVisible();
        const rightAlignment = await reveal.evaluate((element) => {
          const header = document.querySelector(".header-inner")!;
          const edge =
            header.getBoundingClientRect().right -
            parseFloat(getComputedStyle(header).paddingRight);

          return Math.abs(element.getBoundingClientRect().right - edge);
        });
        expect(rightAlignment).toBeLessThanOrEqual(1);
        // The header and its decorative background scroll together with the page.
        await expect(page.locator(".app-header")).not.toBeInViewport();
        await expect(page.locator(".save-dock")).toHaveCSS("opacity", "0");
        const transition = await page
          .locator(".save-dock")
          .evaluate((element) => getComputedStyle(element).transitionDuration);
        expect(transition).toContain("0.2s");
        await expect(page.locator(".save-dock")).toHaveAttribute("inert", "");
        await expect(page.locator(".app-header")).not.toHaveAttribute("inert");
        await expect(page.getByRole("button", { name: "Save position", exact: true })).toHaveCount(
          0,
        );
        const y = await page.evaluate(() => window.scrollY);
        await page.evaluate((y) => window.scrollTo(0, y - 30), y);
        await expect(reveal).toHaveCount(0);
        await expect(
          page.getByRole("button", { name: "Settings", exact: true }),
        ).not.toBeInViewport();
        await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        await page.evaluate(() => window.scrollBy(0, 100));
        await expect(reveal).toBeVisible();
        expect((await reveal.boundingBox())!.height).toBeGreaterThanOrEqual(48);
        await page.screenshot({
          path: `.artifacts/auto-hide-${engine.name()}-${desktop ? "desktop" : "phone"}.png`,
        });
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await expect(reveal).toBeVisible();
        await expect
          .poll(async () => {
            const card = (await page.locator(".place-card").last().boundingBox())!;
            const pill = (await reveal.boundingBox())!;

            return card.y + card.height <= pill.y;
          })
          .toBe(true);
        await page.screenshot({
          path: `.artifacts/auto-hide-last-card-${engine.name()}-${desktop ? "desktop" : "phone"}.png`,
        });
        // iPhone Safari reports scrollY past the bottom during rubber-banding.
        // Emulate those values because desktop WebKit has no native iOS bounce.
        const stayedHidden = await page.evaluate(async () => {
          const bottom = window.scrollY;
          const descriptor = Object.getOwnPropertyDescriptor(window, "scrollY")!;
          const states: boolean[] = [];
          try {
            for (const offset of [80, 50, 20, 0, 70, 35, 0]) {
              Object.defineProperty(window, "scrollY", {
                configurable: true,
                value: bottom + offset,
              });
              window.dispatchEvent(new Event("scroll"));
              await new Promise(requestAnimationFrame);
              states.push(!!document.querySelector(".show-controls"));
            }
          } finally {
            Object.defineProperty(window, "scrollY", descriptor);
          }

          return states.every(Boolean);
        });
        expect(stayedHidden).toBe(true);
        await page.evaluate(() => window.scrollBy(0, -30));
        await expect(reveal).toHaveCount(0);
        await expect(page.locator(".save-dock")).toHaveCSS("opacity", "1");
        await page.evaluate(async () => {
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        });
        await page.evaluate(() => window.scrollBy(0, 100));
        await expect(reveal).toBeVisible();
        await reveal.focus();
        await reveal.press("Enter");
        await expect(
          page.getByRole("button", { name: "Save position", exact: true }),
        ).toBeFocused();
        await page.evaluate(() => window.scrollBy(0, 100));
        await expect(reveal).toHaveCount(0);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        await expect(setting).toBeChecked();
        await page.reload();
        await expect(page.locator(".auto-hide-dock")).toBeVisible();
        await page.evaluate(() =>
          Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { watchPosition: () => 1, clearWatch: () => {} },
          }),
        );
        await page.getByRole("button", { name: "Save position", exact: true }).click();
        await page.evaluate(async () => {
          window.scrollBy(0, 100);
          await new Promise(requestAnimationFrame);
        });
        await expect(
          page.getByRole("button", { name: "Cancel locating", exact: true }),
        ).toBeVisible();
        await expect(reveal).toHaveCount(0);
        await page.getByRole("button", { name: "Cancel locating", exact: true }).click();
        await page.getByRole("button", { name: "Map", exact: true }).click();
        await expect(page.locator(".leaflet-container")).toBeVisible();
        await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        await expect(reveal).toHaveCount(0);
        await page.getByRole("button", { name: "Zoom in", exact: true }).click();
        await expect(reveal).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await expect
          .poll(async () => {
            const attribution = (await page
              .locator(".places-map-section:not(.places-map-preview) .leaflet-control-attribution")
              .boundingBox())!;
            const map = (await page.locator(".places-map").boundingBox())!;

            return (
              Math.abs(attribution.y + attribution.height - map.y - map.height) <= 1 &&
              Math.abs(attribution.x + attribution.width - map.x - map.width) <= 1
            );
          })
          .toBe(true);
        await reveal.click();
        const map = page.locator(".places-map");
        const bounds = (await map.boundingBox())!;
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.down();
        await page.mouse.move(bounds.x + bounds.width / 2 + 70, bounds.y + bounds.height / 2, {
          steps: 6,
        });
        await page.mouse.up();
        await expect(reveal).toBeVisible();
        await reveal.click();
        if (await page.getByRole("button", { name: "Show all", exact: true }).isVisible()) {
          await page.getByRole("button", { name: "Show all", exact: true }).click();
          await expect(reveal).toHaveCount(0);
        }
        await page.getByRole("button", { name: "Fullscreen map", exact: true }).click();
        await expect(reveal).toHaveCount(0);
        await page.getByRole("button", { name: "Exit fullscreen map", exact: true }).click();
        await expect(
          page.getByRole("button", { name: "Save position", exact: true }),
        ).toBeVisible();
        await page.getByRole("button", { name: "List", exact: true }).click();
        await page.evaluate(() => {
          (document.activeElement as HTMLElement)?.blur();
          document.documentElement.style.fontSize = "200%";
        });
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await expect(reveal).toBeVisible();
        await page.evaluate(async () => {
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        });
        await expect(reveal).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await expect(
          page
            .locator(".place-card")
            .last()
            .getByRole("button", { name: "Edit place: Place 19", exact: true }),
        ).toBeInViewport();
        await expect
          .poll(async () => {
            const card = (await page.locator(".place-card").last().boundingBox())!;
            const pill = (await reveal.boundingBox())!;

            return card.y + card.height <= pill.y;
          })
          .toBe(true);
        await page.screenshot({
          path: `.artifacts/auto-hide-floating-${engine.name()}-${desktop ? "desktop" : "phone"}.png`,
        });
        await reveal.click();
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        await setting.uncheck();
        await page.getByRole("button", { name: "Close", exact: true }).click();
        await page.evaluate(() => {
          const value = JSON.parse(localStorage.getItem("places-preferences")!);
          value.autoHideControls = "true";
          localStorage.setItem("places-preferences", JSON.stringify(value));
        });
        await page.reload();
        await expect(page.locator(".auto-hide-dock")).toHaveCount(0);
      } finally {
        await context.close();
        await browser.close();
      }
    });
  }
}
