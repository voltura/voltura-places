import { test, expect } from "./fixtures";
import { messages } from "../../src/client/foundation/i18n";

test.use({ serviceWorkers: "block" });

test.describe("desktop pointers", () => {
  test.use({ hasTouch: false, isMobile: false, viewport: { width: 1180, height: 850 } });
  for (const lang of ["en", "sv"] as const) {
    test(
      "desktop save options explain both actions and share one trigger · " + lang,
      async ({ page }) => {
        const t = messages(lang);
        await page.goto("/?lang=" + lang);
        const button = page.getByRole("button", { name: t("saveOptions"), exact: true });
        const hint = page.getByRole("tooltip", { name: t("saveOptionsHint"), exact: true });
        const choices = page.getByRole("group", { name: t("saveOptions"), exact: true });
        await expect(button).toHaveAccessibleDescription(t("saveOptionsHint"));
        await expect(button).not.toHaveAttribute("title");
        const glyphs = button.locator("svg");
        await expect(glyphs).toHaveCount(3);
        await button.hover();
        await expect(hint).toBeVisible();
        await expect(hint).toHaveCSS("background-image", /linear-gradient/);
        await page.keyboard.press("Escape");
        await expect(hint).toBeHidden();
        for (const icon of await glyphs.all()) {
          await expect(icon).toBeVisible();
          const bounds = (await icon.boundingBox())!;
          await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
          await expect(choices).toBeVisible();
          await expect(choices.getByRole("button")).toHaveText([
            t("addWithDetails"),
            t("trackRoute"),
          ]);
          await expect(hint).toBeHidden();
          await page.keyboard.press("Escape");
          await expect(choices).toBeHidden();
          await expect(button).toBeFocused();
        }
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect(button).toBeFocused();
        await expect(hint).toBeVisible();
        await page.keyboard.press("ArrowDown");
        await expect(choices.getByRole("button").first()).toBeFocused();
        await expect(hint).toBeHidden();
      },
    );
  }

  test("Settings links have the themed gradient and switch explanations use body text", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    const settings = page.locator(".preferences-panel");
    const help = settings.locator(".gps-setting:visible small");
    await expect(help).toHaveCount(2);
    for (const text of await help.all()) {
      await expect(text).toHaveCSS("font-size", "15px");
    }
    const links = settings.getByRole("link");
    await expect(links).toHaveCount(3);
    for (const link of await links.all()) {
      await link.hover();
      await expect
        .poll(() => link.evaluate((el) => getComputedStyle(el, "::before").opacity))
        .toBe("1");
      expect(
        await link.evaluate((el) => getComputedStyle(el, "::before").backgroundImage),
      ).toContain("linear-gradient");
    }
    await page.mouse.move(0, 0);
    await links.last().focus();
    await page.keyboard.press("Shift+Tab");
    await expect(links.nth(1)).toBeFocused();
    await expect
      .poll(() => links.nth(1).evaluate((el) => getComputedStyle(el, "::before").opacity))
      .toBe("1");
    await links.first().click();
    await expect(page.locator(".example-header")).toBeVisible();
  });
});

test("touch opens the menu directly and Gallery reflows on one line", async ({ page }) => {
  await page.goto("/");
  await page.locator(".save-options-trigger").tap();
  await expect(page.locator(".save-options")).toBeVisible();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.goto("/?sample=1&lang=en");
  const bar = page.locator(".library-view-switch");
  const label = bar.locator(".gallery-toggle .view-label");
  await page.setViewportSize({ width: 700, height: 820 });
  await expect(label).toBeVisible();
  await page.setViewportSize({ width: 320, height: 820 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expect(label).toBeHidden();
  await expect(bar.locator(".gallery-toggle")).toHaveAccessibleName("Gallery");
  expect(await bar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(2);
  await page.evaluate(() => (document.documentElement.style.fontSize = "100%"));
  await page.setViewportSize({ width: 700, height: 820 });
  await expect(label).toBeVisible();
});
