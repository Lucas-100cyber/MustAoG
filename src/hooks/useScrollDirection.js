import { useEffect, useState } from "react";

export default function UseScrollDirection() {
  const [scrollState, setScrollState] = useState({
    scrollY: 0,
    direction: "up",
    isAtTop: true,
  });

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;

      ticking = true;

      window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const difference = currentScrollY - lastScrollY;

        setScrollState((previous) => ({
          scrollY: currentScrollY,
          direction:
            Math.abs(difference) >= 3
              ? difference > 0
                ? "down"
                : "up"
              : previous.direction,
          isAtTop: currentScrollY < 10,
        }));

        lastScrollY = currentScrollY;
        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return scrollState;
}