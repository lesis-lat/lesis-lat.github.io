import { describe, expect, it, vi } from "vitest";
import { loadOnFirstPointerMove, supportsPointerEffect } from "../../src/scripts/modules/pointer-effect.ts";
import { stubMedia } from "./helpers.ts";

const FINE = "(pointer:fine)";
const REDUCED = "(prefers-reduced-motion: reduce)";

describe("pointer effect", () => {
  it.each([
    [true, false, true],
    [true, true, false],
    [false, false, false],
  ])("mouse %s, reduced motion %s: supported %s", (fine, reduced, expected) => {
    stubMedia({ [FINE]: fine, [REDUCED]: reduced });
    expect(supportsPointerEffect()).toBe(expected);
  });

  it("loads once, on the first movement", () => {
    stubMedia({ [FINE]: true });
    const load = vi.fn(async () => undefined);
    loadOnFirstPointerMove(load);
    expect(load).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("pointermove"));
    window.dispatchEvent(new Event("pointermove"));
    expect(load).toHaveBeenCalledOnce();
  });

  it("never loads on touch devices", () => {
    stubMedia();
    const load = vi.fn(async () => undefined);
    loadOnFirstPointerMove(load);
    window.dispatchEvent(new Event("pointermove"));
    expect(load).not.toHaveBeenCalled();
  });
});
