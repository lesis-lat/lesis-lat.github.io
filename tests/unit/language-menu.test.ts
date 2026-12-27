import { beforeEach, expect, test } from "vitest";
import { initLanguageMenu } from "../../src/scripts/modules/language-menu.ts";
import { find } from "./helpers.ts";

beforeEach(() => {
  document.body.innerHTML = `
    <div class="langs"><button class="langs-btn" aria-expanded="false"><span>EN</span></button>
      <ul><li><a href="/pt/">Português</a></li></ul></div>
    <a id="outside" href="/">Outside</a>`;
  initLanguageMenu(find(".langs"));
});

const button = () => find<HTMLButtonElement>(".langs-btn");
const state = () => [find(".langs").classList.contains("open"), button().getAttribute("aria-expanded")];
const press = (key: string) => find("li a").dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key }));

test("the button opens and closes the list", () => {
  button().click();
  expect(state()).toEqual([true, "true"]);
  button().click();
  expect(state()).toEqual([false, "false"]);
});

test("Escape closes the list and returns to the button", () => {
  button().click();
  press("a");
  expect(state()).toEqual([true, "true"]);
  press("Escape");
  expect(state()).toEqual([false, "false"]);
  expect(document.activeElement).toBe(button());
});

test("Escape leaves the focus alone when the list is closed", () => {
  find("#outside").focus();
  press("Escape");
  expect(document.activeElement).toBe(find("#outside"));
});

test("a click closes the list only outside of it", () => {
  button().click();
  find("ul").click();
  expect(state()).toEqual([true, "true"]);
  document.body.click();
  expect(state()).toEqual([false, "false"]);
});

test("the list closes when the focus moves on", () => {
  button().click();
  button().focus();
  find("li a").focus();
  expect(state()).toEqual([true, "true"]);
  find("li a").blur();
  expect(state()).toEqual([true, "true"]);
  button().focus();
  find("#outside").focus();
  expect(state()).toEqual([false, "false"]);
});

test("markup without a button is ignored", () => {
  document.body.innerHTML = '<div class="langs"></div>';
  expect(() => initLanguageMenu(find(".langs"))).not.toThrow();
});
