import { vi } from "vitest";

export class FakeObserver {
  static instances: FakeObserver[] = [];
  readonly targets = new Set<Element>();
  readonly callback: IntersectionObserverCallback;
  readonly options: IntersectionObserverInit | undefined;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    FakeObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.targets.add(target);
  }

  unobserve(target: Element): void {
    this.targets.delete(target);
  }

  disconnect(): void {
    this.targets.clear();
  }

  notify(target: Element, isIntersecting: boolean): void {
    if (!this.targets.has(target)) return;
    this.callback([{ target, isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

export function stubObserver(): void {
  FakeObserver.instances = [];
  vi.stubGlobal("IntersectionObserver", FakeObserver);
}

export function notifyAll(target: Element, isIntersecting: boolean): void {
  for (const observer of FakeObserver.instances) observer.notify(target, isIntersecting);
}

export interface FakeMedia {
  matches: boolean;
  change(matches: boolean): void;
}

export function stubMedia(initial: Record<string, boolean> = {}): (query: string) => FakeMedia {
  const lists = new Map<string, FakeMedia & { addEventListener: unknown }>();
  const get = (query: string) => {
    let list = lists.get(query);
    if (!list) {
      const listeners: ((event: { matches: boolean }) => void)[] = [];
      list = {
        matches: initial[query] ?? false,
        addEventListener: (type: string, listener: (event: { matches: boolean }) => void) => {
          if (type === "change") listeners.push(listener);
        },
        change(matches) {
          this.matches = matches;
          for (const listener of listeners) listener({ matches });
        },
      };
      lists.set(query, list);
    }
    return list;
  };
  vi.stubGlobal("matchMedia", get);
  return get;
}

export function setScroll(y: number): void {
  vi.stubGlobal("scrollY", y);
  window.dispatchEvent(new Event("scroll"));
}

export function find<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
