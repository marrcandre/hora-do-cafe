import { expect, test, type Page } from "@playwright/test";

const screenshotDir = "docs/qa/t4/screenshots";

async function openFreshApp(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function saveScreenshot(page: Page, filename: string): Promise<void> {
  await page.screenshot({ path: `${screenshotDir}/${filename}`, fullPage: true });
}

test("calculates custom values in all modes and restores them after reload", async ({
  page,
}) => {
  await openFreshApp(page);

  await page.getByRole("button", { name: "Água" }).click();
  await page.locator("#coffeeSelect").selectOption("custom");
  await page.locator("#coffee").fill("30");
  await page.locator("#ratioSelect").selectOption("custom");
  await page.locator("#ratio").fill("16,5");
  await expect(page.locator("#result")).toHaveText("495 ml");
  await saveScreenshot(page, "390x844-light-custom-values.png");

  await page.getByRole("button", { name: "Proporção" }).click();
  await page.locator("#waterSelect").selectOption("custom");
  await page.locator("#water").fill("495");
  await page.locator("#coffeeSelect").selectOption("custom");
  await page.locator("#coffee").fill("30");
  await expect(page.locator("#result")).toHaveText("1:16,5");

  await page.reload();
  await expect(page.locator("#result")).toHaveText("1:16,5");
});

test("cycles light, dark, and system themes and follows system preference", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openFreshApp(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.locator("#theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#theme").click();
  await expect(page.locator("#theme")).toHaveAccessibleName(
    "Usar tema claro (tema do sistema light)",
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const rawState = await page.evaluate(() => localStorage.getItem("horaDoCafe:v1"));
  expect(rawState).not.toBeNull();
  expect(JSON.parse(rawState ?? "{}").snapshot.settings.theme).toBe("system");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("runs timer and stopwatch independently, then stops the alarm", async ({ page }) => {
  await openFreshApp(page);
  await page.locator("#theme").click();
  await page.locator("#preset").selectOption("custom");
  await page.locator("#mins").fill("0");
  await page.locator("#secs").fill("3");
  await expect(page.locator("#countdown")).toHaveText("00:03");
  await page.locator("#timerStart").click();

  await page.getByRole("button", { name: "Cronômetro" }).click();
  await page.locator("#chronoStart").click();
  await expect(page.locator("#chronoStart")).toHaveAccessibleName("Pausar");
  await page.waitForTimeout(1_100);
  await expect(page.locator("#chrono")).not.toHaveText("00:00");
  await saveScreenshot(page, "390x844-dark-stopwatch-running.png");

  await page.getByRole("button", { name: "Timer" }).click();
  await expect(page.locator("#timerStart")).toHaveAccessibleName("Pausar");
  await expect(page.locator("#countdown")).not.toHaveText("00:03");
  await expect(page.locator("#chronoStart")).toHaveAttribute("aria-label", "Pausar");
  await saveScreenshot(page, "390x844-dark-timer-running.png");
  await page.waitForTimeout(2_200);

  await expect(page.locator("#alarmBar")).toBeVisible();
  const alarmContrast = await page.locator("#stopAlarm").evaluate((element) => {
    const parse = (color: string) => (color.match(/\d+/g) ?? []).slice(0, 3).map(Number);
    const luminance = (color: string) => {
      const channels = parse(color).map((value) => {
        const normalized = value / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
    };
    const style = getComputedStyle(element);
    const values = [luminance(style.color), luminance(style.backgroundColor)].sort(
      (a, b) => b - a,
    );
    return (values[0]! + 0.05) / (values[1]! + 0.05);
  });
  expect(alarmContrast).toBeGreaterThanOrEqual(4.5);
  const alarmButtonSize = await page.locator("#stopAlarm").evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  expect(alarmButtonSize.width).toBeGreaterThanOrEqual(44);
  expect(alarmButtonSize.height).toBeGreaterThanOrEqual(44);
  await page.locator("#theme").click();
  await page.locator("#theme").click();
  await saveScreenshot(page, "390x844-light-alarm-active.png");
  await page.locator("#stopAlarm").click();
  await expect(page.locator("#alarmBar")).toHaveCount(0);
  await expect(page.locator("#timerStart")).toHaveAccessibleName("Iniciar novamente");
});

test("synchronizes an active timer and propagates alarm stop across browser tabs", async ({
  page,
}) => {
  await openFreshApp(page);
  const secondTab = await page.context().newPage();
  await secondTab.goto("/");

  await page.locator("#preset").selectOption("custom");
  await page.locator("#mins").fill("0");
  await page.locator("#secs").fill("2");
  await expect(secondTab.locator("#countdown")).toHaveText("00:02");
  await page.locator("#timerStart").click();
  await expect(secondTab.locator("#timerStart")).toHaveAttribute("aria-label", "Pausar");

  await expect(page.locator("#alarmBar")).toBeVisible({ timeout: 5_000 });
  await expect(secondTab.locator("#alarmBar")).toBeVisible({ timeout: 5_000 });
  await secondTab.locator("#stopAlarm").click();
  await expect(page.locator("#alarmBar")).toHaveCount(0);
  await expect(secondTab.locator("#alarmBar")).toHaveCount(0);

  await secondTab.close();
});

test("matches the compact layout at the approved viewports in light and dark themes", async ({
  page,
}) => {
  const viewports = [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 412, height: 915 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: "light" });
      await openFreshApp(page);
      if (theme === "dark") await page.locator("#theme").click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const dimensions = await page.evaluate(() => ({
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(dimensions.scrollHeight).toBeLessThanOrEqual(dimensions.clientHeight + 1);
      expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);

      await saveScreenshot(page, `${viewport.width}x${viewport.height}-${theme}-normal.png`);
    }
  }
});

test("keeps keyboard focus visible and maintains accessible contrast and touch targets", async ({
  page,
}) => {
  await openFreshApp(page);
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveAttribute("id", "appMenu");
  const outlineStyle = await page
    .locator(":focus")
    .evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outlineStyle).not.toBe("none");

  const readAudit = () =>
    page.evaluate(() => {
      const parse = (color: string): [number, number, number] => {
        const match = color.match(/\d+/g);
        return match ? (match.slice(0, 3).map(Number) as [number, number, number]) : [0, 0, 0];
      };
      const luminance = (color: string) => {
        const channels = parse(color).map((value) => {
          const normalized = value / 255;
          return normalized <= 0.04045
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
        }) as [number, number, number];
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
      };
      const contrast = (foreground: string, background: string) => {
        const first = luminance(foreground);
        const second = luminance(background);
        const lighter = Math.max(first, second);
        const darker = Math.min(first, second);
        return (lighter + 0.05) / (darker + 0.05);
      };
      const body = getComputedStyle(document.body);
      const button = document.querySelector("#modes button.active") as HTMLElement;
      const buttonStyle = getComputedStyle(button);
      const result = document.querySelector(".result") as HTMLElement;
      const resultSmall = getComputedStyle(result.querySelector("small")!);
      const resultValue = getComputedStyle(result.querySelector("strong")!);
      const resultStyle = getComputedStyle(result);
      const footer = getComputedStyle(document.querySelector(".app-footer")!);
      const focused = getComputedStyle(document.activeElement!);
      const activeTargets = [...document.querySelectorAll("button, select, input")]
        .filter((element) => (element as HTMLElement).offsetParent !== null)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        });
      return {
        bodyContrast: contrast(body.color, body.backgroundColor),
        activeButtonContrast: contrast(buttonStyle.color, buttonStyle.backgroundColor),
        resultLabelContrast: contrast(resultSmall.color, resultStyle.backgroundColor),
        resultValueContrast: contrast(resultValue.color, resultStyle.backgroundColor),
        footerContrast: contrast(footer.color, body.backgroundColor),
        focusIndicatorContrast: contrast(focused.outlineColor, focused.backgroundColor),
        activeTargets,
      };
    });
  const lightAudit = await readAudit();
  await page.locator("#theme").click();
  const darkAudit = await readAudit();
  for (const audit of [lightAudit, darkAudit]) {
    expect(audit.bodyContrast).toBeGreaterThanOrEqual(4.5);
    expect(audit.activeButtonContrast).toBeGreaterThanOrEqual(4.5);
    expect(audit.resultLabelContrast).toBeGreaterThanOrEqual(4.5);
    expect(audit.resultValueContrast).toBeGreaterThanOrEqual(4.5);
    expect(audit.footerContrast).toBeGreaterThanOrEqual(4.5);
    expect(audit.focusIndicatorContrast).toBeGreaterThanOrEqual(3);
    expect(
      audit.activeTargets.every((target) => target.width >= 44 && target.height >= 44),
    ).toBe(true);
  }

  await page.keyboard.press("Tab");
  await expect(page.locator("#modes button").nth(0)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#modes button").nth(1)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#modes button").nth(2)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#waterSelect")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator("#waterSelect")).toHaveValue("600");
  await expect(page.locator("#result")).toHaveText("40 g");
});
