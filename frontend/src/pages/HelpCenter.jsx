import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  LifeBuoy,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Settings,
} from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import PageHeading from "../components/PageHeading.jsx";
import useAuth from "../context/useAuth.js";
import { getRolePaths } from "../lib/rolePaths.js";
import { mustagEmail, mustagPhone, mustagWhatsApp } from "../lib/mustagLinks.js";

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";

const articles = [
  {
    id: "account",
    category: "Account",
    question: "How do I complete my profile and connect my department or cell?",
    answer:
      "Open Settings from the topbar profile menu or Quick access. Work through each profile step to add your phone number, departments, cell group, and other details. You can skip a step and return later. Adding a department or cell connects you to its directory page, announcements, and community chat.",
  },
  {
    id: "photo",
    category: "Account",
    question: "How do I change my profile photo or password?",
    answer:
      "Tap your profile picture in the topbar to choose an avatar or upload a picture. To change your password, open Settings and choose Change password. Password changes require your current password.",
  },
  {
    id: "birthday",
    category: "Birthdays",
    question: "How do birthday reminders and posts work?",
    answer:
      "Add your date of birth in Settings. Seven days before your birthday, MustAG prompts you to prepare a caption and photo for your birthday post. You can also prepare it from the Birthdays section on your home page. If you skip, a default birthday message is posted. Enable notifications in Settings to receive reminder alerts on supported devices.",
  },
  {
    id: "services",
    category: "Services",
    question: "How do I register for an activity or check in to a service?",
    answer:
      "Open a service card on your home or Services tab. In the expanded card, use Register for an activity at the top of the comments section to submit the activity you will showcase. When check-in is open, use the Check in button on the service card to record attendance.",
  },
  {
    id: "cells",
    category: "Cells & departments",
    question: "Why can’t I see a department directory?",
    answer:
      "Department directories are visible only for departments you belong to, lead, or hold an office in, plus church administrators and secretaries. If you need access to another department, ask an administrator to update your department or office assignment.",
  },
  {
    id: "leadership",
    category: "Cells & departments",
    question: "Who are the cell and department offices?",
    answer:
      "Cells and departments each have a chair, secretary, and treasurer. Church leadership also includes the chair, vice chair, secretary, vice secretary, treasurer, cell directors, media director, chief usher, prayer director, and department directors. Church administrators manage appointments on the Leadership page.",
  },
  {
    id: "games",
    category: "Games & prayer",
    question: "How do I play a game with another member or a cell?",
    answer:
      "Open Learn and choose a game, then create a room to invite another member or share a room code. Cell directors and administrators can configure cell rooms, and cell members can compete with other cell members or other cell rooms. In Prayer Warrior you can also find a random active prayer partner, optionally within your cell.",
  },
  {
    id: "notifications",
    category: "Notifications",
    question: "How do I turn on push notifications?",
    answer:
      "Open Settings and use the Notifications section to enable birthday reminders. On the installed Android or iOS app, push notifications are delivered through the device notification service after you allow them. Inbox announcements are always visible under Updates.",
  },
  {
    id: "offline",
    category: "General",
    question: "Can I use MustAG offline?",
    answer:
      "If your network drops, an offline banner appears with a dismiss button. Pages that were already loaded may remain visible, but sending messages, registering for activities, or saving synced notes requires a connection.",
  },
  {
    id: "feedback",
    category: "Support",
    question: "How do I report a problem or send a complaint?",
    answer:
      "Use the floating feedback button on any page or open the Feedback center from More. Choose Feedback, Issue report, or Complaint, then submit a subject and message. Church administrators, superadmins, and secretaries review submissions and can reply; you can follow up under My messages.",
  },
  {
    id: "resources",
    category: "Resources",
    question: "Where can I download the MustAG or hymnbook apps?",
    answer:
      "Open More and scroll to Resources to share the MustAG app link or download the MustAG Android APK and the Hymnbook Android APK.",
  },
];

export default function HelpCenter() {
  const { user } = useAuth();
  const paths = getRolePaths(user?.role);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("account");

  const filteredArticles = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return articles;
    return articles.filter((article) =>
      `${article.category} ${article.question} ${article.answer}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query]);

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 lg:pb-10 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-5xl">
        <Header title="Help center" backPath="/more" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Help center"
            title="How can we help?"
            description="Answers to common questions about your account, community, services, and support."
            icon={CircleHelp}
          />

          <section className={cardClass}>
            <label className="block text-sm font-bold">
              Search help articles
              <div className="relative mt-1.5">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search account, cells, games, notifications..."
                  className="ui-input w-full py-3 pl-11 pr-4 text-sm"
                />
              </div>
            </label>
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            <Link
              to="/feedback"
              className={`${cardClass} transition hover:-translate-y-0.5 hover:border-indigo-300`}
            >
              <MessageCircle size={21} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="mt-3 font-extrabold">Feedback center</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Send feedback, report issues, or track replies from MustAG.
              </p>
            </Link>
            <Link
              to={paths.settings}
              className={`${cardClass} transition hover:-translate-y-0.5 hover:border-indigo-300`}
            >
              <Settings size={21} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="mt-3 font-extrabold">Profile settings</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Complete your profile, connect a department or cell, and manage notifications.
              </p>
            </Link>
            <Link
              to="/learn"
              className={`${cardClass} transition hover:-translate-y-0.5 hover:border-indigo-300`}
            >
              <BookOpen size={21} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="mt-3 font-extrabold">Faith & games</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Open devotions, interactive Bible games, rooms, and prayer tools.
              </p>
            </Link>
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <LifeBuoy size={19} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="text-lg font-extrabold">Frequently asked questions</h2>
            </div>
            {filteredArticles.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-5 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
                No articles match “{query}”. Try another search or send us a message
                in the Feedback center.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-white/[0.07]">
                {filteredArticles.map((article) => {
                  const open = openId === article.id;
                  return (
                    <article key={article.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenId(open ? "" : article.id)}
                        aria-expanded={open}
                        className="flex w-full items-start justify-between gap-3 text-left"
                      >
                        <span>
                          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                            {article.category}
                          </span>
                          <span className="mt-1 block font-bold text-slate-900 dark:text-white">
                            {article.question}
                          </span>
                        </span>
                        <ChevronDown
                          size={18}
                          className={`mt-1 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`}
                        />
                      </button>
                      {open && (
                        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {article.answer}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <Phone size={19} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="text-lg font-extrabold">Still need help?</h2>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Reach the MustAG team directly and include a short description of your question.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`mailto:${mustagEmail}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800"
              >
                <Mail size={15} /> {mustagEmail}
              </a>
              <a
                href={`tel:${mustagPhone}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
              >
                <Phone size={15} /> {mustagPhone}
              </a>
              <a
                href={mustagWhatsApp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
              >
                <MessageCircle size={15} /> WhatsApp channel
              </a>
            </div>
          </section>
        </main>
      </div>
      <Navibar />
    </div>
  );
}
