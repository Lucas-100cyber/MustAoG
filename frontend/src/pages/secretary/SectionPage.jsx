import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  Home,
  Network,
  Pencil,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import Header from "../../components/Header.jsx";
import MenuPanel from "../../components/MenuPanel.jsx";
import Button from "../../components/Button.jsx";
import {
  createRecord,
  deleteRecord,
  getCommunityOverview,
  getRecords,
  updateRecord,
} from "../../lib/authApi.js";

export default function SecretarySectionPage({
  title,
  description,
  activeItem,
  section = "profile",
  category,
  overviewType,
}) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [overviewItems, setOverviewItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", date: "", body: "" });

  const resolvedActive = activeItem || title;
  const resolvedCategory = category || resolvedActive.toLowerCase();

  useEffect(() => {
    let active = true;
    setLoading(true);
    getRecords(section)
      .then((items) => {
        if (!active) return;
        const rows = Array.isArray(items) ? items : [];
        setRecords(rows);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (overviewType) {
      getCommunityOverview()
        .then((overview) => {
          if (!active) return;
          const list =
            overviewType === "departments" ? overview?.departments : overview?.cells;
          setOverviewItems(Array.isArray(list) ? list : []);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [section, overviewType]);

  const visibleRecords = useMemo(
    () =>
      records.filter((record) => {
        if (!record.category) return section === "cell" && resolvedCategory === "cell";
        return record.category === resolvedCategory;
      }),
    [records, section, resolvedCategory]
  );

  const resetForm = () => {
    setEditing(null);
    setError("");
    setForm({ title: "", date: "", body: "" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.title.trim() || !form.body.trim()) {
      setError("Add both a title and details.");
      return;
    }
    const payload = {
      category: resolvedCategory,
      title: form.title.trim(),
      date: form.date || new Date().toISOString().slice(0, 10),
      body: form.body.trim(),
    };
    setSaving(true);
    try {
      const saved = editing
        ? await updateRecord(section, editing.id, payload)
        : await createRecord(section, payload);
      setRecords((current) =>
        editing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current]
      );
      resetForm();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id) => {
    setError("");
    try {
      await deleteRecord(section, id);
      setRecords((current) => current.filter((item) => item.id !== id));
      if (editing?.id === id) resetForm();
    } catch (removeError) {
      setError(removeError.message);
    }
  };

  const navItems = [
    { label: "Home", icon: Home, href: "/secretary" },
    { label: "Department", icon: Building2, href: "/secretary/department" },
    { label: "Cell", icon: Network, href: "/secretary/cell" },
    { label: "Profile", icon: UserRound, href: "/secretary/profile" },
  ];
  const menuItems = [
    ["Home", "/secretary"],
    ["Department", "/secretary/department"],
    ["Cell", "/secretary/cell"],
    ["Profile", "/secretary/profile"],
    ["Minutes", "/secretary/minutes"],
    ["Notices", "/secretary/notices"],
    ["Records", "/secretary/records"],
  ];

  const cardClass =
    "rounded-[28px] border border-[#e5e7eb]/80 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f] sm:p-6";
  const inputClass =
    "mt-1.5 w-full rounded-2xl border border-[#e5e7eb] bg-[#f8f9fb] px-4 py-3 text-sm font-normal text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:text-white";

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 transition-colors dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          portalLabel="SECRETARY OFFICE"
          onMenu={setMenuOpen}
          menuOpen={menuOpen}
          onNotifications={() => navigate("/secretary/notices")}
        />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <section className="page-hero">
              <div className="relative z-10">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-100/90">
                  Secretary workspace
                </p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-indigo-50/90">
                  {description}
                </p>
              </div>
            </section>

            {overviewType && overviewItems.length > 0 && (
              <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {overviewItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-[24px] border border-[#e5e7eb]/80 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {overviewType === "departments" ? "Department" : "Community cell"}
                      </p>
                    </div>
                    <span className="ml-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-sm font-extrabold tabular-nums text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <Users size={14} />
                      {item.memberCount}
                    </span>
                  </div>
                ))}
              </section>
            )}

            <section className="grid gap-5 lg:grid-cols-[380px_1fr]">
              <form onSubmit={handleSubmit} className={`${cardClass} h-fit`}>
                <h2 className="text-lg font-extrabold tracking-tight">
                  {editing ? "Edit entry" : "New entry"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Stored privately in the secretary office records.
                </p>
                <div className="mt-4 space-y-4">
                  <label className="block text-sm font-bold">
                    Title
                    <input
                      value={form.title}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, title: event.target.value }))
                      }
                      placeholder={`Enter ${title.toLowerCase()} title`}
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-sm font-bold">
                    Date
                    <input
                      type="date"
                      value={form.date}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, date: event.target.value }))
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-sm font-bold">
                    Details
                    <textarea
                      rows={4}
                      value={form.body}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, body: event.target.value }))
                      }
                      placeholder="Write summary, action points, or notes..."
                      className={inputClass}
                    />
                  </label>
                  {error && (
                    <p
                      role="alert"
                      className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-200"
                    >
                      {error}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={saving} className="flex-1">
                      {saving ? "Saving..." : editing ? "Save changes" : "Add entry"}
                    </Button>
                    {editing && (
                      <Button type="button" variant="secondary" onClick={resetForm}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </form>

              <div className={cardClass}>
                <h2 className="mb-3 text-lg font-extrabold tracking-tight">
                  Saved entries
                </h2>
                {loading ? (
                  <div className="space-y-3 py-2">
                    {[0, 1].map((item) => (
                      <div key={item} className="skeleton h-16 rounded-2xl" />
                    ))}
                  </div>
                ) : visibleRecords.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No {title.toLowerCase()} entries recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                    {visibleRecords.map((record) => (
                      <div
                        key={record.id}
                        className="flex flex-col gap-3 py-4 first:pt-2 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {record.title}
                          </p>
                          {record.date && (
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                              <CalendarDays size={13} />
                              {record.date}
                            </p>
                          )}
                          <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {record.body}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(record);
                              setForm({
                                title: record.title || "",
                                date: record.date || "",
                                body: record.body || "",
                              });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-500/30 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                          >
                            <Pencil size={13} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(record.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      <MenuPanel
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="MUST AoG"
        subtitle="SECRETARY OFFICE"
        activeItem={resolvedActive}
        profilePhoto={null}
        onProfile={() => navigate("/secretary/profile")}
        items={menuItems.map(([label, href]) => ({ label, href }))}
        onNavigate={(item) => {
          setMenuOpen(false);
          navigate(item.href);
        }}
      />
      <Navibar items={navItems} />
    </div>
  );
}
