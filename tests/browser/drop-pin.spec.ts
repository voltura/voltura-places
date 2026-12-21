import { devices, expect, mockMapTiles, test, webkit, type Page } from "./fixtures";
import type { Workspace } from "../../src/client/foundation/library-types";

const mapTab = (page: Page) => page.getByRole("button", { name: "Map", exact: true });

const dropPin = (page: Page) => page.getByRole("button", { name: "Drop pin", exact: true });

const picker = (page: Page) => page.getByRole("dialog", { name: "Drop pin", exact: true });

const editor = (page: Page) => page.getByRole("dialog", { name: "Add place", exact: true });

async function useSpot(page: Page) {
  await picker(page).getByRole("button", { name: "Use this spot", exact: true }).click();
  await expect(editor(page).getByRole("textbox", { name: "Name", exact: true })).toBeFocused();
}

async function nameAndSave(page: Page, name: string) {
  await editor(page).getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await editor(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(editor(page)).toHaveCount(0);
}

async function savedRecords(page: Page, key = "guest") {
  return page.evaluate(async (key) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("voltura-places");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const workspace = await new Promise<Workspace | undefined>((resolve, reject) => {
        const read = db.transaction("workspaces").objectStore("workspaces").get(key);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });

      return (
        workspace?.records.filter(
          (r) => !r.deleted && (r.kind === "place" || r.kind === "visit"),
        ) ?? []
      );
    } finally {
      db.close();
    }
  }, key);
}

test("a phone tap saves the chosen point near an existing location fix, without marking it visited", async ({
  page,
  context,
}) => {
  const fix = { latitude: 35, longitude: -100, accuracy: 8 };
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(fix);
  await page.goto("/");
  await mapTab(page).tap();
  await page.getByRole("button", { name: "Fullscreen map", exact: true }).tap();
  await dropPin(page).tap();
  const map = picker(page).locator(".places-map");
  const tile = map.locator(".leaflet-tile").first();
  await expect(tile).toHaveAttribute("src", /tile\.openstreetmap\.org/);
  const zoom = Number(new URL((await tile.getAttribute("src"))!).pathname.split("/")[1]);
  expect(zoom).toBeGreaterThan(10);
  const box = (await map.boundingBox())!;
  const offset = 64;
  await map.tap({
    position: { x: Math.round(box.width / 2) + offset, y: Math.round(box.height / 2) },
  });
  await useSpot(page);
  await expect(editor(page).getByRole("textbox", { name: "Name", exact: true })).toHaveValue("");
  expect(await savedRecords(page)).toHaveLength(0);
  await nameAndSave(page, "Tapped trailhead");
  await page.reload();
  const records = await savedRecords(page);
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({
    kind: "place",
    value: { name: "Tapped trailhead", accuracy: null },
  });
  if (records[0].kind !== "place") {
    throw new Error("Expected a saved place");
  }
  const degreesPerPixel = 360 / (256 * 2 ** zoom);
  expect(
    Math.abs(records[0].value.longitude - (fix.longitude + offset * degreesPerPixel)),
  ).toBeLessThan(2 * degreesPerPixel);
  expect(Math.abs(records[0].value.latitude - fix.latitude)).toBeLessThan(2 * degreesPerPixel);
});

