import { chromium, webkit } from "playwright";
import { mkdir, writeFile, copyFile } from "node:fs/promises";
import sharp from "sharp";
import { skins } from "../src/client/foundation/appearance.ts";
import { messages } from "../src/client/foundation/i18n.ts";
import { previewOrigin, previewIdentity, previewIdentityPath } from "./preview-config.mjs";

// Explicitly run after starting the shared Vite preview. A fresh Playwright
// profile and the in-memory sample page keep real libraries out of captures.
const identity = await (await fetch(previewOrigin + previewIdentityPath)).json();
if (identity.workspace !== previewIdentity.workspace) {
  throw new Error("Wrong preview checkout");
}
const stage = ".artifacts/promo-capture";
await mkdir(stage + "/themes", { recursive: true });
const files = [];

const record = async (name, bytes) => {
  await writeFile(stage + "/" + name, bytes);
  files.push(name);
};

const open = async (page, language, theme = "dark", skin = "forest") => {
  await page.goto(
    previewOrigin + "/review/?" + new URLSearchParams({ locale: language, skin, theme }),
  );
  await page.locator(".field-rows img").nth(3).waitFor();
  // Exclude the development-only notice, never a product control.
  await page.addStyleTag({
    content:
      "#sample{display:none!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}",
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll(".row-thumbnail img")].map((image) => image.decode()),
    );
    window.scrollTo(0, 0);
  });
};

const shot = async (page) =>
  page.screenshot({ animations: "disabled", type: "png", timeout: 15000 });

const webp = async (page) =>
  sharp(await shot(page))
    .webp({ quality: 89, effort: 4, smartSubsample: true })
    .toBuffer();

async function tiles(page, selector) {
  await page
    .locator(selector + " .leaflet-tile-loaded")
    .first()
    .waitFor();
  await page.waitForFunction((selector) => {
    const images = [...document.querySelectorAll(selector + " .leaflet-tile")];

    return images.length > 1 && images.every((img) => img.complete && img.naturalWidth > 0);
  }, selector);
  await page
    .locator(selector + " .leaflet-control-attribution a")
    .first()
    .waitFor();
  // Leaflet adds new fade-in tiles while applying its final fit.
  await page.waitForTimeout(700);
  if (await page.locator(selector + " .map-warning").count()) {
    throw new Error("Missing map background");
  }
}

const main = async () => {
  const browser = await chromium.launch();
  try {
    for (const language of ["en", "sv"]) {
      const t = messages(language);
      const suffix = language === "sv" ? "-sv" : "";
      const context = await browser.newContext({
        locale: language,
        viewport: { width: 390, height: 844 },
        serviceWorkers: "block",
        permissions: ["geolocation"],
        geolocation: { latitude: 59.296396, longitude: 18.165464, accuracy: 7 },
      });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);

      const button = (key) => page.getByRole("button", { name: t(key), exact: true });

      await open(page, language);
      await record("app-mobile" + suffix + ".png", await shot(page));
      await button("galleryView").click();
      await page.locator(".photo-gallery img").nth(3).waitFor();
      await page.locator(".photo-gallery img").evaluateAll(async (images) => {
        await Promise.all(images.map((image) => image.decode()));
        await Promise.all(
          images.flatMap((image) => image.getAnimations().map((animation) => animation.finished)),
        );
      });
      await record("gallery-" + language + ".webp", await webp(page));
      await button("listView").click();
      await button("visitFilter").click();
      await page.locator(".filter-options").waitFor();
      await page.locator(".filter-options select").nth(3).selectOption({ index: 1 });
      await page.locator(".radius-picker select").selectOption("5000");
      await record("filters-" + language + ".webp", await webp(page));
      await page.keyboard.press("Escape");
      await page.locator(".field-rows .card-main").nth(1).click();
      await button("followRoute").click();
      await page.locator(".progress-stats").waitFor();
      await button("followShowRoute").click();
      await tiles(page, ".follow-route-map");
      await record("follow-" + language + ".webp", await webp(page));
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 1366, height: 850 });
      await button("splitView").click();
      await page.locator(".library-map .places-map").waitFor();
      await page.locator(".field-rows .card-main").nth(1).click();
      await page.locator(".library-map .route-line").waitFor();
      await page.locator(".map-selection img").waitFor();
      await tiles(page, ".library-map");
      await record("app-desktop" + suffix + ".png", await shot(page));
      await context.close();
      console.log("Captured app UI in " + language);
    }
  } finally {
    await browser.close();
  }
};

const themes = async () => {
  const browser = await webkit.launch();
  try {
    for (const language of ["en", "sv"]) {
      const context = await browser.newContext({
        viewport: { width: 402, height: 874 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        locale: language,
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      for (const skin of skins) {
        for (const mode of ["dark", "light"]) {
          await open(page, language, mode, skin);
          await page.locator('html[data-skin="' + skin + '"][data-theme="' + mode + '"]').waitFor();
          const bytes = await webp(page);
          const { width, height } = await sharp(bytes).metadata();
          if (width !== 1206 || height !== 2622) {
            throw new Error("Unexpected theme dimensions");
          }
          await record("themes/" + language + "-" + skin + "-" + mode + ".webp", bytes);
        }
      }
      await context.close();
      console.log("Captured both modes of all ten themes in " + language);
    }
  } finally {
    await browser.close();
  }
};

if (!process.argv.includes("--themes-only")) {
  await main();
}
if (!process.argv.includes("--app-only")) {
  await themes();
}
for (const name of files) {
  await copyFile(stage + "/" + name, "site/assets/" + name);
}
console.log("Refreshed " + files.length + " screenshots.");
