import { initAnalytics, MEASUREMENT_ID } from "./analytics.ts";

export type Consent = "granted" | "denied";

const NAME = "lesis_consent";
const MAX_AGE = 60 * 60 * 24 * 180;
const SHARED_DOMAIN = "lesis.lat";
const ANALYTICS_COOKIES = ["_ga", `_ga_${MEASUREMENT_ID.replace("G-", "")}`];

let started = false;

export function cookieScope(hostname: string): string {
  return hostname === SHARED_DOMAIN || hostname.endsWith(`.${SHARED_DOMAIN}`) ? `; domain=${SHARED_DOMAIN}; secure` : "";
}

export function readConsent(): Consent | undefined {
  const value = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${NAME}=`))
    ?.slice(NAME.length + 1);
  return value === "granted" || value === "denied" ? value : undefined;
}

export function applyConsent(consent: Consent | undefined): void {
  Object.assign(window, { [`ga-disable-${MEASUREMENT_ID}`]: consent !== "granted" });
  if (consent !== "granted" || started) return;
  started = true;
  initAnalytics();
}

export function saveConsent(consent: Consent): void {
  const scope = cookieScope(window.location.hostname);
  document.cookie = `${NAME}=${consent}; path=/; max-age=${MAX_AGE}; samesite=lax${scope}`;
  if (consent === "denied") {
    for (const name of ANALYTICS_COOKIES) {
      document.cookie = `${name}=; path=/; max-age=0`;
      document.cookie = `${name}=; path=/; max-age=0${scope}`;
    }
  }
  applyConsent(consent);
}
