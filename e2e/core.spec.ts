import { expect, test, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_EMAIL ?? "test@local.dev";
const PASSWORD = process.env.E2E_PASSWORD ?? "foobarbazz";

async function signIn(page: Page) {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: /use a password instead/i }).click();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await page.waitForURL("**/discover");
}

async function openAriaChat(page: Page) {
  await page.goto("/persona/bfed5885-3b18-4361-9c89-16d10cda1eee");
  await page.getByRole("button", { name: /start chatting with aria/i }).click();
  await page.waitForURL(/\/chat\//);
}

const SSE_OK =
  `data: ${JSON.stringify({ t: "meta", remaining: 23, personaName: "Aria" })}\n\n` +
  `data: ${JSON.stringify({ t: "delta", text: "Hey. Long day?" })}\n\n` +
  `data: ${JSON.stringify({ t: "done", messageId: "e2e-msg", remaining: 22 })}\n\n`;

test.describe("core flows", () => {
  test("unauthenticated visitors are sent to sign-in", async ({ page }) => {
    await page.goto("/discover");
    await page.waitForURL("**/auth/sign-in");
    await expect(page.getByRole("heading", { name: /welcome in/i })).toBeVisible();
  });

  test("password sign-in lands on Discover with the catalog", async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole("heading", { name: "Discover" })).toBeVisible();
    await expect(page.getByText("Maya", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("AI", { exact: true }).first()).toBeVisible();
  });

  test("search and category filters", async ({ page }) => {
    await signIn(page);
    await page.goto("/discover?q=witty");
    await expect(page.getByText("Aria", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Maya", { exact: false })).toHaveCount(0);
    await page.goto("/discover?cat=cozy");
    await expect(page.getByText("Maya", { exact: false }).first()).toBeVisible();
  });

  test("chat streams a reply (SSE intercepted — no model call)", async ({ page }) => {
    await signIn(page);
    await page.route("**/api/chat/*/messages", (route) =>
      route.fulfill({ status: 200, headers: { "content-type": "text/event-stream; charset=utf-8" }, body: SSE_OK }),
    );
    await openAriaChat(page);
    await page.getByLabel(/message aria/i).fill("hey, rough one");
    await page.getByRole("button", { name: /send message/i }).click();
    await expect(page.getByText("Hey. Long day?")).toBeVisible();
    await expect(page.getByText("hey, rough one")).toBeVisible();
  });

  test("free limit: locked teasers + upgrade bar (no model call)", async ({ page }) => {
    await signIn(page);
    await page.route("**/api/chat/*/messages", (route) =>
      route.fulfill({
        status: 402,
        contentType: "application/json",
        body: JSON.stringify({
          error: "limit_reached",
          teasers: [
            { id: "t1", text: "Wait — before you go. There's something I wanted to tell you.", type: "text" },
            { id: "t2", text: "sent a photo", type: "photo" },
          ],
        }),
      }),
    );
    await openAriaChat(page);
    await page.getByLabel(/message aria/i).fill("one more?");
    await page.getByRole("button", { name: /send message/i }).click();

    await expect(page.getByLabel("Locked message").first()).toBeVisible();
    await expect(page.getByText(/messages? waiting/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /see plans/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "Unlock" }).first()).toBeVisible();
  });

  test("photo attach sends an image message (upload mocked)", async ({ page }) => {
    await signIn(page);
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    await page.route("**/api/upload/image", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ url: "data:image/png;base64," + png.toString("base64") }) }),
    );
    await page.route("**/api/chat/*/messages", (route) =>
      route.fulfill({ status: 200, headers: { "content-type": "text/event-stream; charset=utf-8" }, body: SSE_OK }),
    );
    await openAriaChat(page);
    await page.setInputFiles('input[type="file"]', { name: "pic.png", mimeType: "image/png", buffer: png });
    await expect(page.getByAltText("Photo you sent")).toBeVisible();
    await expect(page.getByText("Hey. Long day?")).toBeVisible();
  });

  test("burst replies arrive as separate bubbles (part events)", async ({ page }) => {
    await signIn(page);
    const body =
      `data: ${JSON.stringify({ t: "meta", remaining: 23, personaName: "Aria" })}\n\n` +
      `data: ${JSON.stringify({ t: "part", index: 0 })}\n\n` +
      `data: ${JSON.stringify({ t: "delta", text: "hey. rough one huh" })}\n\n` +
      `data: ${JSON.stringify({ t: "part", index: 1 })}\n\n` +
      `data: ${JSON.stringify({ t: "delta", text: "tell me the worst part" })}\n\n` +
      `data: ${JSON.stringify({ t: "done", messageId: "e2e-2", remaining: 22 })}\n\n`;
    await page.route("**/api/chat/*/messages", (route) =>
      route.fulfill({ status: 200, headers: { "content-type": "text/event-stream; charset=utf-8" }, body }),
    );
    await openAriaChat(page);
    await page.getByLabel(/message aria/i).fill("long day");
    await page.getByRole("button", { name: /send message/i }).click();
    await expect(page.getByText("hey. rough one huh")).toBeVisible();
    await expect(page.getByText("tell me the worst part")).toBeVisible();
  });

  test("memory editor: add, pin and delete", async ({ page }) => {
    await signIn(page);
    await openAriaChat(page);
    const chatUrl = page.url();
    await page.goto(chatUrl.replace(/\/chat\/(.+)$/, "/chat/$1/memory"));
    await expect(page.getByRole("heading", { name: /what aria remembers/i })).toBeVisible();

    const fact = `E2E fact ${Date.now()}`;
    await page.getByLabel(/something she should remember/i).fill(fact);
    await page.getByRole("button", { name: /add/i }).click();
    await expect(page.getByText(fact)).toBeVisible();

    const row = page.locator("li", { hasText: fact });
    await row.getByRole("button", { name: /pin memory/i }).click();
    await expect(row.getByRole("button", { name: /unpin memory/i })).toBeVisible();

    page.once("dialog", (d) => d.accept());
    await row.getByRole("button", { name: /delete memory/i }).click();
    await expect(page.getByText(fact)).toHaveCount(0);
  });

  test("report dialog sends a report", async ({ page }) => {
    await signIn(page);
    await openAriaChat(page);
    await page.getByLabel("More actions").click();
    await page.getByRole("button", { name: /report conversation/i }).click();
    await expect(page.getByRole("heading", { name: /report aria/i })).toBeVisible();
    await page.getByLabel("Reason").selectOption("other");
    await page.getByRole("button", { name: /send report/i }).click();
    await expect(page.getByText(/report sent/i)).toBeVisible();
  });

  test("paywall shows the current plan", async ({ page }) => {
    await signIn(page);
    await page.goto("/upgrade");
    await expect(page.getByText(/you.re on premium/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /manage subscription/i })).toBeVisible();
  });
});
