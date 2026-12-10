import { expect, test, type Page } from "@playwright/test";

const screenshotDir = "docs/qa/t5/screenshots";

async function openFreshApp(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

test("persists settings, confirms restoration without stopping a count, and opens About", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openFreshApp(page);

  await page.getByRole("button", { name: "Cronômetro" }).click();
  await page.locator("#chronoStart").click();
  await page.locator("#appMenu").click();
  await page.locator("#openSettings").click();
  await expect(page.locator("#settingsView h1")).toHaveText("Configurações");

  await page.locator("#themeChoice").selectOption("dark");
  await page.locator("#defaultRatio").fill("16.5");
  await page.locator("#defaultRatio").press("Tab");
  await page.locator("#defaultTimerMinutes").fill("2");
  await page.locator("#defaultTimerMinutes").press("Tab");
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem("horaDoCafe:v1") ?? "{}").snapshot),
    )
    .toMatchObject({
      settings: { theme: "dark", defaultRatio: 16.5, defaultTimerDurationMs: 120_000 },
    });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.locator("#restoreDefaults").click();
  await expect(page.locator("#confirmRestoreDefaults")).toBeVisible();
  await expect(page.locator("#themeChoice")).toHaveValue("dark");
  await page.locator("#cancelRestoreDefaults").click();
  await expect(page.locator("#themeChoice")).toHaveValue("dark");

  await page.locator("#restoreDefaults").click();
  await page.locator("#confirmRestoreDefaults").click();
  await expect(page.locator("#themeChoice")).toHaveValue("light");
  await expect(page.getByRole("status")).toContainText(
    "contagens e o alarme em andamento foram mantidos",
  );
  await page.screenshot({
    path: `${screenshotDir}/390x844-light-settings.png`,
    fullPage: true,
  });

  await page.locator("#settingsAbout").click();
  await expect(page.locator("#aboutView h1")).toHaveText("Hora do Café");
  await expect(page.locator("img.pix-qr")).toHaveAttribute("src", /^data:image\/png;base64,/);
  await expect(
    page.getByText("O repositório público ainda não está disponível."),
  ).toBeVisible();
  await expect(page.locator("#shareApp")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(
    "O endereço público desta aplicação ainda não está confirmado",
  );
  await page.screenshot({ path: `${screenshotDir}/390x844-light-about.png`, fullPage: true });

  await page.locator("#backFromAbout").click();
  await page.locator("#backToApp").click();
  await expect(page.locator("#chronoStart")).toHaveAccessibleName("Pausar");
});
