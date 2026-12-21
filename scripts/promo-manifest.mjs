import { readdir, readFile, lstat } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { skins } from "../src/client/foundation/appearance.ts";

export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

const fieldAsset =
  /^places\/assets\/(?:forest|(?:gallery|filters|follow)-(?:en|sv))\.[a-f0-9]{16}\.webp$/;
const themeAsset = new RegExp(
  `^places/assets/theme-(?:${skins.join("|")})-(?:en|sv)-(?:dark|light)\\.[a-f0-9]{16}\\.webp$`,
);

export async function verifyPromoPayload(
  entry,
  request = fetch,
  pause = (ms) => new Promise((done) => setTimeout(done, ms)),
) {
  const path = assertDestination(entry.path);
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await request(`https://voltura.se/${path}`, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (response.ok) {
      if (digest(Buffer.from(await response.arrayBuffer())) !== entry.sha256) {
        throw new Error(`HTTPS payload hash mismatch for ${path}`);
      }

      return;
    }
    await response.body?.cancel();
    if (![429, 503].includes(response.status) || attempt === 3) {
      throw new Error(`HTTPS verification returned ${response.status} for ${path}`);
    }
    const header = response.headers.get("Retry-After");
    const advised =
      header && /^\d+$/.test(header)
        ? Number(header) * 1000
        : Date.parse(header ?? "") - Date.now();
    if (advised > 60000) {
      throw new Error(
        `HTTPS verification for ${path} requires a later retry (HTTP ${response.status})`,
      );
    }
    await pause(Math.max(2000 * 2 ** attempt, Number.isFinite(advised) ? advised : 0));
  }
}

export function assertDestination(path) {
  if (
    typeof path !== "string" ||
    (!/^places\/(?:(?:index|stats)\.html|sv\/(?:index|stats)\.html|assets\/(?:site\.[a-f0-9]{16}\.css|usage\.[a-f0-9]{16}\.js|(?:app|desktop|social)-(?:en|sv)\.[a-f0-9]{16}\.png|icon\.svg))$/.test(
      path,
    ) &&
      !themeAsset.test(path) &&
      !fieldAsset.test(path))
  ) {
    throw new Error("Destination outside isolated Places allowlist.");
  }

  return path;
}

export async function promoManifest(base = resolve(".artifacts/promo")) {
  const entries = [];
  const slots = new Set();
  if (!(await lstat(base)).isDirectory()) {
    throw new Error("Invalid promo root");
  }

  async function collect(dir = "") {
    for (const e of await readdir(resolve(base, dir), { withFileTypes: true })) {
      const relative = dir ? `${dir}/${e.name}` : e.name;
      const full = resolve(base, relative);
      const s = await lstat(full);
      if (s.isSymbolicLink()) {
        throw new Error("Linked promo path");
      }
      if (s.isDirectory()) {
        await collect(relative);
      } else if (s.isFile()) {
        const path = assertDestination(`places/${relative}`);
        const bytes = await readFile(full);
        const slot = path.replace(/\.[a-f0-9]{16}\./, ".");
        if (slots.has(slot)) {
          throw new Error("Duplicate promo asset variant");
        }
        slots.add(slot);
        const hash = path.match(/\.([a-f0-9]{16})\./)?.[1];
        const sha256 = digest(bytes);
        if (hash && !sha256.startsWith(hash)) {
          throw new Error("Content-addressed promo asset mismatch");
        }
        entries.push({ path, source: full, sha256, size: bytes.length });
      } else {
        throw new Error("Unexpected promo file type");
      }
    }
  }

  await collect();
  const themeSlots = skins.flatMap((skin) =>
    ["en", "sv"].flatMap((language) =>
      ["dark", "light"].map((mode) => `places/assets/theme-${skin}-${language}-${mode}.webp`),
    ),
  );
  const requiredSlots = [
    ...themeSlots,
    "places/assets/forest.webp",
    "places/assets/icon.svg",
    "places/assets/site.css",
    "places/assets/usage.js",
    ...["", "sv/"].flatMap((prefix) =>
      ["index.html", "stats.html"].map((file) => "places/" + prefix + file),
    ),
    ...["en", "sv"].flatMap((lang) => [
      ...["gallery", "filters", "follow"].map((view) => `places/assets/${view}-${lang}.webp`),
      ...["app", "desktop", "social"].map((view) => `places/assets/${view}-${lang}.png`),
    ]),
  ];
  if (entries.length !== requiredSlots.length || requiredSlots.some((slot) => !slots.has(slot))) {
    throw new Error(
      "Expected the complete Places promo payload, including both localized appearances per theme.",
    );
  }

  return entries.sort(
    (a, b) =>
      Number(a.path.endsWith("index.html")) - Number(b.path.endsWith("index.html")) ||
      a.path.localeCompare(b.path),
  );
}

export function rollbackPayload(item, current) {
  const currentHash = current === null ? null : digest(current);
  if (currentHash !== item.sha256 && currentHash !== item.previousHash) {
    throw new Error("Rollback would overwrite unrelated content.");
  }
  const bytes = typeof item.previous === "string" ? Buffer.from(item.previous, "base64") : null;
  if ((bytes === null ? null : digest(bytes)) !== item.previousHash) {
    throw new Error("Backup hash mismatch; no rollback files written.");
  }

  return { changed: currentHash !== item.previousHash, bytes };
}
