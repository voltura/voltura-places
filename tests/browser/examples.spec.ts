import { test, expect } from "./fixtures";
import { messages } from "../../src/client/foundation/i18n";

test.use({ serviceWorkers: "block" });

for (const lang of ["en", "sv"] as const) {
  test(`Sample overview, Gallery and simulated route stay separate from the library · ${lang}`, async ({
    page,
  }) => {
    const t = messages(lang);
    const apiCalls: string[] = [];

    const button = (name: string) => page.getByRole("button", { name, exact: true });

    await page.addInitScript(() => {
      if (new URLSearchParams(location.search).get("sample") !== "1") {
        return;
      }
      const calls: string[] = [];
      Object.assign(window, { exampleCalls: calls });
      Object.defineProperty(navigator, "geolocation", {
        value: {
          getCurrentPosition() {
            calls.push("position");
          },
          watchPosition() {
            calls.push("watch");

            return 1;
          },
          clearWatch() {},
        },
      });
      const open = indexedDB.open.bind(indexedDB);
      indexedDB.open = (...args: Parameters<typeof open>) => {
        calls.push("database");

        return open(...args);
      };
    });
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (
        url.pathname.startsWith("/api/") &&
        new URL(page.url()).searchParams.get("sample") === "1"
      ) {
        apiCalls.push(url.pathname);
      }
    });
    await page.setViewportSize({ width: lang === "sv" ? 320 : 390, height: 744 });
    await page.goto("/?lang=" + lang);
    const search = page.getByRole("textbox", { name: t("findFirstPlace"), exact: true });
    await expect(search).toHaveAttribute("placeholder", t("findFirstPlace"));
    await page
      .locator(".empty-state")
      .getByRole("link", { name: t("exploreExamples") })
      .click();
    await expect(page.getByRole("heading", { name: t("exampleLibrary") })).toBeVisible();
    await expect(page.locator(".field-rows img")).toHaveCount(8);
    await button(t("galleryView")).click();
    const images = page.locator(".photo-gallery img");
    await expect(images).toHaveCount(8);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(300);
    }
    expect(
      await images.evaluateAll(
        (nodes) => new Set(nodes.map((image) => (image as HTMLImageElement).src)).size,
      ),
    ).toBe(8);
    await page.locator(".card-main").nth(1).click();
    const details = page.locator(".example-details");
    await details.getByRole("combobox", { name: t("myVisitStatus") }).selectOption("want");
    await details.getByRole("button", { name: t("followRoute") }).click();
    await expect(page.locator(".follow-route-status")).toContainText(t("examplePosition"));
    await expect(page.locator(".progress-stats")).toContainText(t("progressLeft"));
    await expect(page.locator(".follow-route-view .route-marker").first()).toHaveAttribute(
      "role",
      "img",
    );
    await expect(page.locator('.follow-route-view .route-marker[tabindex="0"]')).toHaveCount(0);
    await page
      .locator(".follow-route-view")
      .getByRole("button", { name: t("close"), exact: true })
      .click();
    await details.getByRole("button", { name: t("close"), exact: true }).click();
    await button(t("listView")).click();
    await button(t("visitFilter")).click();
    const options = page.locator(".filter-options");
    await options.locator("select").nth(0).selectOption("routes");
    await options.locator("select").nth(1).selectOption("want");
    await options.locator("select").nth(2).selectOption("with");
    await options
      .locator("select")
      .nth(3)
      .selectOption(lang === "sv" ? "Helgturer" : "Weekends");
    await options.locator(".radius-picker select").selectOption("5000");
    await options.getByRole("checkbox").check();
    await button(t("showResults")).click();
    await expect(page.locator(".compact-rows .place-card")).toHaveCount(1);
    await page.locator(".card-maps").click();
    await expect(page.locator(".library-map .route-line").first()).toBeVisible();
    for (const [label, key] of [
      [t("routeStartMarker"), "Enter"],
      [t("routeEndMarker"), "Space"],
    ]) {
      const marker = page
        .locator(".route-marker")
        .and(page.getByRole("button", { name: new RegExp("^" + label) }));
      await marker.press(key);
      await expect(page.locator(".map-selection")).toBeVisible();
      await expect(
        page
          .locator(".map-selection")
          .getByRole("button", { name: t("quickDetails"), exact: true }),
      ).toBeFocused();
      await page.locator(".dismiss-selection").click();
    }
    await expect(page.getByRole("button", { name: t("manual") })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      await page.evaluate(() => (window as unknown as { exampleCalls: string[] }).exampleCalls),
    ).toEqual([]);
    expect(apiCalls).toEqual([]);
    await page.reload();
    await page.locator(".card-main").nth(1).click();
    await expect(details.getByRole("combobox")).toHaveValue("visited");
    await details.getByRole("button", { name: t("close"), exact: true }).click();
    await page.locator(".example-exit").click();
    await expect(search).toBeVisible();
    await expect(page.locator(".place-card")).toHaveCount(0);
  });
}

for (const lang of ["en", "sv"] as const) {
  test(
    "Map keeps the edited sample visible after an active filter stops matching · " + lang,
    async ({ page }) => {
      const t = messages(lang);
      const cafe = lang === "sv" ? "Trädgårdskaféet" : "Garden café";
      await page.goto("/?sample=1&lang=" + lang);
      await page.locator(".visit-filter").click();
      await page.locator(".filter-options select").nth(1).selectOption("want");
      await page.locator(".filter-actions .primary").click();
      await page.locator(".card-main").filter({ hasText: cafe }).click();
      const sheet = page.locator(".example-details");
      await sheet.getByRole("combobox").selectOption("visited");
      await sheet.getByRole("button", { name: t("exampleShowMap") }).click();
      await expect(page.getByRole("button", { name: cafe, exact: true })).toBeVisible();
      await expect(page.locator(".active-filter")).toHaveCount(0);
      await page.locator(".example-exit").click();
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("textbox", { name: t("findFirstPlace") })).toBeVisible();
    },
  );
}
test("a visitor leaving a linked sample keeps an existing language preference", async ({
  page,
}) => {
  await page.goto("/?lang=en");
  await expect(page.getByRole("textbox", { name: messages("en")("findFirstPlace") })).toBeVisible();
  await page.goto("/?sample=1&lang=sv");
  await expect(page.locator("html")).toHaveAttribute("lang", "sv");
  await page.locator(".example-exit").click();
  await expect(page.getByRole("textbox", { name: messages("en")("findFirstPlace") })).toBeVisible();
});
