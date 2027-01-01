import { motion } from "framer-motion";
import {
  Heart,
  CalendarDays,
  Clock3,
  Radio,
  MapPin,
  MessageCircle,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";

import { formatDate } from "../lib/formatDate.js";

export default function ServiceCard({
  service,
  registered,
  checkInOpen,
  attended,
  attendancePending,
  onCheckIn,
  liked,
  likePending,
  likeCount,
  commentCount,
  onRegister,
  onLike,
  onComments,
  onShare,
  onOpen,
  canManage = false,
  onEdit,
  onDelete,
}) {
  return (
    <motion.article
      layout
      whileTap={{ scale: 0.98 }}
      className="ui-card w-[min(78vw,280px)] shrink-0 overflow-hidden rounded-[26px] border"
    >
      <button type="button" onClick={onOpen} className="group block w-full text-left">
        <div className="relative h-40 overflow-hidden bg-indigo-100 dark:bg-slate-800">
          {service.poster ? (
            <img
              src={service.poster}
              alt={service.title}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-800 to-indigo-950">
              {service.isLiveService ? (
                <Radio size={42} className="text-white/80" />
              ) : (
                <CalendarDays size={42} className="text-white/80" />
              )}
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full border border-white/60 bg-white/85 px-3 py-1 text-xs font-bold capitalize text-indigo-800 shadow-sm backdrop-blur-md">
            {service.isLiveService ? "Live service" : service.category || "Church event"}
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

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        {service.isLiveService && (
          <a
            href="/live-services"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-rose-600 px-3 text-xs font-bold text-white"
          >
            <Radio size={15} />
            {service.liveStatus === "live" ? "Join live now" : "View live service"}
          </a>
        )}
        <button
          type="button"
          onClick={onLike}
          disabled={likePending}
          aria-pressed={liked}
          aria-label={`${liked ? "Unlike" : "Like"} ${service.title}`}
          className={`flex items-center gap-1.5 text-sm font-semibold disabled:opacity-50 ${
            liked
              ? "text-rose-500"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <Heart size={17} fill={liked ? "currentColor" : "none"} />
          {likeCount}
        </button>

        <button
          type="button"
          onClick={onComments}
          aria-label={`Comments on ${service.title}`}
          className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400"
        >
          <MessageCircle size={17} />
          {commentCount}
        </button>

        <button
          type="button"
          onClick={onShare}
          aria-label={`Share ${service.title}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
        >
          <Share2 size={17} />
        </button>

        {!service.isLiveService && (
          <button
            type="button"
            onClick={onRegister}
            className={`ml-auto rounded-full px-3 py-2 text-xs font-bold transition ${
              registered
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                : "bg-indigo-700 text-white hover:bg-indigo-800"
            }`}
          >
            {registered ? "Registered" : "Register for an activity"}
          </button>
        )}
        {!service.isLiveService && (checkInOpen || attended) && (
          <button
            type="button"
            onClick={onCheckIn}
            disabled={attended || attendancePending}
            aria-label={`${attended ? "Attendance recorded for" : "Check in to"} ${service.title}`}
            className={`rounded-full px-3 py-2 text-xs font-bold transition disabled:cursor-default ${
              attended
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-950 dark:hover:text-emerald-300"
            }`}
          >
            {attendancePending ? "Saving..." : attended ? "Attended" : "Check in"}
          </button>
        )}
        {canManage && !service.isLiveService && (
          <>
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${service.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Remove ${service.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
            >
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>
    </motion.article>
  );
}

