import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const CARD_WIDTH = 336;

export default function OnboardingCoachmark({
  open,
  targetId,
  title,
  onDismiss,
  children,
  className = "",
  step = null,
  total = null,
  onDontRemind,
}) {
  const cardRef = useRef(null);
  const [position, setPosition] = useState({
    top: 96,
    left: 16,
    arrow: "top",
    arrowLeft: 24,
  });
  const [targetReady, setTargetReady] = useState(false);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const target = document.getElementById(targetId);
    if (!target) {
      setTargetReady(false);
      return undefined;
    }
    setTargetReady(true);

    const updatePosition = () => {
      const rect = target.getBoundingClientRect();
      const cardHeight = cardRef.current?.offsetHeight || 280;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const left = Math.min(
        Math.max(12, rect.left + rect.width / 2 - CARD_WIDTH / 2),
        Math.max(12, viewportWidth - CARD_WIDTH - 12),
      );
      const below = rect.bottom + cardHeight + 20 <= viewportHeight;
      const targetCenter = rect.left + rect.width / 2;
      setPosition({
        top: below ? rect.bottom + 14 : Math.max(12, rect.top - cardHeight - 14),
        left,
        arrow: below ? "top" : "bottom",
        arrowLeft: Math.min(
          Math.max(18, targetCenter - left),
          CARD_WIDTH - 18,
        ),
      });
    };

    target.classList.add("onboarding-target");
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      target.classList.remove("onboarding-target");
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, targetId]);

  useEffect(() => {
    if (!open) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, onDismiss]);

  if (!open || !targetReady) return null;

  return createPortal(
    <>
      <button
        type="button"
        aria-label="Dismiss onboarding tip"
        onClick={onDismiss}
        className="fixed inset-0 z-[90] cursor-default bg-slate-950/20 backdrop-blur-[1px]"
      />
      <section
        ref={cardRef}
        role="dialog"
        aria-label={title}
        style={{
          top: position.top,
          left: position.left,
          width: `min(${CARD_WIDTH}px, calc(100vw - 24px))`,
        }}
        className={`onboarding-coachmark fixed z-[91] rounded-[24px] border p-4 shadow-2xl ${className}`}
      >
        <span
          aria-hidden="true"
          className={`onboarding-coachmark-arrow absolute h-3 w-3 rotate-45 ${
            position.arrow === "top" ? "-top-1.5" : "-bottom-1.5"
          }`}
          style={{
            left: position.arrowLeft - 6,
          }}
        />
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-300">
          Quick start{step && total ? ` · ${step} of ${total}` : ""}
        </p>
        <h2 className="mt-1 pr-8 text-lg font-extrabold text-slate-900 dark:text-white">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
        {step && total && (
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex gap-1.5" aria-label={`Step ${step} of ${total}`}>
              {Array.from({ length: total }, (_, index) => (
                <span
                  key={index}
                  className={`h-1.5 rounded-full ${
                    index + 1 === step
                      ? "w-5 bg-indigo-600 dark:bg-indigo-400"
                      : "w-1.5 bg-slate-300 dark:bg-slate-600"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-700"
            >
              Got it
            </button>
          </div>
        )}
        {onDontRemind && (
          <button
            type="button"
            onClick={onDontRemind}
            className="mt-3 w-full text-center text-xs font-bold text-slate-500 underline underline-offset-2 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          >
            Don’t remind me again
          </button>
        )}
      </section>
    </>,
    document.body,
  );
}
