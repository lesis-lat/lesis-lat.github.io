export function initHowSteps(root: ParentNode = document): void {
  const stage = root.querySelector<HTMLElement>(".stage");
  if (!stage) return;
  const shots = stage.querySelectorAll<HTMLElement>(".shot");
  const steps = root.querySelectorAll<HTMLElement>(".steps-txt .step");

  const show = (current: number): void => {
    if (stage.dataset.step === String(current)) return;
    stage.dataset.step = String(current);
    for (const shot of shots) {
      const index = Number(shot.dataset.n);
      shot.classList.toggle("on", index === current);
      shot.classList.toggle("past", index < current);
    }
    for (const step of steps) step.classList.toggle("on", Number(step.dataset.s) === current);
    stage.classList.remove("flip");
    void stage.offsetWidth;
    stage.classList.add("flip");
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) show(Number((entry.target as HTMLElement).dataset.s));
      }
    },
    { rootMargin: "-45% 0px -45% 0px" },
  );
  for (const step of steps) observer.observe(step);
}
