export const MEASUREMENT_ID = "G-BF7S2MHBGH";
const FALLBACK_DELAY = 3000;
const INTERACTIONS = ["click", "scroll", "keydown", "mousemove", "touchstart"] as const;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function initAnalytics(): void {
  let loaded = false;

  const load = (): void => {
    if (loaded) return;
    loaded = true;
    const script = document.createElement("script");
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    script.async = true;
    script.addEventListener("load", () => {
      const dataLayer = (window.dataLayer ??= []);
      window.gtag = function gtag() {
        dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", MEASUREMENT_ID);
    });
    document.head.append(script);
  };

  for (const name of INTERACTIONS) window.addEventListener(name, load, { once: true, passive: true });
  window.setTimeout(load, FALLBACK_DELAY);
}
