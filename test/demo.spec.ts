import { test, expect } from "@playwright/test";
test("live clock stops and starts a new session", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#visible")).toHaveText(/[1-9].*s/);
  await page.getByRole("button", { name: "Stop tracking" }).click();
  await expect(page.locator("#phase")).toHaveText("stopped");
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.locator("#events li")).toHaveCount(1);
  await expect(page.locator("#phase")).toHaveText("visible");
});
test("simulated persisted transitions suspend and restore once", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#phase")).toHaveText("visible");
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await expect(page.locator("#phase")).toHaveText("suspended");
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect(page.locator("#restores")).toHaveText("1");
});
test("background transition updates the log", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#phase")).toHaveText("visible");
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("#events li").first()).toContainText(
    "visibility → hidden",
  );
});
