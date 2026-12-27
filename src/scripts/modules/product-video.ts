const POSTER_MARGIN = "400px 0px";

function toggleFor(video: HTMLVideoElement): HTMLButtonElement | null {
  return video.parentElement?.querySelector<HTMLButtonElement>("[data-vt]") ?? null;
}

export function loadPoster(video: HTMLVideoElement): void {
  const { poster } = video.dataset;
  if (!poster) return;
  video.poster = poster;
  delete video.dataset.poster;
}

function play(video: HTMLVideoElement): void {
  video.play().catch(() => undefined);
}

export function initProductVideos(root: ParentNode = document): void {
  const videos = root.querySelectorAll<HTMLVideoElement>("video[data-v]");
  if (!videos.length) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const posters = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        loadPoster(entry.target as HTMLVideoElement);
        posters.unobserve(entry.target);
      }
    },
    { rootMargin: POSTER_MARGIN },
  );

  const playback = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (!entry.isIntersecting) {
          video.pause();
          continue;
        }
        const stoppedByUser = toggleFor(video)?.classList.contains("user") ?? false;
        if (reduceMotion || stoppedByUser) continue;
        play(video);
      }
    },
    { threshold: 0.15 },
  );

  for (const video of videos) {
    posters.observe(video);
    playback.observe(video);
    const button = toggleFor(video);
    if (!button) continue;

    const sync = (): void => {
      button.classList.toggle("paused", video.paused);
      const label = video.paused ? button.dataset.playLabel : button.dataset.pauseLabel;
      if (label) button.setAttribute("aria-label", label);
    };
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    sync();

    button.addEventListener("click", () => {
      if (video.paused) {
        button.classList.remove("user");
        play(video);
      } else {
        button.classList.add("user");
        video.pause();
      }
    });
  }
}
