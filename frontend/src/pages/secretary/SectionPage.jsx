import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarDays,
  Download,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import Header from "../../components/Header.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import Button from "../../components/Button.jsx";
import Modal from "../../components/Modal.jsx";
import {
  createRecord,
  deleteRecord,
  downloadExport,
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
  const reduceMotion = useReducedMotion();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [overviewItems, setOverviewItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    date: "",
    body: "",
    attendees: "",
    actionItems: "",
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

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
    setForm({ title: "", date: "", body: "", attendees: "", actionItems: "" });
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
      attendees: form.attendees.trim(),
      actionItems: form.actionItems.trim(),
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

  const handleRemove = (record) => {
    setDeleteTarget(record);
  };

  const confirmRemove = async () => {
    if (!deleteTarget || deleteSaving) return;
    setError("");
    setDeleteSaving(true);
    try {
      await deleteRecord(section, deleteTarget.id);
      setRecords((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      if (editing?.id === deleteTarget.id) resetForm();
      setDeleteTarget(null);
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setDeleteSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setError("");
    try {
      await downloadExport("/exports/minutes.csv", "mustag-secretary-records.csv");
    } catch (exportError) {
      setError(exportError.message || "The records could not be exported.");
    } finally {
      setExporting(false);
    }
  };

  const cardClass = "ui-card rounded-[28px] border p-5 sm:p-6";
  const inputClass = "ui-input mt-1.5 w-full px-4 py-3 text-sm";

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 transition-colors dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title={title} backPath="/secretary" />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <PageHeading
              eyebrow="Secretary workspace"
              title={title}
              description={description}
            />

            {overviewType && overviewItems.length > 0 && (
              <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {overviewItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between ui-card rounded-[24px] border p-5"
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
                  <label className="block text-sm font-bold">
                    Attendees
                    <input
                      value={form.attendees}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, attendees: event.target.value }))
                      }
                      placeholder="Names or groups present"
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-sm font-bold">
                    Action items
                    <textarea
                      rows={2}
                      value={form.actionItems}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, actionItems: event.target.value }))
                      }
                      placeholder="Follow-up tasks and owners"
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
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Saved entries
                  </h2>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 px-3.5 py-2 text-xs font-bold text-indigo-700 disabled:opacity-50 dark:border-indigo-500/30 dark:text-indigo-300"
                  >
                    <Download size={13} />
                    {exporting ? "Exporting..." : "Export CSV"}
                  </button>
                </div>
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
                          {record.attendees && (
                            <p className="mt-2 max-w-[65ch] text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-700 dark:text-slate-200">Attendees: </span>
                              {record.attendees}
                            </p>
                          )}
                          {record.actionItems && (
                            <p className="mt-1.5 max-w-[65ch] whitespace-pre-wrap text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-700 dark:text-slate-200">Action items: </span>
                              {record.actionItems}
                            </p>
                          )}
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
                                attendees: record.attendees || "",
                                actionItems: record.actionItems || "",
                              });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-500/30 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                          >
                            <Pencil size={13} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(record)}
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

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteSaving) setDeleteTarget(null);
        }}
        title="Confirm deletion"
      >
        {deleteTarget && (
          <div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.title || "this record"}</strong>? This
              cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleteSaving}
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSaving}
                onClick={confirmRemove}
                className="h-10 rounded-full bg-rose-600 px-4 text-sm font-bold text-white disabled:opacity-50"
              >
                {deleteSaving ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Navibar />
    </div>
  );
}
