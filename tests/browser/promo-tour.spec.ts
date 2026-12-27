import { test, expect } from "./fixtures";

for (const lang of ["en", "sv"] as const) {
  const path = "http://127.0.0.1:5175/places/" + (lang === "sv" ? "sv/" : "");
  test(
    "promo tour updates both preview and zoom and keeps review links local · " + lang,
    async ({ page }) => {
      await page.setViewportSize({ width: lang === "sv" ? 320 : 1366, height: 850 });
      await page.goto(path);
      const cta = page.locator(".sample-link");
      await expect(cta).toHaveAttribute(
        "href",
        "http://127.0.0.1:5173/?lang=" + lang + "&sample=1",
      );
      const tour = page.locator(".tour-phone");
      const choices = page.locator(".tour-choice");
      const viewer = page.locator(".image-viewer");
      await tour.evaluate((el) =>
        Object.defineProperty(el.querySelector("img"), "animate", { value: undefined }),
      );
      await expect(choices).toHaveCount(3);
      for (const [index, name] of ["gallery", "filters", "follow"].entries()) {
        const choice = choices.nth(index);
        await choice.click();
        await expect(choice).toHaveAttribute("aria-current", "true");
        const alt = (await choice.getAttribute("data-description"))!;
        const src = (await choice.getAttribute("href"))!;
        expect(src).toContain(name + "-" + lang + ".");
        await expect(tour.locator("img")).toHaveAttribute("alt", alt);
        await expect(page.locator("[data-tour-description]")).toHaveText(alt);
        await expect(tour).toHaveJSProperty("href", new URL(src, path).href);
        await tour.click();
        await expect(viewer).toBeVisible();
        await expect(viewer.locator("img")).toHaveAttribute("alt", alt);
        await expect
          .poll(() =>
            viewer
              .locator("img")
              .evaluate((el) => [
                (el as HTMLImageElement).naturalWidth,
                (el as HTMLImageElement).naturalHeight,
              ]),
          )
          .toEqual([390, 844]);
        await page.keyboard.press("Escape");
        await expect(viewer).toBeHidden();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
  );

  test.describe("static links · " + lang, () => {
    test.use({ javaScriptEnabled: false });
    test("all three illustrated examples work without scripting", async ({ page }) => {
      await page.goto(path);
      const links = page.locator(".tour-choice");
      await expect(links).toHaveCount(3);
      for (const link of await links.all()) {
        const href = (await link.getAttribute("href"))!;
        const response = await page.request.get(new URL(href, path).href);
        expect(response.ok()).toBe(true);
        expect(response.headers()["content-type"]).toContain("image/webp");
      }
    });
  });
}
