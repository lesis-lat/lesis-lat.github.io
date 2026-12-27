import { initCookieNotice } from "./modules/cookie-notice.ts";
import { initChromeHeader, initLanguageMenu, initNavToggle, initReveal } from "./modules/edition.ts";

const header = document.querySelector<HTMLElement>(".site-header");
if (header) initChromeHeader(header);
initNavToggle();
initLanguageMenu();
initReveal();
initCookieNotice();
