import { test, expect } from "@playwright/test";

test("app loads and shows the three loan options", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /what type of loan/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /personal loan/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /home loan/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /business loan/i })).toBeVisible();
});

test("blocks progress when required personal details are missing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByText("Full name is required")).toBeVisible();
});

test("switches loan type and keeps the application responsive", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /business loan/i }).click();
  await expect(page.getByRole("button", { name: /business loan/i })).toHaveClass(/selected/);
});
