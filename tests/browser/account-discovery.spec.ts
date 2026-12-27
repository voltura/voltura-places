import { test, expect, type Page } from "./fixtures";

test.use({ serviceWorkers: "block", isMobile: false, hasTouch: false });

async function accountFixture(
  page: Page,
  initial: "guest" | "linked" | "existing" = "guest",
  content = true,
) {
  const accountId = "fixture-account";
  const first = "11111111-1111-4111-8111-111111111111";
  const second = "22222222-2222-4222-8222-222222222222";
  let signedIn = initial === "existing";
  let linked = initial === "linked";
  const actions: object[] = [];
  const returns: (string | null)[] = [];

  const state = () => ({
    enabled: true,
    providers: { email: true, google: true, chatgpt: true },
    account: signedIn
      ? {
          id: accountId,
          methods: [
            { provider: "email", label: "test@example.invalid" },
            ...(linked ? [{ provider: "chatgpt", label: "Fixture" }] : []),
          ],
        }
      : null,
  });

  await page.route("**/api/account", (route) => route.fulfill({ json: state() }));
  await page.route("**/api/account/link", async (route) => {
    actions.push({
      link: route.request().postDataJSON().provider,
      account: route.request().headers()["x-places-account"],
    });
    await route.fulfill({ json: { ok: true } });
  });
  await page.route("**/signin-with-chatgpt**", async (route) => {
    const next = new URL(route.request().url()).searchParams.get("return_to");
    returns.push(next);
    await route.fulfill({ status: 302, headers: { location: next ?? "/" } });
  });
  await page.route("**/api/account/connect", async (route) => {
    const body = route.request().postDataJSON();
    actions.push(body);
    if (!linked && body.existingOnly) {
      await route.fulfill({ json: { needsRegistration: true } });

      return;
    }
    linked = body.provider === "chatgpt";
    signedIn = true;
    await route.fulfill({ json: state() });
  });
  await page.route("**/api/family", (route) =>
    route.fulfill({
      json: {
        families: [first, second].map((id, i) => ({
          id,
          name: i ? "Weekend hikes" : "Family walks",
          ownerId: accountId,
          members: [{ id: accountId, label: "Fixture" }],
          requests: [],
        })),
      },
    }),
  );
  await page.route("**/api/family?counts=1", (route) =>
    route.fulfill({
      json: {
        libraries: [
          { familyId: null, places: 0, routes: 0 },
          { familyId: first, places: content ? 11 : 0, routes: content ? 1 : 0 },
          { familyId: second, places: content ? 3 : 0, routes: 0 },
        ],
      },
    }),
  );
  await page.route("**/api/v1/sync", (route) => {
    const group = route.request().headers()["x-places-family"];

    return route.fulfill({
      json: {
        version: 1,
        accountId: group ? "family:" + accountId + ":" + group : accountId,
        records: [],
      },
    });
  });
  await page.goto("/");

  return { actions, returns };
}

const signIn = async (page: Page) => {
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Sign in with ChatGPT", exact: true }).click();
};

test("a new ChatGPT identity can return to an existing account without creating one", async ({
  page,
}) => {
  const { actions, returns } = await accountFixture(page);
  await signIn(page);
  await page.getByRole("button", { name: "Sign in to my account" }).click();
  await expect(page.getByLabel("Email address", { exact: true })).toBeVisible();
  expect(returns).toEqual(["/?account=chatgpt"]);
  expect(actions).toEqual([{ provider: "chatgpt", linking: false, existingOnly: true }]);
  expect(new URL(page.url()).searchParams.has("account")).toBe(false);
});

test("creating a Places account with ChatGPT requires a separate choice", async ({ page }) => {
  const { actions } = await accountFixture(page);
  await signIn(page);
  await page.getByRole("button", { name: "Create a new account" }).click();
  await expect(page.getByRole("button", { name: "Account & sync", exact: true })).toBeVisible();
  expect(actions).toEqual([
    { provider: "chatgpt", linking: false, existingOnly: true },
    { provider: "chatgpt", linking: false },
  ]);
});

