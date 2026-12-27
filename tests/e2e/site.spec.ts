import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "./fixtures.ts";
import { TEMPLATES } from "./pages.ts";

for (const path of TEMPLATES) {
  test(`${path} renders with its styles, without errors or sideways scrolling`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("font-family", /IBM Plex Sans/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("images far below the screen are requested only when the visitor gets close", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => requested.push(new URL(request.url()).pathname));
  await page.goto("/platform/", { waitUntil: "networkidle" });
  const isBand = (path: string): boolean => path.includes("switchboard");
  expect(requested.filter(isBand)).toEqual([]);
  const band = page.locator(".band.closing img");
  await band.scrollIntoViewIfNeeded();
  await expect.poll(() => band.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect(requested.filter(isBand)).toHaveLength(1);
});

test("product videos load their poster and file on demand", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => requested.push(new URL(request.url()).pathname));
  await page.goto("/platform/", { waitUntil: "networkidle" });
  expect(requested.filter((path) => path.includes("/advisor"))).toEqual([]);

  const video = page.locator("#advisor video");
  await video.scrollIntoViewIfNeeded();
  await expect(video).toHaveAttribute("poster", /advisor-poster/);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(false);

  const button = page.locator("#advisor [data-vt]");
  await expect(button).toHaveAttribute("aria-label", "Pause video");
  await button.click();
  await expect(button).toHaveAttribute("aria-label", "Play video");
  expect(await video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(true);
});

test("the header shrinks on scroll", async ({ page }) => {
  await page.goto("/about/");
  const header = page.locator("header.top");
  await expect(header).not.toHaveClass(/is-scrolled/);
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(header).toHaveClass(/is-scrolled/);
});

test("the menu opens, closes with Escape and navigates", async ({ page, isMobile }) => {
  test.skip(!isMobile, "The menu button only exists on small screens.");
  await page.goto("/");
  const button = page.locator(".menu-btn");
  const nav = page.locator("#nav-main");
  await expect(nav).toBeHidden();
  await button.click();
  await expect(nav).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await button.click();
  await nav.getByRole("link", { name: "Platform" }).click();
  await expect(page).toHaveURL(/\/platform\/$/);
});

test("the cursor effect is downloaded only with a mouse", async ({ page, isMobile }) => {
  const chunks: string[] = [];
  page.on("request", (request) => {
    if (/scan-.*\.js/.test(request.url())) chunks.push(request.url());
  });
  await page.goto("/about/", { waitUntil: "networkidle" });
  expect(chunks).toEqual([]);
  if (isMobile) {
    await page.locator("h1").tap();
    await expect(page.locator("canvas.scan-amb")).toHaveCount(0);
    return;
  }
  await page.mouse.move(300, 300);
  await expect(page.locator("canvas.scan-amb")).toHaveCount(1);
  expect(chunks).toHaveLength(1);
  await page.mouse.move(500, 320, { steps: 8 });
  const painted = await page.locator("canvas.scan-amb").evaluate((canvas: HTMLCanvasElement) => {
    const data = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
    return data?.some((value) => value > 0) ?? false;
  });
  expect(painted).toBe(true);
});

test("how it works changes the screen with the step being read", async ({ page }) => {
  await page.goto("/how-it-works/");
  await page.locator('.steps-txt .step[data-s="3"]').evaluate((step) => step.scrollIntoView({ block: "center" }));
  await expect(page.locator(".stage")).toHaveAttribute("data-step", "3");
  await expect(page.locator('.shot[data-n="3"]')).toHaveClass(/\bon\b/);
});

test("newsletter editions open their menu or language list", async ({ page, isMobile }) => {
  await page.goto("/newsletter/lesis-bulletin-7-ctf-victory-open-source-security-and-community/");
  if (isMobile) {
    await page.locator(".site-menu-toggle").click();
    await expect(page.locator("#site-nav")).toHaveClass(/is-open/);
  } else {
    await page.locator("[data-theme-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  }
});

for (const path of ["/", "/about/"]) {
  test(`the header of ${path} collapses once when scrolling slowly`, async ({ page, isMobile }) => {
    test.skip(isMobile, "The mouse wheel is only available on desktop.");
    await page.goto(path);
    const header = page.locator("header.top");
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();
    await header.evaluate((element) => {
      element.dataset.changes = "0";
      new MutationObserver(() => {
        element.dataset.changes = String(Number(element.dataset.changes) + 1);
      }).observe(element, { attributeFilter: ["class"] });
    });
    await page.mouse.move(600, 400);
    for (let step = 0; step < 15; step += 1) {
      await page.mouse.wheel(0, 3);
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(500);
    await expect(header).toHaveClass(/is-scrolled/);
    await expect(header).toHaveAttribute("data-changes", "1");
    expect(await height()).toBe(before);
  });
}

test("the language menu opens by mouse and keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "On small screens the languages are listed in the menu.");
  await page.goto("/about/");
  const button = page.locator(".langs-btn");
  const list = page.locator(".langs-list");
  await expect(list).toBeHidden();
  await button.click();
  await expect(list).toBeInViewport({ ratio: 1 });
  await expect(list.locator("[aria-current]")).toHaveText("English");
  await page.mouse.click(300, 500);
  await expect(list).toBeHidden();
  await button.press("Enter");
  await expect(list).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(button).toBeFocused();
});

test("the language menu keeps the visitor on the same page", async ({ page, isMobile }) => {
  await page.goto("/about/");
  await page.locator(isMobile ? ".menu-btn" : ".langs-btn").click();
  await page.locator(".langs-list").getByRole("link", { name: "Español" }).click();
  await expect(page).toHaveURL(/\/es\/about\/$/);
});

test("the menus open with a transition, unless the visitor prefers less motion", async ({ page, isMobile }) => {
  const panel = page.locator(isMobile ? "#nav-main" : ".langs-list");
  const duration = () => panel.evaluate((element) => Number.parseFloat(getComputedStyle(element).transitionDuration));
  await page.goto("/about/");
  await page.locator(isMobile ? ".menu-btn" : ".langs-btn").click();
  expect(await duration()).toBeGreaterThan(0.1);
  await expect(panel).toHaveCSS("clip-path", "inset(0px)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await duration()).toBeLessThan(0.001);
});

test("every page outside the newsletter only loads its files from this site", ({ isMobile }) => {
  test.skip(isMobile, "The files are the same on every screen.");
  const external = readdirSync("_site", { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(html|css)$/.test(file) && !file.startsWith("newsletter/"))
    .flatMap((file) => {
      const text = readFileSync(`_site/${file}`, "utf8");
      const tags = text.match(/<(?:script|img|source|video|audio|iframe|embed|object)\b[^>]*>|<link\b[^>]*rel="?(?:stylesheet|preload|modulepreload|icon|preconnect)[^>]*>/gi) ?? [];
      const loads = [...tags.map((tag) => tag.match(/\s(?:src|srcset|poster|href|data)="?(?:https?:)?\/\/[^\s">]+/)?.[0]), ...(text.match(/url\(["']?(?:https?:)?\/\/[^)]+/g) ?? [])];
      return loads.filter(Boolean).map((load) => `${file}: ${load}`);
    });
  expect(external).toEqual([]);
});

test.describe("cookie notice", () => {
  test.use({ consent: null });

  test("Google is only contacted after the visitor accepts, and the choice can be withdrawn", async ({ page, context }) => {
    const google: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("google")) google.push(request.url());
    });
    const notice = page.locator(".cookie-notice");
    const [deny, grant] = [notice.getByRole("button").first(), notice.getByRole("button").last()];
    await page.goto("/about/");
    await expect(notice).toBeVisible();
    await expect(notice).toBeInViewport({ ratio: 1 });
    await page.mouse.move(20, 20);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(3500);
    expect(google).toEqual([]);

    await deny.click();
    await expect(notice).toBeHidden();
    await page.reload();
    await expect(page.locator(".cookie-settings")).toBeAttached();
    await expect(notice).toBeHidden();

    await page.locator(".cookie-settings").click();
    await expect(notice).toBeVisible();
    await grant.click();
    await expect.poll(() => google.length).toBe(1);

    await context.addCookies([{ name: "_ga", value: "1", domain: new URL(page.url()).hostname, path: "/" }]);
    await page.locator(".cookie-settings").click();
    await deny.click();
    expect((await context.cookies()).map((cookie) => `${cookie.name}=${cookie.value}`)).toEqual(["lesis_consent=denied"]);
  });
});

for (const path of ["/pt/privacy-policy/", "/terms-of-use/"]) {
  test(`the text of ${path} is centred`, async ({ page }) => {
    await page.goto(path);
    const offset = await page.locator(".doc .body").evaluate((element) => {
      const { left, right } = element.getBoundingClientRect();
      return Math.abs(left + right - document.documentElement.clientWidth);
    });
    expect(offset).toBeLessThanOrEqual(2);
  });
}
