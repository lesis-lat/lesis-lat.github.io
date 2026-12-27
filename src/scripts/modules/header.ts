const SCROLL_THRESHOLD = 8;

export function initStickyHeader(header: HTMLElement): void {
  const update = (): void => {
    header.classList.toggle("is-scrolled", window.scrollY > SCROLL_THRESHOLD);
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
}

export function initMenu(header: HTMLElement): void {
  const button = header.querySelector<HTMLButtonElement>(".menu-btn");
  if (!button) return;

  const setOpen = (open: boolean): void => {
    header.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    header.style.setProperty("--hh", `${header.getBoundingClientRect().height}px`);
  };

  button.addEventListener("click", () => setOpen(!header.classList.contains("open")));
  for (const link of header.querySelectorAll("nav a")) link.addEventListener("click", () => setOpen(false));
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
  window.matchMedia("(min-width:961px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}
