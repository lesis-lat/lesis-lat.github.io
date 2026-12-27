import { beforeEach, describe, expect, it, vi } from "vitest";
import { initProductVideos, loadPoster } from "../../src/scripts/modules/product-video.ts";
import { FakeObserver, find, notifyAll, stubMedia, stubObserver } from "./helpers.ts";

const REDUCED = "(prefers-reduced-motion: reduce)";
let paused: boolean;
let play: ReturnType<typeof vi.fn>;

function setup({ reduced = false, button = true } = {}): HTMLVideoElement {
  stubObserver();
  stubMedia({ [REDUCED]: reduced });
  document.body.innerHTML = `
    <div><video data-v data-poster="/poster.webp"></video>
    ${button ? '<button data-vt data-play-label="Play" data-pause-label="Pause" aria-label="Play"></button>' : ""}</div>`;
  const video = find<HTMLVideoElement>("video");
  paused = true;
  play = vi.fn(async () => {
    paused = false;
    video.dispatchEvent(new Event("play"));
  });
  Object.defineProperty(video, "paused", { get: () => paused });
  video.play = play as unknown as HTMLVideoElement["play"];
  video.pause = vi.fn(() => {
    paused = true;
    video.dispatchEvent(new Event("pause"));
  });
  initProductVideos();
  return video;
}

describe("initProductVideos", () => {
  beforeEach(() => vi.clearAllMocks());

  it("does not fetch the poster until the video is near the viewport", () => {
    const video = setup();
    expect(video.hasAttribute("poster")).toBe(false);
    notifyAll(video, false);
    expect(video.hasAttribute("poster")).toBe(false);
    notifyAll(video, true);
    expect(video.getAttribute("poster")).toBe("/poster.webp");
    expect(video.dataset.poster).toBeUndefined();
  });

  it("looks ahead for posters, but plays only what is on screen", () => {
    const video = setup();
    const [posters, playback] = FakeObserver.instances;
    expect(posters?.options).toEqual({ rootMargin: "400px 0px" });
    expect(playback?.options).toEqual({ threshold: 0.15 });
    notifyAll(video, true);
    expect(posters?.targets.size).toBe(0);
    expect(playback?.targets.size).toBe(1);
  });

  it("plays on screen, pauses off screen and keeps the button in sync", () => {
    const video = setup();
    const button = find("[data-vt]");
    expect(button.classList.contains("paused")).toBe(true);
    expect(button.getAttribute("aria-label")).toBe("Play");
    notifyAll(video, true);
    expect(play).toHaveBeenCalledOnce();
    expect(button.classList.contains("paused")).toBe(false);
    expect(button.getAttribute("aria-label")).toBe("Pause");
    notifyAll(video, false);
    expect(paused).toBe(true);
    expect(button.getAttribute("aria-label")).toBe("Play");
  });

  it("does not resume a video the visitor paused until they press play", () => {
    const video = setup();
    const button = find("[data-vt]");
    notifyAll(video, true);
    button.click();
    expect(paused).toBe(true);
    notifyAll(video, true);
    expect(play).toHaveBeenCalledOnce();
    button.click();
    expect(play).toHaveBeenCalledTimes(2);
    notifyAll(video, false);
    notifyAll(video, true);
    expect(play).toHaveBeenCalledTimes(3);
  });

  it("never autoplays with reduced motion, but still plays on request", () => {
    const video = setup({ reduced: true });
    notifyAll(video, true);
    expect(play).not.toHaveBeenCalled();
    find("[data-vt]").click();
    expect(play).toHaveBeenCalledOnce();
  });

  it("works without a button and survives a blocked autoplay", async () => {
    const video = setup({ button: false });
    play.mockRejectedValueOnce(new Error("NotAllowedError"));
    notifyAll(video, true);
    await Promise.resolve();
    expect(play).toHaveBeenCalledOnce();
  });

  it("keeps the current label when the page does not provide one", () => {
    const video = setup();
    const button = find("[data-vt]");
    delete button.dataset.pauseLabel;
    notifyAll(video, true);
    expect(button.getAttribute("aria-label")).toBe("Play");
  });

  it("creates no observers on pages without videos", () => {
    stubObserver();
    stubMedia();
    document.body.innerHTML = "";
    initProductVideos();
    expect(FakeObserver.instances).toHaveLength(0);
  });

  it("leaves a video without a poster alone", () => {
    const video = document.createElement("video");
    loadPoster(video);
    expect(video.hasAttribute("poster")).toBe(false);
  });
});
