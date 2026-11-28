import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

const OUT = "/tmp/opencode/shots";
const EMAIL = process.env.E2E_EMAIL ?? "test@local.dev";
const PASSWORD = process.env.E2E_PASSWORD ?? "foobarbazz";

async function signIn(page: Page) {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: /use a password instead/i }).click();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await page.waitForURL("**/discover");
  await expect(page.getByText("Maya", { exact: false }).first()).toBeVisible();
}

test("capture screens", async ({ page }) => {
  fs.mkdirSync(OUT, { recursive: true });

  await page.goto("/auth/sign-in");
  await page.screenshot({ path: `${OUT}/01-signin-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${OUT}/01-signin-mobile.png` });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await page.screenshot({ path: `${OUT}/02-discover-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${OUT}/02-discover-mobile.png` });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/persona/bfed5885-3b18-4361-9c89-16d10cda1eee");
  await page.screenshot({ path: `${OUT}/03-persona-desktop.png` });

  await page.route("**/api/chat/*/messages", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream; charset=utf-8" },
      body:
        `data: ${JSON.stringify({ t: "meta", remaining: 23, personaName: "Aria" })}\n\n` +
        `data: ${JSON.stringify({ t: "delta", text: "Rough day? Sit down. Tell me the worst part first." })}\n\n` +
        `data: ${JSON.stringify({ t: "done", messageId: "e2e", remaining: 22 })}\n\n`,
    }),
  );
  await page.getByRole("button", { name: /start chatting with aria/i }).click();
  await page.waitForURL(/\/chat\//);
  await page.getByLabel(/message aria/i).fill("work was brutal today");
  await page.getByRole("button", { name: /send message/i }).click();
  await page.getByText(/rough day\? sit down/i).waitFor();
  await page.screenshot({ path: `${OUT}/04-chat-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${OUT}/04-chat-mobile.png` });

  // locked teaser state
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.unroute("**/api/chat/*/messages");
  await page.route("**/api/chat/*/messages", (route) =>
    route.fulfill({
      status: 402,
      contentType: "application/json",
      body: JSON.stringify({
        error: "limit_reached",
        teasers: [
          { id: "s1", text: "Wait — before you go. There's something I wanted to tell you.", type: "text" },
          { id: "s2", text: "sent a photo", type: "photo" },
        ],
      }),
    }),
  );
  await page.getByLabel(/message aria/i).fill("one more?");
  await page.getByRole("button", { name: /send message/i }).click();
  await page.getByLabel("Locked message").first().waitFor();
  await page.screenshot({ path: `${OUT}/05-chat-locked-desktop.png` });

  await page.goto("/upgrade");
  await page.screenshot({ path: `${OUT}/06-upgrade-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${OUT}/06-upgrade-mobile.png` });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/chats");
  await page.screenshot({ path: `${OUT}/07-chats-desktop.png` });
  await page.goto("/settings");
  await page.screenshot({ path: `${OUT}/08-settings-desktop.png` });
});
