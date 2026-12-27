import { beforeEach, describe, expect, it, vi } from "vitest";
import { initMenu, initStickyHeader } from "../../src/scripts/modules/header.ts";
import { find, setScroll, stubMedia } from "./helpers.ts";

const WIDE = "(min-width:961px)";

beforeEach(() => {
  document.body.className = "";
  document.body.innerHTML = `
    <header class="top">
      <button class="menu-btn" aria-expanded="false"></button>
      <nav><a href="#a">A</a><a href="#b">B</a></nav>
    </header>`;
});

describe("initStickyHeader", () => {
  it("marks the header only after the page scrolls past the threshold", () => {
    const header = find("header.top");
    vi.stubGlobal("scrollY", 0);
    initStickyHeader(header);
    expect(header.classList.contains("is-scrolled")).toBe(false);
    setScroll(8);
    expect(header.classList.contains("is-scrolled")).toBe(false);
    setScroll(9);
    expect(header.classList.contains("is-scrolled")).toBe(true);
    setScroll(0);
    expect(header.classList.contains("is-scrolled")).toBe(false);
  });

  it("applies the state right away when the page loads already scrolled", () => {
    vi.stubGlobal("scrollY", 500);
    initStickyHeader(find("header.top"));
    expect(find("header.top").classList.contains("is-scrolled")).toBe(true);
  });
});

describe("initMenu", () => {
  const isOpen = (): boolean[] => [
    find("header.top").classList.contains("open"),
    document.body.classList.contains("menu-open"),
    find(".menu-btn").getAttribute("aria-expanded") === "true",
  ];
  const open = [true, true, true];
  const closed = [false, false, false];

  it("toggles the menu, the page lock and aria-expanded together", () => {
    stubMedia();
    const header = find("header.top");
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue({ height: 72 } as DOMRect);
    initMenu(header);
    find(".menu-btn").click();
    expect(isOpen()).toEqual(open);
    expect(header.style.getPropertyValue("--hh")).toBe("72px");
    find(".menu-btn").click();
    expect(isOpen()).toEqual(closed);
    expect(find(".menu-btn").getAttribute("aria-expanded")).toBe("false");
  });

  it("closes when a link is followed", () => {
    stubMedia();
    initMenu(find("header.top"));
    find(".menu-btn").click();
    find("nav a:last-child").click();
    expect(isOpen()).toEqual(closed);
  });

  it("closes on Escape and ignores other keys", () => {
    stubMedia();
    initMenu(find("header.top"));
    find(".menu-btn").click();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(isOpen()).toEqual(open);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(isOpen()).toEqual(closed);
  });

  it("closes when the layout becomes wide, not when it becomes narrow", () => {
    const media = stubMedia();
    initMenu(find("header.top"));
    find(".menu-btn").click();
    media(WIDE).change(false);
    expect(isOpen()).toEqual(open);
    media(WIDE).change(true);
    expect(isOpen()).toEqual(closed);
  });

  it("does nothing without a menu button", () => {
    find(".menu-btn").remove();
    expect(() => initMenu(find("header.top"))).not.toThrow();
  });
});
