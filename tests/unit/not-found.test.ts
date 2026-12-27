import { beforeEach, describe, expect, it } from "vitest";
import { detectLanguage, localizeNotFound } from "../../src/scripts/modules/not-found.ts";
import { find } from "./helpers.ts";

describe("detectLanguage", () => {
  it.each([
    ["/missing", "", "en"],
    ["/pt/missing", "", "pt"],
    ["/es/missing", "", "es"],
    ["/x/pt/", "", "en"],
    ["/x/es/", "", "en"],
    ["/404.html", "?lang=pt", "pt"],
    ["/pt/missing", "?lang=es", "es"],
    ["/pt/missing", "?lang=en", "en"],
    ["/pt/missing", "?lang=<script>", "pt"],
    ["/missing", "?lang=constructor", "en"],
  ])("%s%s is %s", (path, search, expected) => {
    expect(detectLanguage(path, search)).toBe(expected);
  });
});

describe("localizeNotFound", () => {
  beforeEach(() => {
    document.documentElement.lang = "en";
    document.title = "Page not found | LESIS";
    document.body.innerHTML = `
      <header class="top"><a class="logo" href="/"></a><nav>
        <a href="/#pesquisa">Publications</a><a href="/platform/">Platform</a><a href="/pt/#contato">Contact</a>
        <a href="https://example.com/">Extra</a><div class="langs">
          <button class="langs-btn" aria-label="Language: EN"><span>EN</span></button><ul class="langs-list">
          <li><a aria-current="page">English</a></li><li><a>Português</a></li><li><a>Español</a></li></ul></div></nav></header>
      <p data-i="lbl">Page not found</p><h1 data-i="h"></h1><p data-i="p"></p>
      <a data-r="" data-i="r1" href="/"></a><a data-r="platform/" data-i="r2" href="/platform/"></a>
      <a data-i="r3"></a><a data-i="r4"></a><i data-i="k"></i><i data-i="c"></i><p data-i="unknown">Kept</p>`;
  });

  it("leaves the English page untouched", () => {
    const before = document.documentElement.outerHTML;
    localizeNotFound("en");
    expect(document.documentElement.outerHTML).toBe(before);
  });

  it.each(["pt", "es"] as const)("translates every string in %s", (language) => {
    localizeNotFound(language);
    const texts = [...document.querySelectorAll("[data-i]")].map((element) => element.textContent);
    expect({ title: document.title, lang: document.documentElement.lang, texts }).toMatchSnapshot();
  });

  it("points the links at the visitor's language, without touching external ones", () => {
    localizeNotFound("pt");
    const hrefs = [...document.querySelectorAll("nav > a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/pt/#pesquisa", "/pt/platform/", "/pt/#contato", "https://example.com/"]);
    expect([...document.querySelectorAll("nav > a")].map((link) => link.textContent)).toEqual([
      "Publicações",
      "Plataforma",
      "Contato",
      "Extra",
    ]);
    expect([...document.querySelectorAll("[data-r]")].map((a) => a.getAttribute("href"))).toEqual([
      "/pt/",
      "/pt/platform/",
    ]);
    expect(find(".logo").getAttribute("href")).toBe("/pt/");
  });

  it("marks the visitor's language in the menu", () => {
    localizeNotFound("es");
    expect(find(".langs-btn").getAttribute("aria-label")).toBe("Idioma: ES");
    expect(find(".langs-btn span").textContent).toBe("ES");
    expect([...document.querySelectorAll("[aria-current]")].map((link) => link.textContent)).toEqual(["Español"]);
  });

  it("copes with a page that has no header", () => {
    document.body.innerHTML = "";
    expect(() => localizeNotFound("pt")).not.toThrow();
  });
});
