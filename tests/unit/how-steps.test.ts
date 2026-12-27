import { beforeEach, describe, expect, it } from "vitest";
import { initHowSteps } from "../../src/scripts/modules/how-steps.ts";
import { FakeObserver, find, notifyAll, stubObserver } from "./helpers.ts";

const classes = (selector: string): string[] =>
  [...document.querySelectorAll(selector)].map((element) => element.className);

beforeEach(() => {
  stubObserver();
  document.body.innerHTML = `
    <figure class="stage" data-step="1">
      <div class="shot on" data-n="1"></div><div class="shot" data-n="2"></div><div class="shot" data-n="3"></div>
    </figure>
    <div class="steps-txt">
      <div class="step on" data-s="1"></div><div class="step" data-s="2"></div><div class="step" data-s="3"></div>
    </div>`;
  initHowSteps();
});

describe("initHowSteps", () => {
  it("watches the middle of the screen", () => {
    expect(FakeObserver.instances[0]?.options).toEqual({ rootMargin: "-45% 0px -45% 0px" });
    expect(FakeObserver.instances[0]?.targets.size).toBe(3);
  });

  it("shows the screen for the step being read and marks the previous ones", () => {
    notifyAll(find('[data-s="2"]'), true);
    expect(find(".stage").dataset.step).toBe("2");
    expect(classes(".shot")).toEqual(["shot past", "shot on", "shot"]);
    expect(classes(".step")).toEqual(["step", "step on", "step"]);
    expect(find(".stage").classList.contains("flip")).toBe(true);
  });

  it("ignores steps leaving the middle and the step already shown", () => {
    notifyAll(find('[data-s="3"]'), false);
    notifyAll(find('[data-s="1"]'), true);
    expect(find(".stage").dataset.step).toBe("1");
    expect(find(".stage").classList.contains("flip")).toBe(false);
  });

  it("does nothing on other pages", () => {
    stubObserver();
    document.body.innerHTML = "";
    initHowSteps();
    expect(FakeObserver.instances).toHaveLength(0);
  });
});
