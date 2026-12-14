import { AnimatePresence, motion } from "framer-motion";
import { UserRound, X } from "lucide-react";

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
  return (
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
            className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 18 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            role="dialog"
            aria-label={`${title} menu`}
            className="fixed bottom-4 left-4 right-4 top-4 z-[71] mx-auto flex max-w-[390px] flex-col overflow-hidden rounded-[32px] bg-[#1f4f4a] p-5 text-white shadow-[0_24px_80px_rgba(2,6,23,.45)] sm:bottom-6 sm:top-6"
          >
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={onProfile}
                className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15"
                aria-label="Open profile"
              >
                {profilePhoto ? (
                  <img src={profilePhoto} alt="" className="h-full w-full object-cover" />
                ) : (
                  <UserRound size={21} />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10"
                aria-label="Close menu"
              >
                <X size={24} />
              </button>
            </div>

            <div className="mt-7 space-y-1">
              <div className="mb-3 px-4">
                <p className="text-sm font-extrabold">{title}</p>
                <p className="mt-1 text-[10px] tracking-wider text-white/60">{subtitle}</p>
              </div>
              {items.map((item) => {
                const label = typeof item === "string" ? item : item.label;
                const Icon = typeof item === "object" ? item.icon : null;
                const active = activeItem === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onNavigate(item)}
                    className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left text-[15px] font-bold transition ${
                      active ? "bg-white/10 text-white" : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    {Icon && <Icon size={21} strokeWidth={2} />}
                    {label}
                  </button>
                );
              })}
            </div>

            <LogoutButton
              className="mt-auto flex w-full items-center justify-center gap-3 rounded-2xl px-4 py-3.5 text-[15px] font-bold text-white/90 hover:bg-white/10 disabled:opacity-60"
            />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