test("linking ChatGPT starts in the signed-in account and uses a separate return", async ({
  page,
}) => {
  const { actions, returns } = await accountFixture(page, "existing");
  await page.getByRole("button", { name: "Account & sync", exact: true }).click();
  await page.getByText("Sign-in methods", { exact: true }).click();
  await page.getByRole("button", { name: "Link ChatGPT", exact: true }).click();
  await expect.poll(() => actions.length).toBe(2);
  expect(returns).toEqual(["/?account=chatgpt-link"]);
  expect(actions).toEqual([
    { link: "chatgpt", account: "fixture-account" },
    { provider: "chatgpt", linking: true },
  ]);
  await page.getByRole("button", { name: "Account & sync", exact: true }).click();
  await page.getByText("Sign-in methods", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Link ChatGPT", exact: true })).toHaveCount(0);
});

for (const width of [1366, 390, 320]) {
  test(
    "returning ChatGPT user sees shared counts without changing destination at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 855 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await accountFixture(page, "linked");
      await signIn(page);
      const trigger = page.locator(".library-selector-label");
      await expect(trigger).toHaveAttribute("data-highlight", "true");
      await expect(trigger).toContainText("Private places");
      await expect(page.getByText("No private places yet", { exact: true })).toBeVisible();
      await expect(trigger.locator(".library-totals b")).toHaveText(["0", "0"]);
      const halo = await trigger.locator(".library-chevron").evaluate((el) => {
        const ring = getComputedStyle(el, "::after");
        const box = el.getBoundingClientRect();
        const arrow = el.querySelector("svg")!.getBoundingClientRect();

        return {
          name: ring.animationName,
          x:
            box.x +
            (box.width + parseFloat(ring.left) - parseFloat(ring.right)) / 2 -
            arrow.x -
            arrow.width / 2,
          y:
            box.y +
            (box.height + parseFloat(ring.top) - parseFloat(ring.bottom)) / 2 -
            arrow.y -
            arrow.height / 2,
        };
      });
      expect(halo).toEqual({ name: "library-pulse", x: 0, y: 0 });
      const height = await trigger.evaluate((el) => el.clientHeight);
      await trigger.click();
      await expect(trigger).not.toHaveAttribute("data-highlight", "true");
      expect(await trigger.evaluate((el) => el.clientHeight)).toBe(height);
      const rows = page.locator(".library-choice");
      await expect(rows).toHaveCount(3);
      await expect(rows.nth(1)).toHaveAccessibleName("Family walks");
      await expect(rows.nth(1)).toHaveAccessibleDescription("11 places · 1 route");
      await expect(rows.nth(2)).toHaveAccessibleDescription("3 places · 0 routes");
      await expect(rows.locator("b")).toHaveText(["0", "0", "11", "1", "3", "0"]);
      const right = await rows
        .locator(".library-totals")
        .evaluateAll((nodes) => nodes.map((el) => el.getBoundingClientRect().right));
      expect(Math.max(...right) - Math.min(...right)).toBeLessThan(1);
      expect(
        await rows.evaluateAll((nodes) =>
          nodes.every((el) => el.scrollWidth <= el.clientWidth + 1),
        ),
      ).toBe(true);
      await rows.nth(2).click();
      await expect(page.locator(".save-destination")).toHaveText("Save to Weekend hikes");
      await page.locator(".save-destination").press("ArrowUp");
      await expect(page.locator(".save-destination")).toHaveAttribute(
        "aria-controls",
        "library-options",
      );
      await expect(trigger).not.toHaveAttribute("aria-controls", /.+/);
      await page.locator(".library-choice").first().click();
      await expect(trigger).not.toHaveAttribute("data-highlight", "true");
    },
  );
}

test("no pulse if all groups are empty", async ({ page }) => {
  await accountFixture(page, "existing", false);
  await expect(page.locator("#account-sync-status")).toHaveText("Synced");
  await expect(page.getByText("No places saved yet", { exact: true })).toBeVisible();
  await expect(page.locator(".library-selector-label")).not.toHaveAttribute(
    "data-highlight",
    "true",
  );
});

