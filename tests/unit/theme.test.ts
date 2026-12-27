import { beforeEach, describe, expect, it, vi } from "vitest";
import { initTheme, preferredTheme, toggleTheme } from "../../src/scripts/modules/theme.ts";
import { find } from "./helpers.ts";

const current = (): string | undefined => document.documentElement.dataset.theme;

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.body.innerHTML = "<button data-theme-toggle></button>";
});

describe("theme", () => {
  it.each([
    [null, "light"],
    ["light", "light"],
    ["dark", "dark"],
    ["<img>", "light"],
  ])("stored value %s gives %s", (stored, expected) => {
    if (stored) localStorage.setItem("theme", stored);
    expect(preferredTheme()).toBe(expected);
  });

  it("toggles and remembers the choice", () => {
    toggleTheme();
    expect([current(), localStorage.getItem("theme")]).toEqual(["dark", "dark"]);
    toggleTheme();
    expect([current(), localStorage.getItem("theme")]).toEqual(["light", "light"]);
  });

  it("fades between the themes when the browser can", () => {
    const start = vi.fn((update: () => void) => {
      update();
      return { ready: Promise.reject(new Error("skipped")) };
    });
    Object.assign(document, { startViewTransition: start });
    toggleTheme();
    Reflect.deleteProperty(document, "startViewTransition");
    expect(start).toHaveBeenCalledOnce();
    expect(current()).toBe("dark");
  });

  it("applies the theme at once and wires the button when the page is ready", () => {
    localStorage.setItem("theme", "dark");
    initTheme();
    expect(current()).toBe("dark");
    find("button").click();
    expect(current()).toBe("dark");
    document.dispatchEvent(new Event("DOMContentLoaded"));
    find("button").click();
    expect(current()).toBe("light");
  });

  it("still works when storage is blocked", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(preferredTheme()).toBe("light");
    toggleTheme();
    expect(current()).toBe("dark");
  });

  it("does not need a button", () => {
    document.body.innerHTML = "";
    initTheme();
    expect(() => document.dispatchEvent(new Event("DOMContentLoaded"))).not.toThrow();
  });
});
