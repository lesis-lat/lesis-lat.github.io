export function supportsPointerEffect(): boolean {
  return (
    window.matchMedia("(pointer:fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function loadOnFirstPointerMove(load: () => Promise<unknown>): void {
  if (!supportsPointerEffect()) return;
  window.addEventListener("pointermove", () => void load(), { once: true, passive: true });
}
