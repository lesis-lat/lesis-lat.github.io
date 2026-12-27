import { detectLanguage, localizeNotFound } from "./modules/not-found.ts";

localizeNotFound(detectLanguage(window.location.pathname, window.location.search));
