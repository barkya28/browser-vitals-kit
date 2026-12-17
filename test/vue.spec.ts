import { test, expect } from "@playwright/test";
test("Vue composable observes lifecycle changes", async ({ page }) => {
  await page.goto("/examples/vue.html");
  await expect(page.locator("main")).toHaveText("Page status: visible");
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await expect(page.locator("main")).toHaveText("Page status: suspended");
});
