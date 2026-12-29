import { AnimatePresence, motion } from "framer-motion";
import { UserRound, X } from "lucide-react";
import { createPortal } from "react-dom";

import LogoutButton from "./LogoutButton.jsx";

export default function MenuPanel({
  open,
  onClose,
  title = "MUST AoG",
  subtitle = "Portal",
  items = [],
  activeItem,
  onNavigate,
  onProfile,
  profilePhoto,
}) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="menu-backdrop landing-menu-backdrop fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-sm dark:bg-black/70"
          />
          <motion.aside
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 18 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${title} menu`}
            className="menu-surface landing-menu-surface fixed left-4 right-4 top-20 z-[71] mx-auto flex max-h-[calc(100dvh-6rem)] max-w-7xl flex-col overflow-y-auto rounded-[28px] border p-5 shadow-2xl sm:left-6 sm:top-[5.5rem] sm:right-6 sm:p-8 lg:left-8 lg:right-8"
          >
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={onProfile}
                className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15"
                aria-label="Open profile"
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
                aria-label="Close menu"
              >
                <X size={24} />
              </button>
            </div>

            <div className="mt-7 space-y-1">
              {(title || subtitle) && (
                <div className="mb-3 px-4">
                  {title && <p className="text-sm font-extrabold text-white">{title}</p>}
                  {subtitle && (
                    <p className="mt-1 text-[10px] font-semibold tracking-wider text-white/55">
                      {subtitle}
                    </p>
                  )}
                </div>
              )}

              <nav className="flex flex-col gap-1">
                {items.map((item) => {
                  const label = typeof item === "string" ? item : item.label;
                  const Icon = typeof item === "object" ? item.icon : null;
                  const active = activeItem === label;

                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => onNavigate?.(item)}
                      className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left text-[15px] font-bold transition ${
                        active
                          ? "bg-indigo-500/15 text-indigo-200"
                          : "text-white/90 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      {Icon && (
                        <Icon
                          size={21}
                          strokeWidth={2}
                          className="shrink-0"
                        />
                      )}
                      <span className="min-w-0 truncate">{label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <LogoutButton className="mt-auto flex w-full items-center justify-center gap-3 rounded-2xl px-4 py-3.5 text-[15px] font-bold text-white/65 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-60" />
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
