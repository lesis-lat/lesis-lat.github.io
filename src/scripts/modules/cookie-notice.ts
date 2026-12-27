import { applyConsent, type Consent, readConsent, saveConsent } from "./consent.ts";

interface Copy {
  title: string;
  text: string;
  necessary: readonly [string, string, string];
  analytics: readonly [string, string, string];
  current: Readonly<Record<Consent, string>>;
  deny: string;
  grant: string;
  policy: readonly [string, string];
}

const ENGLISH: Copy = {
  title: "Cookies on this site",
  text: "You decide about everything that is not essential, and you can change your mind through the Cookies link in the footer.",
  necessary: ["Necessary", "Always on", "Security, protection against bots and remembering this choice."],
  analytics: ["Analytics", "Optional", "Google Analytics: pages visited, device and approximate location."],
  current: { denied: "Your current choice: analytics refused.", granted: "Your current choice: analytics accepted." },
  deny: "Refuse analytics",
  grant: "Accept analytics",
  policy: ["Privacy policy", "https://lesis.lat/privacy-policy/"],
};

const TRANSLATIONS: Readonly<Record<string, Copy>> = {
  pt: {
    title: "Cookies neste site",
    text: "Você decide sobre tudo o que não é essencial e pode mudar de ideia pelo link Cookies, no rodapé.",
    necessary: ["Necessários", "Sempre ativos", "Segurança, proteção contra robôs e a lembrança desta escolha."],
    analytics: ["Análise", "Opcional", "Google Analytics: páginas visitadas, dispositivo e localização aproximada."],
    current: { denied: "Sua escolha atual: análise recusada.", granted: "Sua escolha atual: análise aceita." },
    deny: "Recusar análise",
    grant: "Aceitar análise",
    policy: ["Política de privacidade", "https://lesis.lat/pt/privacy-policy/"],
  },
  es: {
    title: "Cookies en este sitio",
    text: "Tú decides sobre todo lo que no es esencial y puedes cambiar de opinión desde el enlace Cookies, en el pie de página.",
    necessary: ["Necesarias", "Siempre activas", "Seguridad, protección contra bots y el recuerdo de esta elección."],
    analytics: ["Analítica", "Opcional", "Google Analytics: páginas visitadas, dispositivo y ubicación aproximada."],
    current: { denied: "Tu elección actual: analítica rechazada.", granted: "Tu elección actual: analítica aceptada." },
    deny: "Rechazar analítica",
    grant: "Aceptar analítica",
    policy: ["Política de privacidad", "https://lesis.lat/es/privacy-policy/"],
  },
};

function element<K extends keyof HTMLElementTagNameMap>(
  name: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(name);
  node.className = className;
  node.append(...children);
  return node;
}

function category([name, status, description]: Copy["necessary"]): HTMLElement {
  return element(
    "li",
    "",
    element("strong", "", name),
    element("span", "cookie-notice-status", status),
    element("p", "", description),
  );
}

function choice(label: string): HTMLButtonElement {
  const button = element("button", "cookie-notice-choice", label);
  button.type = "button";
  return button;
}

export function initCookieNotice(): void {
  const copy = TRANSLATIONS[document.documentElement.lang.slice(0, 2)] ?? ENGLISH;
  const title = element("h2", "cookie-notice-title", copy.title);
  title.id = "cookie-notice-title";
  title.tabIndex = -1;
  const current = element("p", "cookie-notice-current");
  const deny = choice(copy.deny);
  const grant = choice(copy.grant);
  const policy = element("a", "cookie-notice-policy", copy.policy[0]);
  policy.href = copy.policy[1];
  const notice = element(
    "section",
    "cookie-notice",
    title,
    element("p", "", copy.text),
    element("ul", "", category(copy.necessary), category(copy.analytics)),
    current,
    element("div", "cookie-notice-choices", deny, grant),
    policy,
  );
  notice.setAttribute("aria-labelledby", title.id);

  const settings = element("button", "cookie-settings", "Cookies");
  settings.type = "button";
  document.querySelector(".site-footer-legal")?.append(" · ", settings);
  document.body.append(notice);

  const open = (): void => {
    const consent = readConsent();
    current.textContent = consent ? copy.current[consent] : "";
    void notice.offsetWidth;
    notice.classList.add("is-open");
  };
  const choose = (consent: Consent): void => {
    const returnFocus = notice.contains(document.activeElement) && settings.dataset.opened === "true";
    saveConsent(consent);
    notice.classList.remove("is-open");
    if (returnFocus) settings.focus();
  };

  settings.addEventListener("click", () => {
    settings.dataset.opened = "true";
    open();
    title.focus();
  });
  deny.addEventListener("click", () => choose("denied"));
  grant.addEventListener("click", () => choose("granted"));

  const consent = readConsent();
  applyConsent(consent);
  if (!consent) open();
}
