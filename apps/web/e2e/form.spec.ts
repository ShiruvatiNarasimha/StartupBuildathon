import { createServer, type Server } from "node:http";
import { expect, test, type Page } from "@playwright/test";

// The Next server under test posts to this mock (see playwright.config.ts → webServer.env).
const MOCK_PORT = Number(process.env.MOCK_WEBHOOK_PORT ?? 4555);
const received: unknown[] = [];

// One mock server on a fixed port: run this file's tests one at a time.
test.describe.configure({ mode: "serial" });
let mock: Server;

test.beforeAll(async () => {
  mock = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      received.push(JSON.parse(body || "null"));
      res.writeHead(204).end();
    });
  });
  await new Promise<void>((resolve) => mock.listen(MOCK_PORT, "127.0.0.1", resolve));
});

test.afterAll(async () => {
  await new Promise<void>((resolve) => mock.close(() => resolve()));
});

// Each test gets its own client address, so the per-IP rate limit never couples tests.
let ipCounter = 10;
test.beforeEach(async ({ context }) => {
  ipCounter += 1;
  await context.setExtraHTTPHeaders({ "X-Forwarded-For": `203.0.113.${ipCounter}` });
});

async function openForm(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#get-report");
}

async function fill(page: Page, values: { email: string; url: string; category?: string }) {
  await page.getByLabel("Work email").fill(values.email);
  await page.getByLabel("Product or docs URL").fill(values.url);
  if (values.category) await page.getByLabel("Category", { exact: true }).selectOption(values.category);
}

test("valid submission reaches the webhook and shows the success state", async ({ page }) => {
  await openForm(page);
  await fill(page, { email: "dev@example.com", url: "https://docs.example.com", category: "Auth" });
  await page.getByRole("button", { name: "Get my free Agent Report" }).click();
  await expect(page.getByText("Report queued.")).toBeVisible();
  await expect(page.getByText("We'll email you within [REPORT_SLA].")).toBeVisible();
  expect(received).toContainEqual(
    expect.objectContaining({ email: "dev@example.com", url: "https://docs.example.com", category: "Auth" }),
  );
});

test("invalid fields show inline errors, are announced, and keep what was typed", async ({ page }) => {
  await openForm(page);
  await fill(page, { email: "not-an-email", url: "docs.example.com" });
  await page.getByRole("button", { name: "Get my free Agent Report" }).click();

  const email = page.getByLabel("Work email");
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
  await expect(email).toHaveValue("not-an-email");
  await expect(page.getByText("Enter a work email, like you@company.com.")).toBeVisible();
  await expect(page.getByText("Enter your product or docs URL, starting with https://.")).toBeVisible();
  await expect(page.getByText("Choose a category.")).toBeVisible();
  await expect(page.locator("[aria-live='polite']").filter({ hasText: "Check the highlighted fields." })).toBeVisible();
  await expect(email).toHaveAttribute("aria-describedby", "report-email-error");
});

test("the honeypot silently drops bot submissions", async ({ page }) => {
  await openForm(page);
  const before = received.length;
  await fill(page, { email: "bot@example.com", url: "https://bot.example.com", category: "Other" });
  await page.locator("#report-website").fill("https://spam.example");
  await page.getByRole("button", { name: "Get my free Agent Report" }).click();
  await expect(page.getByText("Report queued.")).toBeVisible();
  expect(received.length).toBe(before);
});

test("rate limiting kicks in after five requests from one address", async ({ page }) => {
  // Six full page loads and submissions; give it room when the suite runs in parallel.
  test.setTimeout(120_000);
  await openForm(page);
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    // A hash-only navigation would keep the success card, so reload for a fresh form.
    if (attempt > 1) await page.reload();
    await fill(page, { email: `limit${attempt}@example.com`, url: "https://limit.example.com", category: "Other" });
    await page.getByRole("button", { name: "Get my free Agent Report" }).click();
    if (attempt <= 5) await expect(page.getByText("Report queued.")).toBeVisible();
  }
  await expect(page.getByText("Too many requests from your network. Try again in a few minutes.")).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the form still submits and shows the result", async ({ page }) => {
    await openForm(page);
    await fill(page, { email: "nojs@example.com", url: "https://nojs.example.com", category: "Observability" });
    await page.getByRole("button", { name: "Get my free Agent Report" }).click();
    await expect(page.getByText("Report queued.")).toBeVisible();
    expect(received).toContainEqual(expect.objectContaining({ email: "nojs@example.com" }));
  });
});
