import { motion } from "framer-motion";
import { Heart, CalendarDays, Clock3, MapPin } from "lucide-react";

export default function ServiceCard({ service, registered, liked, onRegister, onLike, onOpen }) {
  return (
    <motion.article
      layout
      whileTap={{ scale: 0.98 }}
      className="ui-card w-[275px] shrink-0 overflow-hidden rounded-[26px] border border-[#e4e1f4]/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <button onClick={onOpen} className="block w-full text-left">
        <div className="relative h-40 overflow-hidden bg-indigo-100 dark:bg-slate-800">
          {service.poster ? (
            <img
              src={service.poster}
              alt={service.title}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-indigo-700 to-violet-500">
              <CalendarDays size={42} className="text-white/80" />
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold capitalize text-indigo-800 backdrop-blur">
            {service.category || "Church event"}
          </span>
        </div>

        <div className="p-4">
          <h3 className="line-clamp-1 font-bold text-slate-900 dark:text-white">
            {service.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {service.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <CalendarDays size={14} />
              {formatDate(service.date)}
            </span>

            <span className="flex items-center gap-1">
              <Clock3 size={14} />
              {service.time || "Time TBD"}
            </span>

            {(service.location || service.venue) && (
              <span className="flex items-center gap-1">
                <MapPin size={14} />
                {service.location || service.venue}
              </span>
            )}
          </div>
        </div>
      </button>

      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        <button
          onClick={onLike}
          className={`flex items-center gap-1.5 text-sm font-semibold ${
            liked
              ? "text-rose-500"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <Heart size={17} fill={liked ? "currentColor" : "none"} />
          {service.likes || 0}
        </button>

        <button
          onClick={onRegister}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            registered
              ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              : "bg-indigo-700 text-white hover:bg-indigo-800"
          }`}
        >
          {registered ? "Registered" : "Register"}
        </button>
      </div>
    </motion.article>
  );
}

export const formatDate = (date) => {
  if (!date) return "Date TBD";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date TBD";
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};