test("email and code use themed hints and validation instead of browser balloons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await accountFixture(page);
  let requests = 0;
  await page.route("**/api/auth/**", (route) => {
    requests++;

    return route.fulfill({ json: { ok: true } });
  });
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const email = page.getByLabel("Email address", { exact: true });
  const form = page.locator(".account-panel form");
  const submit = form.locator('button[type="submit"]');
  const tip = page.locator(".app-tooltip");
  const error = form.getByRole("alert");
  await expect(form).toHaveJSProperty("noValidate", true);
  await email.hover();
  await expect(tip).toContainText("six-digit code");
  const theme = await tip.evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(theme).toContain("linear-gradient");
  await email.fill("oops");
  await submit.click();
  await expect(error).toContainText("valid email address");
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(error).toHaveCSS("background-image", theme);
  expect(requests).toBe(0);
  await email.fill("fixture@example.com");
  await submit.click();
  const code = page.getByLabel("Six-digit code", { exact: true });
  await expect(code).toBeFocused();
  await expect(code).toHaveAccessibleDescription(/six digits/);
  await code.hover();
  await expect(tip).toContainText("six digits");
  await code.fill("123");
  await submit.click();
  await expect(error).toContainText("all six digits");
  await expect(code).toBeFocused();
  expect(requests).toBe(1);
  await code.evaluate((input) => {
    const data = new DataTransfer();
    data.setData("text", "123 456");
    input.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  });
  await expect(code).toHaveValue("123456");
  await expect(error).toHaveCount(0);
});

test("a pending logout completes before a callback, and focus cannot replace the return read", async ({
  page,
}) => {
  const sequence: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem("places-pending-logout", "fixture-account");
  });
  await page.route("**/api/account/sign-out", (route) => {
    sequence.push("logout");

    return route.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/account/connect", (route) => {
    sequence.push("connect");

    return route.fulfill({ json: { needsRegistration: true } });
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/account", async (route) => {
    sequence.push("read");
    await gate;
    await route.fulfill({
      json: { enabled: true, providers: { chatgpt: true, email: true }, account: null },
    });
  });
  await page.goto("/?account=chatgpt");
  await expect.poll(() => sequence).toEqual(["logout", "connect", "read"]);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  release();
  await expect(page.getByRole("button", { name: "Sign in to my account" })).toBeVisible();
  expect(sequence).toEqual(["logout", "connect", "read"]);
});

test("a link conflict survives an initial account change", async ({ page }) => {
  await page.route("**/api/account/connect", (route) =>
    route.fulfill({ status: 409, json: { error: "conflict" } }),
  );
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        enabled: true,
        providers: { email: true, chatgpt: true },
        account: {
          id: "fixture-account",
          methods: [{ provider: "email", label: "test@example.invalid" }],
        },
      },
    }),
  );
  await page.route("**/api/family", (route) => route.fulfill({ json: { families: [] } }));
  await page.route("**/api/v1/sync", (route) =>
    route.fulfill({ json: { version: 1, accountId: "fixture-account", records: [] } }),
  );
  await page.goto("/?account=chatgpt-link");
  await expect(
    page.getByText("This ChatGPT login is already linked to another Places account.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Account & sync", exact: true })).toBeVisible();
});

test("a transient failure while opening the menu preserves previously seen counts", async ({
  page,
}) => {
  await accountFixture(page, "existing");
  const trigger = page.locator(".library-selector-label");
  await expect(trigger).toHaveAttribute("data-highlight", "true");
  let failures = 0;
  await page.route("**/api/family?counts=1", (route) => {
    failures++;

    return route.fulfill({ status: 503, json: { error: "temporary" } });
  });
  await trigger.click();
  await expect.poll(() => failures).toBe(1);
  const rows = page.locator(".library-choice");
  await expect(rows.nth(1)).toHaveAccessibleDescription("11 places · 1 route");
  await page.keyboard.press("Escape");
  await expect.poll(() => failures).toBeGreaterThan(1);
  await expect(page.getByText("No private places yet", { exact: true })).toBeVisible();
  await trigger.click();
  await expect(rows.nth(1)).toHaveAccessibleDescription("11 places · 1 route");
});

test("recovery after a failed discovery can reveal shared routes without opening the menu", async ({
  page,
}) => {
  await accountFixture(page);
  let reads = 0;
  await page.route("**/api/family?counts=1", (route) => {
    reads++;
    if (reads === 1) {
      return route.fulfill({ status: 503, json: { error: "temporary" } });
    }

    return route.fulfill({
      json: {
        libraries: [
          { familyId: null, places: 0, routes: 0 },
          { familyId: "11111111-1111-4111-8111-111111111111", places: 0, routes: 1 },
          { familyId: "22222222-2222-4222-8222-222222222222", places: 0, routes: 0 },
        ],
      },
    });
  });
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        enabled: true,
        providers: { email: true },
        account: { id: "fixture-account", methods: [] },
      },
    }),
  );
  await page.reload();
  await expect(page.locator(".library-selector-label")).toHaveAttribute("data-highlight", "true", {
    timeout: 8000,
  });
  expect(reads).toBe(2);
});
