import { beforeEach, describe, expect, it, vi } from "vitest";
import { initChromeHeader, initLanguageMenu, initNavToggle, initReveal } from "../../src/scripts/modules/edition.ts";
import { FakeObserver, find, notifyAll, setScroll, stubMedia, stubObserver } from "./helpers.ts";

const COMPACT = "(max-width: 760px)";

describe("initChromeHeader", () => {
  let frames: FrameRequestCallback[];
  const flush = (): void => frames.splice(0).forEach((frame) => frame(0));
  const place = (selector: string, top: number, bottom: number): void => {
    vi.spyOn(find(selector), "getBoundingClientRect").mockReturnValue({ top, bottom } as DOMRect);
  };

  beforeEach(() => {
    frames = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
    vi.stubGlobal("scrollY", 0);
    document.body.innerHTML = `
      <header class="site-header" data-chrome="light"></header>
      <section id="a" data-chrome="light"></section><section id="b" data-chrome="dark"></section>`;
    Object.defineProperty(find("header"), "offsetHeight", { value: 80 });
    place("#a", 0, 500);
    place("#b", 500, 900);
    initChromeHeader(find("header"));
    flush();
  });

  it("takes the colour of the section under it", () => {
    expect(find("header").dataset.chrome).toBe("light");
    place("#a", -460, 40);
    place("#b", 40, 440);
    setScroll(460);
    flush();
    expect(find("header").dataset.chrome).toBe("dark");
    place("#a", -459, 41);
    place("#b", 41, 441);
    window.dispatchEvent(new Event("resize"));
    flush();
    expect(find("header").dataset.chrome).toBe("light");
  });

  it("keeps the last colour when no section is under it", () => {
    find("header").dataset.chrome = "dark";
    place("#a", -900, -400);
    place("#b", 400, 800);
    setScroll(1);
    flush();
    expect(find("header").dataset.chrome).toBe("dark");
  });

  it("is marked as scrolled past 40 pixels", () => {
    setScroll(40);
    flush();
    expect(find("header").classList.contains("is-scrolled")).toBe(false);
    setScroll(41);
    flush();
    expect(find("header").classList.contains("is-scrolled")).toBe(true);
  });

  it("measures at most once per frame", () => {
    setScroll(10);
    const scheduled = frames.length;
    expect(scheduled).toBeGreaterThan(0);
    setScroll(20);
    expect(frames).toHaveLength(scheduled);
  });
});

describe("initNavToggle", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <nav id="site-nav"><a href="#x"><b>Link</b></a><i>Text</i></nav>
      <button class="site-menu-toggle" data-label-open="Menu" data-label-close="Close">Menu</button>`;
    initNavToggle();
  });
  const state = (): unknown[] => [
    find("nav").classList.contains("is-open"),
    find("button").getAttribute("aria-expanded"),
    find("button").textContent,
  ];

  it("opens and closes with the matching label", () => {
    find("button").click();
    expect(state()).toEqual([true, "true", "Close"]);
    find("button").click();
    expect(state()).toEqual([false, "false", "Menu"]);
  });

  it("closes when a link is followed, not on other clicks", () => {
    find("button").click();
    find("i").click();
    expect(state()).toEqual([true, "true", "Close"]);
    find("nav b").click();
    expect(state()).toEqual([false, "false", "Menu"]);
  });

  it.each(["nav", "button"])("does nothing without the %s", (selector) => {
    find(selector).remove();
    expect(initNavToggle).not.toThrow();
  });
});

describe("initLanguageMenu", () => {
  const setup = (compact: boolean): ReturnType<typeof stubMedia> => {
    const media = stubMedia({ [COMPACT]: compact });
    document.body.innerHTML = `
      <details class="site-lang"><summary tabindex="0">EN</summary><a href="/pt/">PT</a></details><p>Outside</p>`;
    initLanguageMenu();
    return media;
  };
  const menu = (): HTMLDetailsElement => find<HTMLDetailsElement>("details");
  const press = (key: string): boolean => menu().dispatchEvent(new KeyboardEvent("keydown", { key }));

  it("is always open and inline on small screens", () => {
    const media = setup(true);
    find("p").click();
    press("Escape");
    expect([menu().open, menu().classList.contains("is-inline")]).toEqual([true, true]);
    media(COMPACT).change(false);
    expect([menu().open, menu().classList.contains("is-inline")]).toEqual([false, false]);
  });

  it("closes on outside clicks only", () => {
    setup(false);
    menu().open = true;
    menu().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(menu().open).toBe(true);
    find("p").click();
    expect(menu().open).toBe(false);
  });

  it("closes on Escape and returns the focus", () => {
    setup(false);
    menu().open = true;
    press("a");
    expect(menu().open).toBe(true);
    press("Escape");
    expect(menu().open).toBe(false);
    expect(document.activeElement).toBe(find("summary"));
  });

  it("leaves the focus alone when already closed", () => {
    setup(false);
    press("Escape");
    expect(document.activeElement).toBe(document.body);
  });

  it("does nothing without the menu", () => {
    document.body.innerHTML = "";
    expect(initLanguageMenu).not.toThrow();
  });
});

describe("initReveal", () => {
  it("reveals each element once, when it enters the screen", () => {
    stubObserver();
    document.body.innerHTML = '<p class="reveal"></p><p></p>';
    initReveal();
    const [observer] = FakeObserver.instances;
    expect(observer?.options).toEqual({ threshold: 0.2, rootMargin: "0px 0px -5% 0px" });
    expect(observer?.targets.size).toBe(1);
    notifyAll(find(".reveal"), false);
    expect(find(".reveal").classList.contains("is-visible")).toBe(false);
    notifyAll(find(".reveal"), true);
    expect(find(".reveal").classList.contains("is-visible")).toBe(true);
    expect(observer?.targets.size).toBe(0);
  });
});
