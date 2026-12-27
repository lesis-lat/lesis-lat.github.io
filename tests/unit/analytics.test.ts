import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initAnalytics } from "../../src/scripts/modules/analytics.ts";

const scripts = (): NodeListOf<HTMLScriptElement> => document.head.querySelectorAll("script");

beforeEach(() => {
  vi.useFakeTimers();
  document.head.innerHTML = "";
  delete window.dataLayer;
  delete window.gtag;
});
afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
});

describe("initAnalytics", () => {
  it.each(["click", "scroll", "keydown", "mousemove", "touchstart"])("loads on the first %s, only once", (name) => {
    initAnalytics();
    expect(scripts()).toHaveLength(0);
    window.dispatchEvent(new Event(name));
    vi.advanceTimersByTime(5000);
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0]?.src).toBe("https://www.googletagmanager.com/gtag/js?id=G-BF7S2MHBGH");
    expect(scripts()[0]?.async).toBe(true);
  });

  it("loads after three seconds without interaction", () => {
    initAnalytics();
    vi.advanceTimersByTime(2999);
    expect(scripts()).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(scripts()).toHaveLength(1);
  });

  it("configures the property once the tag has loaded, keeping queued events", () => {
    window.dataLayer = ["queued"];
    initAnalytics();
    window.dispatchEvent(new Event("click"));
    expect(window.gtag).toBeUndefined();
    scripts()[0]?.dispatchEvent(new Event("load"));
    const [queued, ...calls] = window.dataLayer as [string, ...IArguments[]];
    expect(queued).toBe("queued");
    expect(calls.map((call) => Object.prototype.toString.call(call))).toEqual([
      "[object Arguments]",
      "[object Arguments]",
    ]);
    expect(calls.map((call) => [...call])).toEqual([
      ["js", expect.any(Date)],
      ["config", "G-BF7S2MHBGH"],
    ]);
  });
});
