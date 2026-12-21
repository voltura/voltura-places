import { test, expect } from "./fixtures";
import { messages } from "../../src/client/foundation/i18n";

test("the first visit to the sample works offline after installing Places", async ({
  page,
  context,
}) => {
  const t = messages("sv");
  await page.goto("/?lang=sv");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page
    .locator(".empty-state")
    .getByRole("link", { name: t("exploreExamples") })
    .click();

  await page.getByRole("button", { name: t("galleryView"), exact: true }).click();
  const images = page.locator(".photo-gallery img");
  await expect(images).toHaveCount(8);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => (element as HTMLImageElement).decode());
  }

  await page.locator(".card-main").nth(1).click();
  await page
    .locator(".example-details")
    .getByRole("button", { name: t("followRoute") })
    .click();
  await expect(page.locator(".follow-route-status")).toContainText(t("examplePosition"));
  await expect(page.locator(".follow-route-view .route-line").first()).toBeVisible();

  await page.reload();
  await expect(page.locator(".field-rows img")).toHaveCount(8);
  await page.locator(".example-exit").click();
  await expect(page.locator(".empty-state")).toBeVisible();
  await expect(page.locator(".place-card")).toHaveCount(0);
});