test("the first offline pin starts in Sweden without requesting GPS and fullscreen cancellation preserves a filter", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    let requests = 0;
    Object.defineProperty(navigator, "permissions", {
      value: { query: async () => Object.assign(new EventTarget(), { state: "prompt" }) },
    });
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: () => requests++, watchPosition: () => ++requests },
    });
    Object.assign(window, { pinLocationRequests: () => requests });
  });
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await mapTab(page).click();
  await dropPin(page).click();
  await expect(picker(page).getByRole("status")).toContainText("Background map unavailable");
  await useSpot(page);
  await nameAndSave(page, "Offline meeting spot");
  const records = await savedRecords(page);
  expect(records).toHaveLength(1);
  const spot = records[0];
  if (spot.kind !== "place") {
    throw new Error("Expected a saved place");
  }
  expect(spot.value.latitude).toBeGreaterThan(60);
  expect(spot.value.latitude).toBeLessThan(65);
  expect(spot.value.longitude).toBeGreaterThan(14);
  expect(spot.value.longitude).toBeLessThan(20);
  const search = page.getByRole("textbox", { name: "Search places" });
  await search.fill("No match");
  await mapTab(page).click();
  await expect(page.getByText("No matching places", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Fullscreen map", exact: true }).click();
  await dropPin(page).press("Enter");
  await picker(page).locator(".places-map").press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(picker(page)).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Map", exact: true })).toBeVisible();
  await expect(dropPin(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("No match");
  expect(await savedRecords(page)).toEqual(records);
  expect(
    await page.evaluate(() =>
      (window as unknown as { pinLocationRequests: () => number }).pinLocationRequests(),
    ),
  ).toBe(0);
});

test("the Swedish iPhone fullscreen map stays open after naming and saving a pin", async ({
  baseURL,
}) => {
  const browser = await webkit.launch();
  try {
    const context = await browser.newContext({
      ...devices["iPhone 13"],
      baseURL,
      locale: "sv-SE",
      serviceWorkers: "block",
    });
    await mockMapTiles(context);
    await context.addInitScript(() => localStorage.setItem("places-account-choice", "done"));
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Karta", exact: true }).tap();
    await page.getByRole("button", { name: "Visa karta i helskärm" }).tap();
    const map = page.getByRole("dialog", { name: "Karta", exact: true });
    await map.getByRole("button", { name: "Sätt ut nål" }).tap();
    await page.getByRole("button", { name: "Använd den här platsen" }).tap();
    const form = page.getByRole("dialog", { name: "Lägg till plats" });
    await form.getByLabel("Namn", { exact: true }).fill("Mötesplats");
    await form.getByRole("button", { name: "Spara", exact: true }).tap();
    await expect(form).toHaveCount(0);
    await expect(map.locator('.places-map-pin[aria-label="Mötesplats"]')).toBeVisible();
    await expect(map.getByText("Sparad på enheten", { exact: true })).toBeVisible();
  } finally {
    await browser.close();
  }
});

test.describe("signed-in pin placement", () => {
  test.use({ serviceWorkers: "block" });

  test("a group pin belongs to its library and losing membership dismisses a second picker", async ({
    page,
  }) => {
    const account = "drop-pin-group-fixture";
    const group = {
      id: "10000000-0000-4000-8000-000000000001",
      name: "Walking group",
      ownerId: account,
      members: [],
      requests: [],
    };
    const accountState = { enabled: true, providers: {}, account: { id: account, methods: [] } };
    const groupKey = `family:${account}:${group.id}`;
    await page.addInitScript(
      (state) => localStorage.setItem("places-account", JSON.stringify(state)),
      accountState,
    );
    let member = true;
    await page.route("**/api/account", (route) => route.fulfill({ json: accountState }));
    await page.route("**/api/family", (route) =>
      route.fulfill({ json: { families: member ? [group] : [] } }),
    );
    await page.route("**/api/v1/sync", (route) => {
      if (route.request().method() !== "GET") {
        return route.abort();
      }
      const accountId = route.request().headers()["x-places-family"] ? groupKey : account;

      return route.fulfill({ json: { version: 1, accountId, records: [] } });
    });

    const switchLibrary = async (name: string) => {
      await page.locator(".save-destination").click();
      await page
        .getByRole("group", { name: "Choose group" })
        .getByRole("button", { name, exact: true })
        .click();
    };

    await page.goto("/");
    await mapTab(page).click();
    await dropPin(page).click();
    await useSpot(page);
    await nameAndSave(page, "Private meeting spot");
    await switchLibrary("Walking group");
    await expect(page.locator(".save-destination")).toHaveText("Save to Walking group");
    await mapTab(page).click();
    await dropPin(page).click();
    await useSpot(page);
    await nameAndSave(page, "Group meeting spot");
    await dropPin(page).click();
    await expect(picker(page).getByRole("button", { name: "Use this spot" })).toBeEnabled();
    member = false;
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(picker(page)).toHaveCount(0);
    await expect(editor(page)).toHaveCount(0);
    await expect(page.locator(".save-destination")).toHaveText("Save to Private places");
    const saved = await savedRecords(page, groupKey);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ kind: "place", value: { name: "Group meeting spot" } });
    const privateRecords = await savedRecords(page, account);
    expect(privateRecords).toHaveLength(1);
    expect(privateRecords[0]).toMatchObject({
      kind: "place",
      value: { name: "Private meeting spot" },
    });
    await switchLibrary("Walking group · Local copy");
    await mapTab(page).click();
    await expect(page.locator('.places-map-pin[aria-label="Group meeting spot"]')).toBeVisible();
    await expect(dropPin(page)).toHaveCount(0);
  });
});
