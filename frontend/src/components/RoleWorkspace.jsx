import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Moon,
  Plus,
  Settings,
  Sun,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

import Header from "./Header.jsx";
import MenuPanel from "./MenuPanel.jsx";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";
import LogoutButton from "./LogoutButton.jsx";
import useAuth from "../context/useAuth.js";
import useTheme from "../hooks/useTheme.js";
import {
  createRecord,
  deleteRecord,
  getCommunityOverview,
  getRecords,
} from "../lib/authApi.js";

export default function RoleWorkspace({
  eyebrow = "Overview",
  title,
  description,
  portalLabel,
  basePath,
  metricLabels = ["Members", "Services", "Announcements"],
  privateSection = "profile",
  privateTabLabel = "Notes",
  privateEmptyText = "No internal notes posted yet.",
}) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [community, setCommunity] = useState({
    memberCount: 0,
    serviceCount: 0,
    departments: [],
    cells: [],
  });
  const [services, setServices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notes, setNotes] = useState([]);

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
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
      getCommunityOverview().catch(() => ({
        memberCount: 0,
        serviceCount: 0,
        departments: [],
        cells: [],
      })),
      getRecords("services").catch(() => []),
      getRecords("announcements").catch(() => []),
      getRecords(privateSection).catch(() => []),
    ])
      .then(([overview, serviceRows, announcementRows, noteRows]) => {
        if (!active) return;
        setCommunity({
          memberCount: Number(overview?.memberCount || 0),
          serviceCount: Number(overview?.serviceCount || 0),
          departments: Array.isArray(overview?.departments) ? overview.departments : [],
          cells: Array.isArray(overview?.cells) ? overview.cells : [],
        });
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

  const tabs = useMemo(
    () => [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "services", label: "Services", icon: CalendarDays },
      { id: "announcements", label: "Announcements", icon: Megaphone },
      { id: "notes", label: privateTabLabel, icon: FileText },
      { id: "settings", label: "Settings", icon: Settings },
    ],
    [privateTabLabel]
  );

  const metrics = [
    [metricLabels[0], community.memberCount, Users],
    [metricLabels[1], services.length, CalendarDays],
    [metricLabels[2], announcements.length, Bell],
  ];

  const handleCreateService = async (event) => {
    event.preventDefault();
    setServiceError("");
    if (!serviceForm.title.trim() || !serviceForm.date) {
      setServiceError("Add both a title and date.");
      return;
    }
    setSavingService(true);
    try {
      const saved = await createRecord("services", {
        title: serviceForm.title.trim(),
        date: serviceForm.date,
        time: serviceForm.time,
        location: serviceForm.location.trim(),
        description: serviceForm.description.trim(),
        convenerId: user?.id || "",
        convenerName: user?.fullName || "",
      });
      setServices((current) => [saved, ...current]);
      setServiceForm({ title: "", date: "", time: "", location: "", description: "" });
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

  const cardClass =
    "rounded-[24px] border border-[#e5e7eb]/80 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]";

  const inputClass =
    "mt-1.5 w-full rounded-2xl border border-[#e5e7eb] bg-[#f8f9fb] px-4 py-3 text-sm font-normal text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:text-white";

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-14 text-slate-900 transition-colors dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          portalLabel={portalLabel}
          onMenu={setMenuOpen}
          menuOpen={menuOpen}
          showNotifications={false}
          actions={
            <>
              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className="rounded-full p-2.5 text-slate-600 transition hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Open workspace settings"
              >
                <Settings size={20} />
              </button>
              <LogoutButton
                className="rounded-full p-2.5 text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                label=""
                ariaLabel="Log out"
              />
            </>
          }
        />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="space-y-6"
          >
            {/* HERO */}
            <section className="page-hero">
              <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center gap-5">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-100/90">
                    {eyebrow}
                  </p>
                  <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {title}
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-indigo-50/90">
                    {description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("services");
                    setServiceModalOpen(true);
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-indigo-800 shadow-sm transition hover:bg-indigo-50"
                >
                  <Plus size={17} />
                  Add service
                </button>
              </div>
            </section>

            {/* TABS */}
            <nav
              aria-label="Workspace sections"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              {tabs.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                      active
                        ? "bg-indigo-700 text-white shadow-sm dark:bg-indigo-600"
                        : "border border-[#e5e7eb] bg-white text-slate-600 hover:bg-[#f3f4f6] hover:text-slate-900 dark:border-white/10 dark:bg-[#14161f] dark:text-slate-300 dark:hover:bg-white/10"
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                );
              })}
            </nav>

            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {error}
              </p>
            )}

            {/* OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <section className="grid gap-4 sm:grid-cols-3">
                  {metrics.map(([label, value, Icon]) => (
                    <div key={label} className={`${cardClass} p-6`}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                            {label}
                          </p>
                          <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight text-slate-900 dark:text-white">
                            {loading ? "—" : value}
                          </p>
                        </div>
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          <Icon size={21} />
                        </span>
                      </div>
                    </div>
                  ))}
                </section>

                <section className="grid gap-5 lg:grid-cols-2">
                  <div className={`${cardClass} p-6`}>
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-lg font-extrabold tracking-tight">Departments</h2>
                      <Building2 size={18} className="text-indigo-500" />
                    </div>
                    {community.departments.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No department statistics available yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                        {community.departments.map((dept) => (
                          <div
                            key={dept.name}
                            className="flex items-center justify-between py-3 text-sm"
                          >
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
                              {dept.name}
                            </span>
                            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold tabular-nums text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              {dept.memberCount} members
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`${cardClass} p-6`}>
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-lg font-extrabold tracking-tight">Community cells</h2>
                      <Users size={18} className="text-indigo-500" />
                    </div>
                    {community.cells.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No cell statistics available yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                        {community.cells.map((cell) => (
                          <div
                            key={cell.name}
                            className="flex items-center justify-between py-3 text-sm"
                          >
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
                              {cell.name}
                            </span>
                            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold tabular-nums text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              {cell.memberCount} members
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <section className={`${cardClass} p-6`}>
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <h2 className="text-lg font-extrabold tracking-tight">Recent notices</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("announcements")}
                      className="inline-flex items-center gap-1 text-sm font-bold text-indigo-700 hover:text-indigo-800 dark:text-indigo-300"
                    >
                      View all <ChevronRight size={16} />
                    </button>
                  </div>
                  {announcements.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No announcements published yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                      {announcements.slice(0, 4).map((item) => (
                        <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          {item.body && (
                            <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
                              {item.body}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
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
                  <Button onClick={() => setServiceModalOpen(true)}>
                    <Plus size={16} />
                    New service
                  </Button>
                </div>

                {services.length === 0 ? (
                  <div className={`${cardClass} p-10 text-center`}>
                    <CalendarDays size={32} className="mx-auto text-indigo-400" />
                    <p className="mt-3 font-bold">No services scheduled yet</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Create your first gathering to keep everyone informed.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {services.map((service) => (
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

            {/* SETTINGS & ACCOUNT */}
            {activeTab === "settings" && (
              <section className="grid gap-5 lg:grid-cols-2">
                <div className={`${cardClass} p-6`}>
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <UserRound size={26} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-extrabold">
                        {user?.fullName || "Administrator"}
                      </h2>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                        {user?.email || portalLabel}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#e5e7eb]/70 pt-5 text-sm dark:border-white/[0.08]">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Role</p>
                      <p className="mt-0.5 font-bold capitalize">
                        {user?.role?.replace(/-/g, " ") || "Leader"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Department</p>
                      <p className="mt-0.5 font-bold">{user?.department || "All"}</p>
                    </div>
                  </div>
                </div>

                <div className={`${cardClass} space-y-4 p-6`}>
                  <h2 className="text-lg font-extrabold tracking-tight">Preferences</h2>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={theme === "dark"}
                    onClick={toggleTheme}
                    className="flex w-full items-center justify-between rounded-2xl border border-[#e5e7eb]/80 bg-[#f8f9fb] p-4 text-left transition hover:border-indigo-200 dark:border-white/10 dark:bg-slate-900"
                  >
                    <span className="flex items-center gap-3">
                      {theme === "dark" ? (
                        <Sun size={19} className="text-indigo-300" />
                      ) : (
                        <Moon size={19} className="text-indigo-700" />
                      )}
                      <span>
                        <span className="block text-sm font-bold">Theme</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          Currently using {theme} mode
                        </span>
                      </span>
                    </span>
                    <span
                      className={`relative h-7 w-12 rounded-full transition-colors ${
                        theme === "dark" ? "bg-indigo-600" : "bg-slate-200"
                      }`}
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          theme === "dark" ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </button>
                  <LogoutButton className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-rose-200 px-5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/40" />
                </div>
              </section>
            )}
          </motion.div>
        </main>
      </div>

      <MenuPanel
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="MUST AoG"
        subtitle={portalLabel}
        activeItem={tabs.find((tab) => tab.id === activeTab)?.label}
        onProfile={() => {
          setMenuOpen(false);
          setActiveTab("settings");
        }}
        items={tabs.map((tab) => ({ label: tab.label, icon: tab.icon, id: tab.id, href: basePath }))}
        onNavigate={(item) => {
          setMenuOpen(false);
          if (item.id) setActiveTab(item.id);
        }}
      />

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
