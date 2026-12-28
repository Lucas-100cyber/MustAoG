
import { AnimatePresence, motion } from "framer-motion";
import {
  UserRound,
  X,
} from "lucide-react";

import { useEffect } from "react";
import { createPortal } from "react-dom";

import LogoutButton from "./LogoutButton.jsx";

export default function MenuPanel({
  open,
  onClose,
  title = "",
  subtitle = "",
  items = [],
  activeItem,
  onNavigate,
  onProfile,
  profilePhoto,
}) {
  // Toggle the push menu state
  useEffect(() => {
    document.body.classList.toggle("menu-drawer-open", open);

    return () => {
      document.body.classList.remove("menu-drawer-open");
      document.body.classList.remove("menu-dragging");
    };
  }, [open]);

  // Swipe-to-close on the foreground application
  useEffect(() => {
    if (!open) return;

    const app = document.getElementById("root");

    if (!app) return;

    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let dragging = false;
    let horizontal = false;

    const handlePointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      if (
        event.target.closest(
          "button, a, input, textarea, select, [role='button']"
        )
      ) {
        return;
      }

      startX = event.clientX;
      startY = event.clientY;
      currentX = 0;
      dragging = true;
      horizontal = false;
    };

    const handlePointerMove = (event) => {
      if (!dragging) return;

      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;

      if (!horizontal) {
        if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) {
          return;
        }

        if (Math.abs(deltaY) > Math.abs(deltaX)) {
          dragging = false;
          return;
        }

        horizontal = true;
        document.body.classList.add("menu-dragging");
      }

      if (deltaX < 0) {
        currentX = Math.max(deltaX, -window.innerWidth * 0.8);
      } else {
        currentX = 0;
      }

      app.style.setProperty(
        "--menu-drag-x",
        `${currentX}px`
      );
    };

    const resetDrag = () => {
      dragging = false;

      document.body.classList.remove("menu-dragging");

      app.style.removeProperty("--menu-drag-x");
    };

    const handlePointerUp = () => {
      if (!dragging) return;

      const shouldClose = horizontal && currentX < -85;

      resetDrag();

      if (shouldClose) {
        onClose?.();
      }

      horizontal = false;
    };

    app.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", resetDrag);

    return () => {
      resetDrag();

      app.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", resetDrag);
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${title || "Navigation"} menu`}
          className="menu-drawer flex flex-col text-white"
        >
          {/* Menu content stays within the exposed area */}
          <div className="menu-drawer-content flex h-full flex-col p-4 sm:p-5">

            {/* Top controls */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onProfile}
                aria-label="Open profile"
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  overflow-hidden rounded-full
                  border border-white/15
                  bg-white/10 text-white
                  transition hover:bg-white/20
                "
              >
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound size={21} />
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-full text-white
                  transition hover:bg-white/15
                  active:scale-90
                "
              >
                <X size={23} />
              </button>
            </div>

            {/* Heading */}
            {(title || subtitle) && (
              <div className="mb-4 mt-7 px-2">
                {title && (
                  <p className="text-sm font-extrabold">
                    {title}
                  </p>
                )}

                {subtitle && (
                  <p className="mt-1 text-[10px] tracking-wider text-white/60">
                    {subtitle}
                  </p>
                )}
              </div>
            )}

            {/* Navigation */}
            <nav className="mt-7 flex flex-col gap-2">
              {items.map((item) => {
                const label =
                  typeof item === "string"
                    ? item
                    : item.label;

                const Icon =
                  typeof item === "object"
                    ? item.icon
                    : null;

                const active = activeItem === label;

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onNavigate?.(item)}
                    className={`
                      menu-drawer-item
                      ${active ? "active" : ""}
                      text-sm sm:text-[15px]
                      font-bold
                    `}
                  >
                    {Icon && (
                      <Icon
                        size={21}
                        strokeWidth={2}
                        className="shrink-0"
                      />
                    )}

                    <span className="min-w-0 truncate">
                      {label}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Logout */}
            <div className="mt-auto pt-8">
              <LogoutButton
                className="
                  flex w-full items-center
                  justify-center gap-3
                  rounded-xl px-4 py-3.5
                  text-sm font-bold text-white/90
                  transition hover:bg-white/10
                  active:scale-95
                  disabled:opacity-60
                "
              />
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>,
    document.body
  );
}
