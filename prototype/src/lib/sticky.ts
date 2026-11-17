import { type RefObject, useLayoutEffect } from "react";

// Publishes an element's height as a CSS variable on <html>, so other sticky elements
// (and scroll-margins) can sit just below it. Reports 0 when the element isn't sticky,
// e.g. the top navigation on phones.
export function useStickyHeight(ref: RefObject<HTMLElement>, variable: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => {
      const sticky = getComputedStyle(el).position === "sticky";
      root.style.setProperty(variable, `${sticky ? el.offsetHeight : 0}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      root.style.setProperty(variable, "0px");
    };
  }, [ref, variable]);
}
