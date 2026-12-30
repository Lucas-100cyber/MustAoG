import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Archive,
  CalendarDays,
  Clock3,
  FileText,
  Home,
  MapPin,
  Megaphone,
  Plus,
  Settings,
  Trash2,
  Users,
  Sparkles,
} from "lucide-react";

import Header from "./Header.jsx";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";
import Navibar from "./Navibar.jsx";
import PageHeading from "./PageHeading.jsx";
import SectionHeading from "./SectionHeading.jsx";
import Shortcut from "./Shortcut.jsx";
import ServiceArchive from "./ServiceArchive.jsx";
import HomeBelowSections from "./HomeBelowSections.jsx";
import useAuth from "../context/useAuth.js";
import useUnreadNotifications from "../hooks/useUnreadNotifications.js";
import useDailyDevotionUnread from "../hooks/useDailyDevotionUnread.js";
import { getProfileProgress } from "../lib/profileStatus.js";
import timeBasedGreeting from "../utils/greeting.js";
import {
  createRecord,
  deleteRecord,
  getRecords,
} from "../lib/authApi.js";

export default function RoleWorkspace({
  eyebrow = "Workspace",
  title,
  description,
  portalLabel,
  basePath,
  privateSection = "profile",
  privateTabLabel = "Notes",
  privateEmptyText = "No internal notes posted yet.",
  leadershipPath,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const { unreadCount, markRead } = useUnreadNotifications();
  const {
    unreadCount: devotionUnreadCount,
    markRead: markDevotionRead,
  } = useDailyDevotionUnread();

  const [search, setSearch] = useState("");
  const routeTab = (() => {
    const requestedTab = searchParams.get("tab")?.toLowerCase();
    return ["services", "announcements"].includes(requestedTab)
      ? requestedTab
      : "home";
  })();
  const navigationKey = `${location.key}:${location.pathname}:${location.search}`;
  const [tabSelection, setTabSelection] = useState(() => ({
    navigationKey,
    tab: routeTab,
  }));
  const activeTab =
    tabSelection.navigationKey === navigationKey ? tabSelection.tab : routeTab;
  const setActiveTab = (tab) => setTabSelection({ navigationKey, tab });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [services, setServices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notes, setNotes] = useState([]);

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceArchiveView, setServiceArchiveView] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    semester: "",
    description: "",
  });
  const [serviceError, setServiceError] = useState("");
  const [savingService, setSavingService] = useState(false);

  const [noteForm, setNoteForm] = useState({ title: "", body: "" });
  const [noteError, setNoteError] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getRecords("services").catch(() => []),
      getRecords("announcements").catch(() => []),
      getRecords(privateSection).catch(() => []),
    ])
      .then(([serviceRows, announcementRows, noteRows]) => {
        if (!active) return;
        setServices(Array.isArray(serviceRows) ? serviceRows : []);
        setAnnouncements(Array.isArray(announcementRows) ? announcementRows : []);
        setNotes(Array.isArray(noteRows) ? noteRows : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [privateSection]);

  useEffect(() => {
    if (activeTab === "announcements") markRead();
  }, [activeTab, markRead]);

  const tabs = useMemo(
    () => [
      { id: "home", label: "Home", icon: Home },
      { id: "services", label: "Services", icon: CalendarDays },
      { id: "announcements", label: "Announcements", icon: Megaphone },
      { id: "notes", label: privateTabLabel, icon: FileText },
    ],
    [privateTabLabel]
  );

  const profileProgress = getProfileProgress(user);
  const profilePendingCount = user
    ? profileProgress.totalSteps - profileProgress.completedSteps
    : 0;
  const homeActions = [
    { label: "Services", icon: CalendarDays, tab: "services", badge: loading ? 0 : services.length, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" },
    { label: "Updates", icon: Megaphone, tab: "announcements", badge: unreadCount, badgeLabel: "unread", color: "bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200" },
    { label: "Devotions", icon: BookOpen, href: "/learn", badge: devotionUnreadCount, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" },
    { label: "Settings", icon: Settings, href: `${basePath}/settings`, badge: profilePendingCount, badgeLabel: "to complete", color: "bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200" },
  ];
  const firstName = user?.fullName?.split(" ")[0] || "Administrator";
  const roleLabel = user?.role?.replace(/-/g, " ") || "Administrator";
  const isChurchWideRole = ["secretary", "church-admin", "superadmin"].includes(user?.role);
  const normalizedSearch = search.trim().toLowerCase();
  const visibleServices = services
    .filter((service) =>
      !normalizedSearch ||
      [service.title, service.description, service.location, service.venue]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedSearch)),
    )
    .sort((left, right) =>
      `${left.date || "9999"} ${left.time || ""}`.localeCompare(
        `${right.date || "9999"} ${right.time || ""}`,
      ),
    );
  const activeTabLabel = tabs.find((tab) => tab.id === activeTab)?.label || title;
  const handleHomeAction = (action) => {
    if (action.label === "Devotions") markDevotionRead();
    if (action.href) {
      navigate(action.href);
    } else if (action.tab === "leadership" && leadershipPath) {
      navigate(leadershipPath);
    } else if (action.tab === "new-service") {
      setActiveTab("services");
      setServiceModalOpen(true);
    } else if (action.tab === "settings") {
      navigate(`${basePath}/settings`);
    } else {
      setActiveTab(action.tab);
    }
  };

  const handleCreateService = async (event) => {
    event.preventDefault();
    setServiceError("");
    if (!serviceForm.title.trim() || !serviceForm.date || !serviceForm.semester.trim()) {
      setServiceError("Add a title, date, and semester.");
      return;
    }
    setSavingService(true);
    try {
      const saved = await createRecord("services", {
        title: serviceForm.title.trim(),
        date: serviceForm.date,
        time: serviceForm.time,
        location: serviceForm.location.trim(),
        semester: serviceForm.semester.trim(),
        description: serviceForm.description.trim(),
        convenerId: user?.id || "",
        convenerName: user?.fullName || "",
      });
      setServices((current) => [saved, ...current]);
      setServiceForm({
        title: "",
        date: "",
        time: "",
        location: "",
        semester: "",
        description: "",
      });
      setServiceModalOpen(false);
    } catch (submitError) {
      setServiceError(submitError.message);
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (id) => {
    setError("");
    try {
      await deleteRecord("services", id);
      setServices((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleCreateNote = async (event) => {
    event.preventDefault();
    setNoteError("");
    if (!noteForm.title.trim() || !noteForm.body.trim()) {
      setNoteError("Add both a title and note details.");
      return;
    }
    setSavingNote(true);
    try {
      const saved = await createRecord(privateSection, {
        title: noteForm.title.trim(),
        body: noteForm.body.trim(),
      });
      setNotes((current) => [saved, ...current]);
      setNoteForm({ title: "", body: "" });
    } catch (submitError) {
      setNoteError(submitError.message);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id) => {
    setNoteError("");
    try {
      await deleteRecord(privateSection, id);
      setNotes((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setNoteError(deleteError.message);
    }
  };

  const cardClass = "ui-card rounded-[24px] border";

  const inputClass = "ui-input mt-1.5 w-full px-4 py-3 text-sm";

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 transition-colors dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header />

        <main className="px-4 pb-8 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="space-y-8"
          >
            {activeTab === "home" ? (
              <PageHeading
                eyebrow={eyebrow}
                title={`${timeBasedGreeting()}, ${firstName}!`}
                description={description}
                icon={Sparkles}
              />
            ) : (
              <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6`}>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
                    {portalLabel}
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {activeTabLabel}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {activeTab === "services"
                      ? "Plan and review upcoming gatherings."
                      : activeTab === "announcements"
                        ? "Stay up to date with community notices."
                        : activeTab === "notes"
                          ? `Keep your ${privateTabLabel.toLowerCase()} organized.`
                          : "Manage your workspace and preferences."}
                  </p>
                </div>
              </section>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {error}
              </p>
            )}

            {activeTab === "home" && (
              <div className="space-y-8">
                <section>
                  <SectionHeading
                    title="Quick access"
                    subtitle="Services, updates, devotions, and settings"
                  />
                  <div className="grid grid-cols-4 gap-3 sm:flex sm:flex-wrap sm:items-start sm:gap-10 lg:gap-14">
                    {homeActions.map((action) => (
                      <Shortcut
                        key={action.label}
                        label={action.label}
                        icon={action.icon}
                        badge={action.badge}
                        badgeLabel={action.badgeLabel}
                        color={action.color}
                        onClick={() => handleHomeAction(action)}
                      />
                    ))}
                  </div>
                </section>

                <section>
                  <SectionHeading
                    title="Coming up"
                    subtitle="Published gatherings and upcoming services"
                  />
                  {loading ? (
                    <div className="flex gap-4 overflow-hidden">
                      {[0, 1, 2].map((item) => (
                        <div key={item} className="skeleton h-64 w-[min(78vw,280px)] shrink-0 rounded-[26px]" />
                      ))}
                    </div>
                  ) : visibleServices.length > 0 ? (
                    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
                      {visibleServices.slice(0, 6).map((service) => (
                        <article
                          key={service.id}
                          className="ui-card w-[min(78vw,280px)] shrink-0 overflow-hidden ui-card rounded-[26px] border"
                        >
                          <div className="h-40 overflow-hidden bg-gradient-to-br from-slate-800 to-indigo-950">
                            {service.poster ? (
                              <img
                                src={service.poster}
                                alt={service.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <CalendarDays size={42} className="text-white/80" />
                              </div>
                            )}
                          </div>
                          <div className="p-4">
                            <h3 className="line-clamp-1 font-bold text-slate-900 dark:text-white">
                              {service.title}
                            </h3>
                            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                              {service.description || "Details to be announced."}
                            </p>
                            <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <CalendarDays size={14} className="text-indigo-500" />
                              {service.date || "Date TBD"}
                              {service.time ? ` · ${service.time}` : ""}
                            </p>
                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                              {service.semester || "Semester not recorded"}
                            </p>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className={`${cardClass} p-8 text-center`}>
                      <CalendarDays size={30} className="mx-auto text-indigo-400" />
                      <p className="mt-3 font-bold">
                        {normalizedSearch ? "No services match your search" : "No upcoming services yet"}
                      </p>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {normalizedSearch
                          ? "Try another title, location, or description."
                          : "Schedule a gathering to keep your community informed."}
                      </p>
                    </div>
                  )}
                </section>

                <section className={`grid gap-5 ${isChurchWideRole ? "" : "lg:grid-cols-2"}`}>
                  {!isChurchWideRole && (
                    <div className={`${cardClass} p-5 sm:p-6`}>
                      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        <Users size={20} />
                      </div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Workspace focus</p>
                      <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                        {title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                        Your {roleLabel} workspace brings services, community updates, and role notes together in one place.
                      </p>
                    </div>
                  )}

                  <div className={`${cardClass} p-5 sm:p-6`}>
                    <div className="mb-4 flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-lg font-extrabold tracking-tight">Recent notices</h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Latest fellowship updates</p>
                      </div>
                    </div>
                    {announcements.length === 0 ? (
                      <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
                        No announcements published yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                        {announcements.slice(0, 3).map((item) => (
                          <article key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                            <h3 className="font-bold text-slate-900 dark:text-white">{item.title}</h3>
                            {item.body && (
                              <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{item.body}</p>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <HomeBelowSections />
              </div>
            )}

            {/* SERVICES */}
            {activeTab === "services" && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight">Services & gatherings</h2>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      Schedule and manage community events
                    </p>
                  </div>
                  {["secretary", "church-admin", "superadmin"].includes(user?.role) && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setServiceArchiveView(false)}
                        aria-pressed={!serviceArchiveView}
                        className={`rounded-full px-3.5 py-2 text-sm font-bold ${
                          !serviceArchiveView
                            ? "bg-indigo-700 text-white"
                            : "border border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
                        }`}
                      >
                        Upcoming
                      </button>
                      <button
                        type="button"
                        onClick={() => setServiceArchiveView(true)}
                        aria-pressed={serviceArchiveView}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ${
                          serviceArchiveView
                            ? "bg-indigo-700 text-white"
                            : "border border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
                        }`}
                      >
                        <Archive size={15} />
                        Archive
                      </button>
                    </div>
                  )}
                </div>

                <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">
                  Search services
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search title, location, or details"
                    className={inputClass}
                  />
                </label>

                {serviceArchiveView ? (
                  <ServiceArchive />
                ) : (
                <>
                <Button onClick={() => setServiceModalOpen(true)}>
                  <Plus size={16} />
                  New service
                </Button>
                {visibleServices.length === 0 ? (
                  <div className={`${cardClass} p-10 text-center`}>
                    <CalendarDays size={32} className="mx-auto text-indigo-400" />
                    <p className="mt-3 font-bold">
                      {normalizedSearch ? "No services match your search" : "No services scheduled yet"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {normalizedSearch
                        ? "Try another title, location, or description."
                        : "Create your first gathering to keep everyone informed."}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {visibleServices.map((service) => (
                      <article key={service.id} className={`${cardClass} flex flex-col p-5`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-lg font-extrabold text-slate-900 dark:text-white">
                              {service.title}
                            </h3>
                            {service.description && (
                              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                {service.description}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(service.id)}
                            aria-label={`Remove ${service.title}`}
                            className="shrink-0 rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#e5e7eb]/70 pt-3.5 text-xs font-medium text-slate-500 dark:border-white/[0.08] dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={14} className="text-indigo-500" />
                            {service.date || "Date TBD"}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 size={14} className="text-indigo-500" />
                            {service.time || "Time TBD"}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={14} className="text-indigo-500" />
                            {service.location || service.venue || "Location TBD"}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                </>
                )}
              </section>
            )}

            {/* ANNOUNCEMENTS */}
            {activeTab === "announcements" && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">Community announcements</h2>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    Updates published by the secretary office
                  </p>
                </div>
                {announcements.length === 0 ? (
                  <div className={`${cardClass} p-10 text-center`}>
                    <Megaphone size={32} className="mx-auto text-indigo-400" />
                    <p className="mt-3 font-bold">No announcements yet</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Published notices will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {announcements.map((item) => (
                      <article key={item.id} className={`${cardClass} flex items-start gap-3.5 p-5`}>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          <Megaphone size={18} />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </h3>
                          {item.body && (
                            <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {item.body}
                            </p>
                          )}
                          {item.createdAt && (
                            <p className="mt-2 text-xs text-slate-400">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* ROLE-PRIVATE NOTES */}
            {activeTab === "notes" && (
              <section className="grid gap-5 lg:grid-cols-[380px_1fr]">
                <form onSubmit={handleCreateNote} className={`${cardClass} h-fit p-6`}>
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Add {privateTabLabel.toLowerCase()}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Saved privately for your workspace role.
                  </p>
                  <div className="mt-4 space-y-4">
                    <label className="block text-sm font-bold">
                      Title
                      <input
                        value={noteForm.title}
                        onChange={(event) =>
                          setNoteForm((current) => ({ ...current, title: event.target.value }))
                        }
                        placeholder="Short summary"
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-bold">
                      Details
                      <textarea
                        rows={4}
                        value={noteForm.body}
                        onChange={(event) =>
                          setNoteForm((current) => ({ ...current, body: event.target.value }))
                        }
                        placeholder="Action items, attendance notes, or follow-ups..."
                        className={inputClass}
                      />
                    </label>
                    {noteError && (
                      <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                        {noteError}
                      </p>
                    )}
                    <Button type="submit" disabled={savingNote} className="w-full">
                      {savingNote ? "Saving..." : "Save note"}
                    </Button>
                  </div>
                </form>

                <div className={`${cardClass} p-6`}>
                  <h2 className="mb-4 text-lg font-extrabold tracking-tight">
                    Saved {privateTabLabel.toLowerCase()}
                  </h2>
                  {notes.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                      {privateEmptyText}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                      {notes.map((note) => (
                        <div key={note.id} className="flex items-start justify-between gap-3 py-4 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white">
                              {note.title}
                            </p>
                            <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {note.body}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            aria-label={`Remove ${note.title}`}
                            className="shrink-0 rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

          </motion.div>
        </main>
      </div>

      <Navibar />

      <Modal
        isOpen={serviceModalOpen}
        onClose={() => {
          setServiceModalOpen(false);
          setServiceError("");
        }}
        title="Schedule service"
      >
        <form onSubmit={handleCreateService} className="space-y-4">
          <label className="block text-sm font-bold">
            Title
            <input
              value={serviceForm.title}
              onChange={(event) =>
                setServiceForm((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="e.g. Sunday Celebration"
              className={inputClass}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold">
              Date
              <input
                type="date"
                value={serviceForm.date}
                onChange={(event) =>
                  setServiceForm((current) => ({ ...current, date: event.target.value }))
                }
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-bold">
              Time
              <input
                type="time"
                value={serviceForm.time}
                onChange={(event) =>
                  setServiceForm((current) => ({ ...current, time: event.target.value }))
                }
                className={inputClass}
              />
            </label>
          </div>
          <label className="block text-sm font-bold">
            Semester
            <input
              required
              maxLength={80}
              value={serviceForm.semester}
              onChange={(event) =>
                setServiceForm((current) => ({ ...current, semester: event.target.value }))
              }
              placeholder="e.g. Semester 1 2027"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-bold">
            Location
            <input
              value={serviceForm.location}
              onChange={(event) =>
                setServiceForm((current) => ({ ...current, location: event.target.value }))
              }
              placeholder="e.g. Main Auditorium"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-bold">
            Description
            <textarea
              rows={3}
              value={serviceForm.description}
              onChange={(event) =>
                setServiceForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Brief overview of this gathering"
              className={inputClass}
            />
          </label>
          {serviceError && (
            <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-200">
              {serviceError}
            </p>
          )}
          <Button type="submit" disabled={savingService} className="w-full" size="lg">
            {savingService ? "Saving..." : "Publish service"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
