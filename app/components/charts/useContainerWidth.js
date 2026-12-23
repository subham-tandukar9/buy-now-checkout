import { useEffect, useState } from "react";

const DESKTOP_FALLBACK = 1200;

/**
 * The one measure-then-decide rule for "is this box too narrow for the wide
 * layout", shared by the dashboard's grid and every report chart. Pass the ref of
 * the box you want measured: a report chart fills the section it was dropped into,
 * not the viewport it happens to be viewed on. The desktop fallback lets the first
 * paint use the wide layout — guessing narrow and growing is the jitter a
 * measurement should cost you.
 */
export function useContainerWidth(ref) {
  const [width, setWidth] = useState(DESKTOP_FALLBACK);

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return undefined;
    }

    if (typeof ResizeObserver === "undefined") {
      setWidth(window.innerWidth || DESKTOP_FALLBACK);
      return undefined;
    }

    const observer = new ResizeObserver(([entry]) => {
      const inlineSize = inlineSizeFromEntry(entry);

      if (inlineSize) {
        setWidth(inlineSize);
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return width;
}

export function inlineSizeFromEntry(entry) {
  const inlineSize =
    entry?.contentBoxSize?.[0]?.inlineSize ?? entry?.contentRect?.width;

  return inlineSize || null;
}

export const NARROW_BREAKPOINT = 600;

export function isNarrowWidth(width, breakpoint = NARROW_BREAKPOINT) {
  return width <= breakpoint;
}
