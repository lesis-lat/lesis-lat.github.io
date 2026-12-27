export type Language = "en" | "pt" | "es";

interface Copy {
  htmlLang: string;
  title: string;
  nav: readonly string[];
  text: Readonly<Record<string, string>>;
}

const LANGUAGES: readonly Language[] = ["en", "pt", "es"];

const COPY: Readonly<Record<Exclude<Language, "en">, Copy>> = {
  pt: {
    htmlLang: "pt-BR",
    title: "Página não encontrada | LESIS",
    nav: ["Publicações", "Plataforma", "Contato"],
    text: {
      lbl: "Página não encontrada",
      h: "Esta linha não está conectada.",
      p: "A página que você procurou mudou de endereço ou nunca existiu. A telefonista pode transferir você para uma destas:",
      r1: "Início",
      r2: "Plataforma",
      r3: "Publicações",
      r4: "Falar com o time",
      k: "Foto",
      c: "Do arquivo: uma central telefônica, anos 1940.",
    },
  },
  es: {
    htmlLang: "es",
    title: "Página no encontrada | LESIS",
    nav: ["Publicaciones", "Plataforma", "Contacto"],
    text: {
      lbl: "Página no encontrada",
      h: "Esta línea no está conectada.",
      p: "La página que buscaste cambió de dirección o nunca existió. La operadora puede comunicarte con una de estas:",
      r1: "Inicio",
      r2: "Plataforma",
      r3: "Publicaciones",
      r4: "Hablar con el equipo",
      k: "Foto",
      c: "Del archivo: una central telefónica, años 1940.",
    },
  },
};

export function detectLanguage(pathname: string, search: string): Language {
  const requested = new URLSearchParams(search).get("lang");
  const known = LANGUAGES.find((language) => language === requested);
  if (known) return known;
  if (pathname.startsWith("/pt/")) return "pt";
  if (pathname.startsWith("/es/")) return "es";
  return "en";
}

function updateLanguageMenu(menu: Element, current: Language): void {
  const button = menu.querySelector(".langs-btn");
  button?.setAttribute("aria-label", `Idioma: ${current.toUpperCase()}`);
  button?.querySelector("span")?.replaceChildren(current.toUpperCase());
  menu.querySelectorAll(".langs-list a").forEach((link, index) => {
    if (LANGUAGES[index] === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

export function localizeNotFound(language: Language): void {
  if (language === "en") return;
  const copy = COPY[language];
  const prefix = `/${language}/`;

  document.documentElement.lang = copy.htmlLang;
  document.title = copy.title;
  for (const element of document.querySelectorAll<HTMLElement>("[data-i]")) {
    const text = copy.text[element.dataset.i ?? ""];
    if (text) element.textContent = text;
  }
  for (const link of document.querySelectorAll<HTMLElement>("[data-r]")) {
    link.setAttribute("href", prefix + (link.dataset.r ?? ""));
  }
  document.querySelectorAll("header.top nav > a").forEach((link, index) => {
    const label = copy.nav[index];
    if (label) link.textContent = label;
    const href = link.getAttribute("href") ?? "";
    if (href.startsWith("/") && !href.startsWith(prefix)) link.setAttribute("href", `/${language}${href}`);
  });
  const menu = document.querySelector("header.top .langs");
  if (menu) updateLanguageMenu(menu, language);
  document.querySelector("header.top .logo")?.setAttribute("href", prefix);
}
