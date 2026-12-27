import { expect, test as base } from "@playwright/test";

const test = base;
test.beforeEach(({ page }) =>
  page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.fulfill({ status: 200, body: "" }),
  ),
);

for (const [path, lang, title] of [
  ["/missing/", "en", "This line is not connected."],
  ["/pt/missing/", "pt-BR", "Esta linha não está conectada."],
  ["/es/missing/", "es", "Esta línea no está conectada."],
] as const) {
  test(`${path} answers 404 in ${lang}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  });
}
