import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const screenshotDir = "docs/qa/t7/screenshots";
const serviceWorkerPath = resolve(process.cwd(), "dist/sw.js");

test.afterEach(async ({ page }) => {
  if (page.isClosed()) return;
  await page.context().setOffline(false);
  await page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
  });
});

test("serves PWA metadata, local icons, and app shell after the first offline-ready load", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Hora do Café — Seu café, na medida certa.",
  );
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "pt_BR");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://hora-do-cafe-app.vercel.app/",
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://hora-do-cafe-app.vercel.app/",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://hora-do-cafe-app.vercel.app/og-image.png",
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://hora-do-cafe-app.vercel.app/og-image.png",
  );

  const manifestPath = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(manifestPath).toBe("/manifest.webmanifest");
  const manifestResponse = await page.request.get(manifestPath!);
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({
    name: "Hora do Café",
    short_name: "Hora do Café",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
  });
  expect(manifest.icons).toHaveLength(3);
  for (const icon of manifest.icons as { src: string }[]) {
    expect((await page.request.get(icon.src)).ok()).toBe(true);
  }

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
  try {
    await page.reload();
    await expect(page.getByRole("heading", { name: "Hora do Café" })).toBeVisible();
    await expect(page.locator("#result")).toContainText("33 g");
    await page.screenshot({
      path: `${screenshotDir}/390x844-offline-ready.png`,
      fullPage: true,
    });
  } finally {
    await page.context().setOffline(false);
  }
});

test("holds a waiting service worker update until the timer is reset", async ({ page }) => {
  const originalServiceWorker = await readFile(serviceWorkerPath, "utf8");
  try {
    await page.goto("/");
    await expect(page.locator(".pwa-notice")).toContainText(
      "O aplicativo está pronto para uso offline",
      { timeout: 10_000 },
    );
    await page.getByRole("button", { name: "Entendi" }).click();
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
      timeout: 10_000,
    });

    await page.locator("#preset").selectOption("custom");
    await page.locator("#mins").fill("5");
    await page.locator("#secs").fill("0");
    await page.locator("#timerStart").click();
    await expect(page.locator("#timerStart")).toHaveAttribute("aria-label", "Pausar");

    await writeFile(
      serviceWorkerPath,
      `${originalServiceWorker}\n/* Playwright update fixture */\n`,
    );
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration?.update();
    });
    await page.waitForFunction(
      async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
      null,
      { timeout: 30_000 },
    );
    await expect(page.locator(".pwa-notice")).toContainText(
      "Ela aguardará o fim do timer, cronômetro e alarme",
    );
    await expect(page.getByRole("button", { name: "Atualizar agora" })).toHaveCount(0);
    await page.screenshot({
      path: `${screenshotDir}/390x844-update-waiting-for-timer.png`,
      fullPage: true,
    });

    await page.getByRole("button", { name: "Fechar aviso" }).click();
    await expect(page.locator(".pwa-notice")).toHaveCount(0);
    await page.locator("#timerReset").click();
    const updateButton = page.getByRole("button", { name: "Atualizar agora" });
    await expect(updateButton).toBeEnabled();
    await page.screenshot({
      path: `${screenshotDir}/390x844-update-ready.png`,
      fullPage: true,
    });
    const pageReloaded = page.waitForEvent("load", { timeout: 10_000 });
    await updateButton.click();
    await pageReloaded;
    await expect(page.getByRole("heading", { name: "Hora do Café" })).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(async () => !(await navigator.serviceWorker.getRegistration())?.waiting),
      )
      .toBe(true);
    const readyNotice = page.locator(".pwa-notice");
    if (await readyNotice.isVisible()) {
      await expect(readyNotice).not.toContainText("Uma atualização está pronta para instalar");
    }
  } finally {
    await writeFile(serviceWorkerPath, originalServiceWorker);
  }
});
