import { expect, test, type Page } from "@playwright/test";

const screenshotDir = "docs/qa/t5/screenshots";

async function openFreshApp(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function installPwaNoticeDismissal(page: Page): Promise<void> {
  await page.addLocatorHandler(page.locator(".pwa-notice"), async (notice) => {
    await notice.getByRole("button", { name: /^(Fechar aviso|Entendi)$/ }).click();
  });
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
  await installPwaNoticeDismissal(page);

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
  await expect(page.getByRole("link", { name: "Repositório" })).toHaveAttribute(
    "href",
    "https://github.com/marrcandre/hora-do-cafe",
  );
  await expect(page.getByRole("link", { name: "Versões" })).toHaveAttribute(
    "href",
    "https://github.com/marrcandre/hora-do-cafe/releases",
  );
  await expect(page.getByRole("link", { name: "Relatar problema" })).toHaveAttribute(
    "href",
    "https://github.com/marrcandre/hora-do-cafe/issues",
  );
  await expect(page.locator("#shareApp")).toBeVisible();
  await expect(page.locator(".published-link")).toHaveAttribute(
    "href",
    "https://hora-do-cafe-app.vercel.app",
  );
  await expect(page.getByText("O repositório público ainda não está disponível.")).toHaveCount(
    0,
  );
  await page.screenshot({ path: `${screenshotDir}/390x844-light-about.png`, fullPage: true });

  await page.locator("#backFromAbout").click();
  await page.locator("#backToApp").click();
  await expect(page.locator("#chronoStart")).toHaveAccessibleName("Pausar");
});

test("moves and restores keyboard focus between the main view and auxiliary screens", async ({
  page,
}) => {
  await openFreshApp(page);
  await page.keyboard.press("Tab");
  await expect(page.locator("#appMenu")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.locator("#openSettings")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#settingsTitle")).toBeFocused();
  const titleOutline = await page.locator("#settingsTitle").evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(titleOutline).toEqual({ style: "solid", width: "3px" });

  await page.locator("#settingsAbout").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#aboutTitle")).toBeFocused();

  await page.locator("#backFromAbout").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#settingsAbout")).toBeFocused();

  await page.locator("#backToApp").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#appMenu")).toBeFocused();
});

test("keeps auxiliary eyebrow labels at WCAG AA contrast in the dark theme", async ({
  page,
}) => {
  await openFreshApp(page);
  await page.locator("#theme").click();
  await page.locator("#appMenu").click();
  await page.locator("#openSettings").click();
  await expect(page.locator("#settingsView .eyebrow")).toBeVisible();
  const contrastForEyebrow = () =>
    page.locator(".aux-heading .eyebrow").evaluate((element) => {
      const channels = (color: string): [number, number, number] => {
        const values = color
          .match(/[\d.]+/g)
          ?.slice(0, 3)
          .map(Number) ?? [0, 0, 0];
        const [red, green, blue] = values.map((value) => {
          const normalized = value / 255;
          return normalized <= 0.04045
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
        }) as [number, number, number];
        return [red, green, blue];
      };
      const luminance = (color: string) => {
        const [red, green, blue] = channels(color);
        return red * 0.2126 + green * 0.7152 + blue * 0.0722;
      };
      const foreground = luminance(getComputedStyle(element).color);
      const background = luminance(getComputedStyle(document.body).backgroundColor);
      return (
        (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
      );
    });

  expect(await contrastForEyebrow()).toBeGreaterThanOrEqual(4.5);
  await page.locator("#settingsAbout").click();
  await expect(page.locator("#aboutView .eyebrow")).toBeVisible();
  expect(await contrastForEyebrow()).toBeGreaterThanOrEqual(4.5);
});
