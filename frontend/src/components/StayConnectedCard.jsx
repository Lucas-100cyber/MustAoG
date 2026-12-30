import { motion, useReducedMotion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { mustagSocialLinks } from "../lib/mustagLinks.js";

export default function StayConnectedCard() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="neon-mist relative overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-br from-[#0b0e1b] via-[#1e1a4a] to-[#0b0e1b] p-7 text-white shadow-[0_28px_70px_-34px_rgba(30,26,74,0.8)] sm:p-10">
      <div className="hero-mesh pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-indigo-100">Stay connected</p>
          <h2 className="mt-1 text-3xl font-extrabold">Follow our community</h2>
          <p className="mt-2 max-w-xl text-sm text-indigo-100">
            Updates, testimonies and upcoming moments shared across our
            channels.
          </p>
        </div>
        <div className="flex gap-2">
          {mustagSocialLinks.map(({ label, href, icon }) => (
            <motion.a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`Follow MustAG on ${label}`}
              whileHover={shouldReduceMotion ? {} : { scale: 1.08 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.94 }}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[18px] backdrop-blur transition hover:border-white/30 hover:bg-white/20"
            >
              <FontAwesomeIcon icon={icon} aria-hidden="true" />
            </motion.a>
          ))}
        </div>
      </div>
    </div>
  );
}
