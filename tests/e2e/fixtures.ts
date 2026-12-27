import { test as base, expect } from "@playwright/test";

export const test = base.extend<{ consent: "denied" | "granted" | null; problems: string[] }>({
  consent: ["denied", { option: true }],
  problems: [
    async ({ page, context, baseURL, consent }, use) => {
      if (consent && baseURL) await context.addCookies([{ name: "lesis_consent", value: consent, url: baseURL }]);
      const problems: string[] = [];
      await page.route(
        (url) => url.hostname !== "127.0.0.1",
        (route) => route.fulfill({ status: 200, body: "" }),
      );
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
