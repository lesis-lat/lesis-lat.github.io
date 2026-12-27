export function initLanguageMenu(menu: HTMLElement): void {
  const button = menu.querySelector<HTMLButtonElement>(".langs-btn");
  if (!button) return;

  const setOpen = (open: boolean): void => {
    menu.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  };

  button.addEventListener("click", () => setOpen(!menu.classList.contains("open")));
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.classList.contains("open")) return;
    setOpen(false);
    button.focus();
  });
  menu.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget as Node)) setOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target as Node)) setOpen(false);
  });
}
