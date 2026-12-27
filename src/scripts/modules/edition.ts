const REVEAL_OPTIONS: IntersectionObserverInit = { threshold: 0.2, rootMargin: "0px 0px -5% 0px" };

export function initChromeHeader(header: HTMLElement): void {
  const sections = [...document.querySelectorAll<HTMLElement>("[data-chrome]")].filter((el) => el !== header);
  let frame = 0;

  const update = (): void => {
    frame = 0;
    const probe = header.offsetHeight / 2;
    const current = sections.findLast((section) => {
      const box = section.getBoundingClientRect();
      return box.top <= probe && box.bottom > probe;
    });
    header.classList.toggle("is-scrolled", window.scrollY > 40);
    if (current?.dataset.chrome) header.dataset.chrome = current.dataset.chrome;
  };
  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();
}

export function initNavToggle(): void {
  const toggle = document.querySelector<HTMLButtonElement>(".site-menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  const setOpen = (open: boolean): void => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = (open ? toggle.dataset.labelClose : toggle.dataset.labelOpen) ?? "";
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (event) => {
    if ((event.target as Element).closest("a")) setOpen(false);
  });
}

export function initLanguageMenu(): void {
  const menu = document.querySelector<HTMLDetailsElement>("details.site-lang");
  if (!menu) return;
  const compact = window.matchMedia("(max-width: 760px)");

  const layout = (): void => {
    menu.classList.toggle("is-inline", compact.matches);
    menu.open = compact.matches;
  };
  layout();
  compact.addEventListener("change", layout);
  document.addEventListener("click", (event) => {
    if (!compact.matches && !menu.contains(event.target as Node)) menu.open = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open || compact.matches) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  });
}

export function initReveal(): void {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, REVEAL_OPTIONS);
  for (const element of document.querySelectorAll(".reveal")) observer.observe(element);
}
