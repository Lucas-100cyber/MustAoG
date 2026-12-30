import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  HelpCircle,
  Mail,
  MessageCircle,
  Send,
  Sparkles,
} from "lucide-react";
import useAuth from "../context/useAuth.js";
import { mustagEmail, mustagPhone } from "../lib/mustagLinks.js";
import StayConnectedCard from "./StayConnectedCard.jsx";

const sharedSurface = "ui-card rounded-[26px] border p-5 sm:p-6";

export default function HomeBelowSections() {
  const [suggestion, setSuggestion] = useState("");
  const { user } = useAuth();
  const role = user?.role;
  const isMember = role === "member";

  return (
    <div className="space-y-6">
      <section className={`${sharedSurface} overflow-hidden`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
              Daily devotion
            </p>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
              Strength for today
            </h2>
          </div>
          <Sparkles className="text-indigo-500" size={21} aria-hidden="true" />
        </div>
        <blockquote className="mt-4 max-w-3xl text-sm leading-7 text-slate-700 dark:text-slate-300">
          “The Lord is my strength and my shield; my heart trusts in him, and he
          helps me.”
          <cite className="ml-2 font-bold not-italic text-indigo-700 dark:text-indigo-300">
            Psalm 28:7
          </cite>
        </blockquote>
        <Link
          to="/learn#daily-verse"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200"
        >
          Read and reflect <ArrowRight size={16} />
        </Link>
      </section>

      <StayConnectedCard />

      {isMember && (
        <section className={sharedSurface}>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Mail size={19} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Contact & suggestions
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Reach the fellowship or send a suggestion to the MustAG team.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`mailto:${mustagEmail}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800"
            >
              <Mail size={16} /> Email MustAG
            </a>
            <a
              href={`tel:${mustagPhone}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
            >
              <MessageCircle size={16} /> Call {mustagPhone}
            </a>
          </div>
          <label className="mt-5 block text-sm font-bold text-slate-800 dark:text-slate-200">
            Suggestion
            <textarea
              value={suggestion}
              onChange={(event) => setSuggestion(event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Share an idea or feedback..."
              className="ui-input mt-1.5 w-full resize-y px-4 py-3 font-normal"
            />
          </label>
          <a
            href={`mailto:${mustagEmail}?subject=${encodeURIComponent("MustAG suggestion")}&body=${encodeURIComponent(suggestion)}`}
            aria-disabled={!suggestion.trim()}
            onClick={(event) => {
              if (!suggestion.trim()) event.preventDefault();
            }}
            className={`mt-3 inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ${
              suggestion.trim()
                ? "bg-slate-900 text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900"
                : "cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-white/[0.06] dark:text-slate-500"
            }`}
          >
            <Send size={15} /> Send suggestion by email
          </a>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Your email app will open with the suggestion ready to send.
          </p>
        </section>
      )}

      <section className={sharedSurface} id="help">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200">
            <HelpCircle size={19} />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Help
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Find answers or get help with your MustAG account.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/more#help"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
          >
            Help center <ArrowRight size={15} />
          </Link>
          <Link
            to="/#faq"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
          >
            Frequently asked questions
          </Link>
        </div>
      </section>
    </div>
  );
}
