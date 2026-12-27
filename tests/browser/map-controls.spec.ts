import { chromium, webkit, devices, expect, test, mockMapTiles, type Locator } from "./fixtures";

function measureControl(button: Locator) {
  return button.evaluate((element) => {
    const { top, bottom, left, right, height, width } = element.getBoundingClientRect();
    const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius);
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);

    return { top, bottom, left, right, height, width, radius, tappable: element.contains(hit) };
  });
}

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} Swedish map actions share a fixed row while the save bar is hidden`, async ({}, testInfo) => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({
        ...devices[engine === webkit ? "iPhone 13" : "Pixel 7"],
        viewport: { width: 375, height: 667 },
        baseURL: String(testInfo.project.use.baseURL),
        locale: "sv-SE",
        serviceWorkers: "block",
        reducedMotion: "reduce",
      });
      await mockMapTiles(context);
      const page = await context.newPage();
      await page.addInitScript(() => {
        localStorage.setItem("places-account-choice", "done");
        localStorage.setItem(
          "places-preferences",
          JSON.stringify({ language: "sv", autoHideControls: true }),
        );
      });
      await page.goto("/");
      await page.getByRole("button", { name: "Karta", exact: true }).tap();
      const pin = page.getByRole("button", { name: "Sätt ut nål", exact: true });
      const reveal = page.getByRole("button", { name: "Visa sparfältet", exact: true });
      await expect(pin).toBeVisible();
      await page.getByRole("button", { name: "Zooma in", exact: true }).tap();
      await expect(reveal).toBeVisible();
      const [beforePin, beforeReveal] = await Promise.all([
        measureControl(pin),
        measureControl(reveal),
      ]);
      for (const control of [beforePin, beforeReveal]) {
        expect(control.width).toBeGreaterThanOrEqual(48);
        expect(control.height).toBeCloseTo(48, 0);
        expect(control.radius).toBeGreaterThanOrEqual(control.height / 2);
        expect(control.tappable).toBe(true);
      }
      expect(beforePin.height).toBeCloseTo(beforeReveal.height, 0);
      expect(beforePin.top).toBeCloseTo(beforeReveal.top, 0);
      expect(beforePin.bottom).toBeCloseTo(beforeReveal.bottom, 0);
      expect(beforeReveal.left - beforePin.right).toBeGreaterThanOrEqual(8);
      // The empty map now fits its viewport. Exercise scrolling by shrinking
      // the available height, as when a window is resized around the map.
      await page.setViewportSize({ width: 375, height: 425 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
        .toBeGreaterThan(0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(async () => (await measureControl(pin)).radius).toBeGreaterThanOrEqual(24);
      const [shortPin, shortReveal] = await Promise.all([
        measureControl(pin),
        measureControl(reveal),
      ]);
      const scroll = await page.evaluate(() => window.scrollY);
      await page.evaluate(() => window.scrollBy(0, 80));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scroll);
      expect(await measureControl(pin)).toEqual(shortPin);
      expect(await measureControl(reveal)).toEqual(shortReveal);
      await page.setViewportSize({ width: 375, height: 667 });

      await pin.tap();
      const picker = page.getByRole("dialog", { name: "Sätt ut nål", exact: true });
      await picker.getByRole("button", { name: "Avbryt", exact: true }).tap();
      await expect(picker).toHaveCount(0);
      await expect(pin).toBeFocused();
      await page.getByRole("button", { name: "Visa karta i helskärm", exact: true }).tap();
      await expect(
        page
          .getByRole("dialog", { name: "Karta", exact: true })
          .getByRole("button", { name: "Sätt ut nål", exact: true }),
      ).toBeVisible();
      await expect(reveal).toHaveCount(0);
    } finally {
      await browser.close();
    }
  });
}

for (const [width, height] of [
  [320, 568],
  [375, 667],
]) {
  test(
    "filter changes and blur keep map controls above Save position · " + width,
    async ({ page, context }) => {
      await page.setViewportSize({ width, height });
      await context.grantPermissions(["geolocation"]);
      await context.setGeolocation({ latitude: 59, longitude: 18, accuracy: 4 });
      await page.goto("/");

      const button = (name: string) => page.getByRole("button", { name, exact: true });

      await button("Save position").click();
      await button("Done").click();
      await expect(page.locator(".first-save-install summary")).toHaveText("Install Places");
      await expect(page.locator(".first-save-install details")).not.toHaveAttribute("open");
      await page
        .getByRole("dialog", { name: "Place details" })
        .getByRole("button", { name: "Close", exact: true })
        .click();
      await button("Map").click();
      const pin = page.locator(".map-drop-pin");
      await expect(pin).toBeVisible();
      await page.locator(".visit-filter").click();
      await page.locator(".filter-options select").nth(1).selectOption("want");
      await page.locator(".filter-actions .primary").click();
      const search = page.locator(".search-field input");
      await search.fill("Missing");
      await expect(search).toBeFocused();
      await search.blur();
      await expect
        .poll(async () => {
          const bar = await page.locator(".save-dock").boundingBox();
          const bounds = await measureControl(pin);
          const attribution = await page
            .locator(".library-map .leaflet-control-attribution")
            .boundingBox();

          return (
            !!bar &&
            !!attribution &&
            bounds.tappable &&
            bounds.bottom <= bar.y + 1 &&
            attribution.y + attribution.height <= bar.y + 1
          );
        })
        .toBe(true);
    },
  );
}
