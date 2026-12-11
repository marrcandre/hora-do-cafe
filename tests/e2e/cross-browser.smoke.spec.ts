import { expect, test } from "@playwright/test";

test("loads the calculator, changes modes, and applies the dark theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Hora do Café" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  await page.getByRole("button", { name: "Água" }).click();
  await page.locator("#coffeeSelect").selectOption("custom");
  await page.locator("#coffee").fill("30");
  await page.locator("#ratioSelect").selectOption("custom");
  await page.locator("#ratio").fill("16,5");
  await expect(page.locator("#result")).toHaveText("495 ml");

  await page.locator("#theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
