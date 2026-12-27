import { beforeEach, describe, expect, it, vi } from "vitest";
import { find } from "./helpers.ts";

vi.mock("../../src/scripts/modules/analytics.ts", () => ({ initAnalytics: vi.fn(), MEASUREMENT_ID: "G-TEST" }));

const disabled = () => (window as unknown as Record<string, unknown>)["ga-disable-G-TEST"];
const isOpen = () => find(".cookie-notice").classList.contains("is-open");
const buttons = () => document.querySelectorAll<HTMLButtonElement>(".cookie-notice-choice");
const deny = () => buttons()[0]?.click();
const grant = () => buttons()[1]?.click();

async function load(lang = "en") {
  vi.resetModules();
  document.documentElement.lang = lang;
  document.body.innerHTML = '<p class="site-footer-legal">Legal</p>';
  const { initAnalytics } = await import("../../src/scripts/modules/analytics.ts");
  vi.mocked(initAnalytics).mockClear();
  const consent = await import("../../src/scripts/modules/consent.ts");
  const { initCookieNotice } = await import("../../src/scripts/modules/cookie-notice.ts");
  initCookieNotice();
  return { ...consent, initAnalytics };
}

beforeEach(() => {
  for (const name of ["lesis_consent", "_ga", "_ga_TEST", "other"]) {
    for (const scope of ["", "; domain=lesis.lat"]) document.cookie = `${name}=; path=/; max-age=0${scope}`;
  }
});

describe("the cookie notice", () => {
  it("asks before measuring anything", async () => {
    const { initAnalytics, readConsent } = await load();
    expect(isOpen()).toBe(true);
    expect(readConsent()).toBeUndefined();
    expect(initAnalytics).not.toHaveBeenCalled();
    expect(disabled()).toBe(true);
    expect(find(".cookie-notice-current").textContent).toBe("");
    expect(find(".cookie-notice").getAttribute("aria-labelledby")).toBe(find(".cookie-notice h2").id);
  });

  it("measures only after the visitor accepts, once", async () => {
    const { initAnalytics, readConsent } = await load();
    grant();
    expect([isOpen(), readConsent(), disabled()]).toEqual([false, "granted", false]);
    grant();
    expect(initAnalytics).toHaveBeenCalledOnce();
  });

  it("removes the analytics cookies when the visitor refuses", async () => {
    document.cookie = "_ga=1; path=/";
    document.cookie = "_ga_TEST=1; path=/";
    document.cookie = "other=1; path=/";
    const { initAnalytics } = await load();
    deny();
    expect(document.cookie.split("; ").sort()).toEqual(["lesis_consent=denied", "other=1"]);
    expect(isOpen()).toBe(false);
    expect(initAnalytics).not.toHaveBeenCalled();
  });

  it.each([["granted", 1], ["denied", 0]] as const)("remembers %s on the next page", async (saved, calls) => {
    document.cookie = `lesis_consent=${saved}; path=/`;
    const { initAnalytics } = await load();
    expect(isOpen()).toBe(false);
    expect(initAnalytics).toHaveBeenCalledTimes(calls);
  });

  it("asks again when the saved value is not valid", async () => {
    document.cookie = "lesis_consent=maybe; path=/";
    await load();
    expect(isOpen()).toBe(true);
  });

  it("can be reopened from the footer to change the choice", async () => {
    document.cookie = "lesis_consent=granted; path=/";
    await load("pt-BR");
    find(".cookie-settings").click();
    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(find(".cookie-notice h2"));
    expect(find(".cookie-notice-current").textContent).toBe("Sua escolha atual: análise aceita.");
    deny();
    expect(disabled()).toBe(true);
    expect(document.activeElement).toBe(find(".cookie-settings"));
  });

  it("does not move the focus when it opened by itself", async () => {
    await load();
    buttons()[0]?.focus();
    deny();
    expect(document.activeElement).not.toBe(find(".cookie-settings"));
  });

  it.each(["en", "pt-BR", "es", "fr"])("speaks the language of the page: %s", async (lang) => {
    await load(lang);
    expect([find(".cookie-notice").textContent, find<HTMLAnchorElement>(".cookie-notice a").href]).toMatchSnapshot();
  });
});

describe("cookieScope", () => {
  it.each([
    ["lesis.lat", "; domain=lesis.lat; secure"],
    ["blog.lesis.lat", "; domain=lesis.lat; secure"],
    ["notlesis.lat", ""],
    ["127.0.0.1", ""],
  ])("%s", async (hostname, expected) => {
    const { cookieScope } = await load();
    expect(cookieScope(hostname)).toBe(expected);
  });
});
