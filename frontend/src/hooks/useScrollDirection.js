import { useEffect, useRef, useState } from "react";

const directionThreshold = 8;
const directionReversalThreshold = 4;
const idleDelay = 450;
const topEnterThreshold = 8;
const topLeaveThreshold = 24;

export default function useScrollDirection() {
  const [scrollState, setScrollState] = useState({
    scrollY: typeof window === "undefined" ? 0 : window.scrollY,
    direction: "up",
    isAtTop: typeof window === "undefined" || window.scrollY < topLeaveThreshold,
    isScrolling: false,
  });
  const lastDirectionY = useRef(
    typeof window === "undefined" ? 0 : window.scrollY,
  );
  const lastDirection = useRef("up");
  const hasDirection = useRef(false);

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
        const isReversing = hasDirection.current && (
          (lastDirection.current === "down" && difference < 0) ||
          (lastDirection.current === "up" && difference > 0)
        );
        const threshold = isReversing
          ? directionReversalThreshold
          : directionThreshold;

        if (Math.abs(difference) >= threshold) {
          lastDirectionY.current = currentScrollY;
          lastDirection.current = difference > 0 ? "down" : "up";
          hasDirection.current = true;
        }

        setScrollState((previous) => ({
          scrollY: currentScrollY,
          direction:
            Math.abs(difference) >= threshold
              ? difference > 0
                ? "down"
                : "up"
              : previous.direction,
          isAtTop: previous.isAtTop
            ? currentScrollY < topLeaveThreshold
            : currentScrollY < topEnterThreshold,
          isScrolling: true,
        }));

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
