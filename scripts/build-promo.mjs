import { collectStatistics } from "./code-statistics.mjs";
import { renderStatistics } from "../site/statistics.mjs";
import { renderPromo } from "../site/page.mjs";
import { readFile, writeFile, mkdir, cp, rm, lstat, realpath } from "node:fs/promises";
import { resolve, relative } from "node:path";
import { createHash } from "node:crypto";
import { socialImage } from "./branding.mjs";
import { skins } from "../src/client/foundation/appearance.ts";
import { en, sv } from "../src/client/foundation/i18n.ts";

const themeScript = await readFile("site/theme.js", "utf8");
const statistics = await collectStatistics();
const content = JSON.parse(await readFile("site/content.json", "utf8"));
const output = resolve(".artifacts/promo");
await mkdir(resolve(".artifacts"), { recursive: true });
if (
  relative(process.cwd(), output) !== ".artifacts/promo" &&
  relative(process.cwd(), output) !== ".artifacts\\promo"
) {
  throw new Error("Unsafe promo build directory");
}
if (
  (await lstat(resolve(".artifacts"))).isSymbolicLink() ||
  (await realpath(resolve(".artifacts"))) !== resolve(".artifacts")
) {
  throw new Error("Linked artifact directory");
}
try {
  if ((await lstat(output)).isSymbolicLink()) {
    throw new Error("Linked promo output");
  }
} catch (error) {
  if (error.code !== "ENOENT") {
    throw error;
  }
}
await rm(output, { recursive: true, force: true });
const forest = await readFile("site/assets/forest.webp");
const forestName = `forest.${createHash("sha256").update(forest).digest("hex").slice(0, 16)}.webp`;
const contour = await readFile("src/client/terrain.svg");
const terrain = (await readFile("src/client/terrain.css", "utf8")).replaceAll(
  "./terrain.svg",
  "data:image/svg+xml;base64," + contour.toString("base64"),
);
const css = Buffer.from(
  terrain + "\n" + (await readFile("site/site.css", "utf8")).replaceAll("forest.webp", forestName),
);
const hash = createHash("sha256").update(css).digest("hex").slice(0, 16);
await mkdir(".artifacts/promo/assets", { recursive: true });
await mkdir(".artifacts/promo/sv", { recursive: true });
await writeFile(`.artifacts/promo/assets/${forestName}`, forest);
await writeFile(`.artifacts/promo/assets/site.${hash}.css`, css);
const usageScript = await readFile("site/usage.js");
const usageScriptName = `usage.${createHash("sha256").update(usageScript).digest("hex").slice(0, 16)}.js`;
await writeFile(`.artifacts/promo/assets/${usageScriptName}`, usageScript);
await cp("public/icon.svg", ".artifacts/promo/assets/icon.svg");
for (const [language, c] of Object.entries(content)) {
  const prefix = language === "sv" ? "../" : "./";
  const appUrl = `https://places.voltura.se/?lang=${language}`;
  const social = await socialImage(language);
  const socialName = `social-${language}.${createHash("sha256").update(social).digest("hex").slice(0, 16)}.png`;
  await writeFile(`.artifacts/promo/assets/${socialName}`, social);
  const pageUrl = `https://voltura.se/places/${language === "sv" ? "sv/" : ""}`;
  const imageUrl = `https://voltura.se/places/assets/${socialName}`;
  const imageAlt =
    language === "sv"
      ? "Voltura Places — spara en plats och hitta tillbaka"
      : "Voltura Places — save a place and find it again";
  const screenshot = await readFile(`site/assets/app-mobile${language === "sv" ? "-sv" : ""}.png`);
  const screenshotName = `app-${language}.${createHash("sha256").update(screenshot).digest("hex").slice(0, 16)}.png`;
  await writeFile(`.artifacts/promo/assets/${screenshotName}`, screenshot);
  const desktop = await readFile(`site/assets/app-desktop${language === "sv" ? "-sv" : ""}.png`);
  const desktopName = `desktop-${language}.${createHash("sha256").update(desktop).digest("hex").slice(0, 16)}.png`;
  await writeFile(`.artifacts/promo/assets/${desktopName}`, desktop);
  const labels = language === "sv" ? sv : en;
  const themeImages = [];
  for (const skin of skins) {
    const names = {};
    for (const mode of ["dark", "light"]) {
      const image = await readFile(`site/assets/themes/${language}-${skin}-${mode}.webp`);
      const name = `theme-${skin}-${language}-${mode}.${createHash("sha256").update(image).digest("hex").slice(0, 16)}.webp`;
      await writeFile(`.artifacts/promo/assets/${name}`, image);
      names[mode] = name;
    }
    themeImages.push({ darkName: names.dark, lightName: names.light, label: labels[skin] });
  }
  const tourImages = [];
  for (const view of ["gallery", "filters", "follow"]) {
    const bytes = await readFile(`site/assets/${view}-${language}.webp`);
    const name = `${view}-${language}.${createHash("sha256").update(bytes).digest("hex").slice(0, 16)}.webp`;
    await writeFile(`.artifacts/promo/assets/${name}`, bytes);
    tourImages.push(name);
  }
  const html = renderPromo({
    tourImages,
    forestName,
    language,
    c,
    prefix,
    appUrl,
    pageUrl,
    imageUrl,
    imageAlt,
    screenshotName,
    desktopName,
    themeImages,
    cssName: `site.${hash}.css`,
    themeScript,
  });
  await writeFile(`.artifacts/promo/${language === "sv" ? "sv/" : ""}index.html`, html);
  const statsTitle = language === "sv" ? "Statistik" : "Statistics";
  const statsHtml = renderPromo({
    language,
    c: {
      ...c,
      title: statsTitle,
      description:
        language === "sv"
          ? "Användning och koden bakom Places i siffror."
          : "Usage and the code behind Places, in numbers.",
    },
    prefix,
    appUrl,
    pageUrl: `${pageUrl}stats.html`,
    imageUrl,
    imageAlt,
    screenshotName,
    desktopName,
    cssName: `site.${hash}.css`,
    themeScript,
    mainHtml: renderStatistics(statistics, language),
    statistics: true,
    usageScriptName,
  });
  await writeFile(`.artifacts/promo/${language === "sv" ? "sv/" : ""}stats.html`, statsHtml);
}
console.log("Built isolated English/Swedish promotional pages.");
