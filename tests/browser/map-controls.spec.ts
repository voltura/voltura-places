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
        expect(control.height).toBeGreaterThanOrEqual(48);
        expect(control.radius).toBeGreaterThanOrEqual(control.height / 2);
        expect(control.tappable).toBe(true);
      }
      expect(beforePin.height).toBeCloseTo(beforeReveal.height, 0);
      expect(beforePin.top).toBeCloseTo(beforeReveal.top, 0);
      expect(beforePin.bottom).toBeCloseTo(beforeReveal.bottom, 0);
      expect(beforeReveal.left - beforePin.right).toBeGreaterThanOrEqual(8);
      const scroll = await page.evaluate(() => window.scrollY);
      await page.evaluate(() => window.scrollBy(0, 80));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scroll);
      expect(await measureControl(pin)).toEqual(beforePin);
      expect(await measureControl(reveal)).toEqual(beforeReveal);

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
