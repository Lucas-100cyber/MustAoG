import { useEffect, useRef, useState } from "react";

const idleDelay = 450;
const directionThreshold = 2;

export default function useScrollDirection() {
  const [scrollState, setScrollState] = useState({
    scrollY: typeof window === "undefined" ? 0 : window.scrollY,
    direction: "up",
    isAtTop: typeof window === "undefined" || window.scrollY < 10,
    isScrolling: false,
  });
  const lastDirectionY = useRef(
    typeof window === "undefined" ? 0 : window.scrollY,
  );

  useEffect(() => {
    let ticking = false;
    let idleTimer;

    const handleScroll = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setScrollState((previous) => ({
          ...previous,
          isScrolling: false,
        }));
      }, idleDelay);

      if (ticking) return;
      ticking = true;

      window.requestAnimationFrame(() => {
        const currentScrollY = Math.max(0, window.scrollY);
        const difference = currentScrollY - lastDirectionY.current;

        setScrollState((previous) => ({
          scrollY: currentScrollY,
          direction:
            Math.abs(difference) >= directionThreshold
              ? difference > 0
                ? "down"
                : "up"
              : previous.direction,
          isAtTop: currentScrollY < 10,
          isScrolling: true,
        }));

        if (Math.abs(difference) >= directionThreshold) {
          lastDirectionY.current = currentScrollY;
        }

        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return scrollState;
}
