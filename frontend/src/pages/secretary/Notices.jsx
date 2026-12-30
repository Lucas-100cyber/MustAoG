import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import {
  Cake,
  CalendarDays,
  ChevronRight,
  Megaphone,
  Pencil,
  Trash2,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import Header from "../../components/Header.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import Button from "../../components/Button.jsx";
import Modal from "../../components/Modal.jsx";
import ServiceArchive from "../../components/ServiceArchive.jsx";
import {
  createRecord,
  deleteRecord,
  getRecords,
  getTodaysBirthdays,
  getUsers,
  updateRecord,
} from "../../lib/authApi.js";
import {
  MAX_PHOTO_UPLOAD_BYTES,
  MAX_PHOTO_UPLOAD_LABEL,
} from "../../lib/uploadLimits.js";
import { formatDepartments } from "../../lib/departments.js";

const recordTypes = [
  { key: "announcements", label: "Announcements", icon: Megaphone },
  { key: "services", label: "Services", icon: CalendarDays },
  { key: "birthdays", label: "Birthdays", icon: Cake },
];

const emptyForm = {
  title: "",
  body: "",
  date: "",
  time: "",
  location: "",
  description: "",
  poster: "",
  convenerId: "",
  convenerName: "",
};

export default function SecretaryNotices() {
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const [recordType, setRecordType] = useState(() => {
    const type = searchParams.get("type");
    return recordTypes.some((item) => item.key === type) ? type : "announcements";
  });
  const [serviceArchiveView, setServiceArchiveView] = useState(false);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [users, setUsers] = useState([]);
  const [todaysBirthdays, setTodaysBirthdays] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [userLoadError, setUserLoadError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSaving, setDeleteSaving] = useState(false);

  useEffect(() => {
    const type = searchParams.get("type");
    if (recordTypes.some((item) => item.key === type)) {
      setRecordType(type);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    getTodaysBirthdays()
      .then((items) => {
        if (active) setTodaysBirthdays(Array.isArray(items) ? items : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getRecords(recordType)
      .then((items) => {
        if (active) setRecords(Array.isArray(items) ? items : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [recordType]);

  useEffect(() => {
    if (recordType !== "services") return undefined;
    let active = true;
    setUserLoadError("");
    const timeout = window.setTimeout(() => {
      getUsers(userSearch)
        .then((items) => {
          if (active) setUsers(Array.isArray(items) ? items : []);
        })
        .catch((loadError) => {
          if (active) {
            setUsers([]);
            setUserLoadError(loadError.message);
          }
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [userSearch, recordType]);

  const resetForm = () => {
    setEditing(null);
    setError("");
    setForm(emptyForm);
    setUserSearch("");
  };

  const editRecord = (record) => {
    setEditing(record);
    setError("");
    setStatusMessage("");
    setForm({
      title: record.title || "",
      body: record.body || "",
      date: record.date || "",
      time: record.time || "",
      location: record.location || "",
      description: record.description || "",
      poster: record.poster || "",
      convenerId: record.convenerId || "",
      convenerName: record.convenerName || "",
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handlePosterUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_UPLOAD_BYTES) {
      setError(`Select an image smaller than ${MAX_PHOTO_UPLOAD_LABEL}.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      setForm((current) => ({ ...current, poster: String(reader.result || "") }));
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setStatusMessage("");
    let payload;
    if (recordType === "announcements") {
      payload = { title: form.title.trim(), body: form.body.trim() };
      if (!payload.title || !payload.body) {
        return setError("Add both a title and message.");
      }
    } else if (recordType === "birthdays") {
      payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        poster: form.poster,
        birthdayDate: new Date().toISOString().slice(0, 10),
      };
      if (!payload.title || !payload.body) {
        return setError("Add the birthday person's name and message.");
      }
      if (!payload.poster) {
        return setError("Add a birthday poster.");
      }
    } else {
      payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        date: form.date,
        time: form.time,
        location: form.location.trim(),
        poster: form.poster,
        convenerId: form.convenerId,
        convenerName: form.convenerName,
      };
      if (!payload.title || !payload.date) {
        return setError("Add a service title and date.");
      }
      if (!payload.convenerId) {
        return setError("Choose a convener for this service.");
      }
    }

    setSaving(true);
    try {
      const saved = editing
        ? await updateRecord(recordType, editing.id, payload)
        : await createRecord(recordType, payload);
      setRecords((current) =>
        editing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current]
      );
      setStatusMessage(editing ? "Changes saved." : "Published successfully.");
      resetForm();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = (record) => {
    setDeleteTarget(record);
  };

  const confirmRemove = async () => {
    if (!deleteTarget || deleteSaving) return;
    setError("");
    setStatusMessage("");
    setDeleteSaving(true);
    try {
      await deleteRecord(recordType, deleteTarget.id);
      setRecords((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      if (editing?.id === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      setStatusMessage("Record removed.");
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setDeleteSaving(false);
    }
  };

  const cardClass = "ui-card rounded-[28px] border p-5 sm:p-6";
  const inputClass = "ui-input mt-1.5 w-full px-4 py-3 text-sm";

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 transition-colors dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="Notices" backPath="/secretary" />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <PageHeading
              eyebrow="Notices"
              title="Publish community updates"
              description="Manage announcements, upcoming services, and birthday celebrations."
              icon={Megaphone}
            />

            <div className="flex gap-2 overflow-x-auto pb-1">
              {recordTypes.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setRecordType(key);
                    setSearchParams({ type: key }, { replace: true });
                    setServiceArchiveView(false);
                    setStatusMessage("");
                    resetForm();
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                    recordType === key
                      ? "bg-indigo-700 text-white shadow-sm dark:bg-indigo-600"
                      : "border border-[#e5e7eb] bg-white text-slate-600 hover:bg-[#f3f4f6] dark:border-white/10 dark:bg-[#14161f] dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>

            {recordType === "services" && (
              <div className="flex gap-2">
                {[
                  ["upcoming", "Upcoming services"],
                  ["archive", "Archive"],
                ].map(([view, label]) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setServiceArchiveView(view === "archive")}
                    aria-pressed={serviceArchiveView === (view === "archive")}
                    className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                      serviceArchiveView === (view === "archive")
                        ? "bg-indigo-700 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14161f] dark:text-slate-300 dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {recordType === "services" && serviceArchiveView ? (
              <ServiceArchive />
            ) : (
            <>
            {recordType === "birthdays" && (
              <section className="rounded-[28px] border border-slate-200 bg-slate-50 p-5 dark:border-white/[0.08] dark:bg-[#14161f] sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Today&apos;s birthdays
                  </h2>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold tabular-nums text-indigo-700 shadow-sm dark:bg-indigo-500/15 dark:text-indigo-200">
                    {todaysBirthdays.length}
                  </span>
                </div>
                {todaysBirthdays.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    No birthdays are recorded today.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {todaysBirthdays.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            title: person.fullName,
                            body: `Happy birthday, ${person.fullName}! We celebrate you today.`,
                            poster: person.birthdayPhoto || "",
                          }))
                        }
                        className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-indigo-300 dark:border-white/[0.08] dark:bg-[#14161f]"
                      >
                        {person.birthdayPhoto ? (
                          <img
                            src={person.birthdayPhoto}
                            alt=""
                            className="h-12 w-12 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200">
                            {person.fullName?.charAt(0)?.toUpperCase()}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                            {person.fullName}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                            {formatDepartments(person, "Member")}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            <form onSubmit={submit} className={cardClass}>
              <h2 className="text-lg font-extrabold tracking-tight">
                {editing ? "Edit" : "Publish"}{" "}
                {recordType === "announcements"
                  ? "notification"
                  : recordType === "birthdays"
                  ? "birthday poster"
                  : "upcoming service"}
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {recordType === "announcements" && (
                  <>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Title
                      <input
                        value={form.title}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, title: event.target.value }))
                        }
                        placeholder="Announcement headline"
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Message
                      <textarea
                        rows={4}
                        value={form.body}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, body: event.target.value }))
                        }
                        placeholder="Write a clear, concise update..."
                        className={inputClass}
                      />
                    </label>
                  </>
                )}

                {recordType === "birthdays" && (
                  <>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Birthday person
                      <input
                        value={form.title}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, title: event.target.value }))
                        }
                        placeholder="Select someone above or enter a name"
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Birthday message
                      <textarea
                        rows={3}
                        value={form.body}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, body: event.target.value }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Birthday poster
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePosterUpload}
                        className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                      />
                      {form.poster && (
                        <img
                          src={form.poster}
                          alt="Birthday poster preview"
                          className="mt-3 h-44 w-full max-w-sm rounded-2xl object-cover"
                        />
                      )}
                    </label>
                  </>
                )}

                {recordType === "services" && (
                  <>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Service title
                      <input
                        value={form.title}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, title: event.target.value }))
                        }
                        placeholder="e.g. Sunday Service"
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
                      Time
                      <input
                        type="time"
                        value={form.time}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, time: event.target.value }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Location
                      <input
                        value={form.location}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, location: event.target.value }))
                        }
                        placeholder="e.g. Main Hall"
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Description
                      <textarea
                        rows={3}
                        value={form.description}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-bold" htmlFor="convener-search">
                        Convener
                      </label>
                      <input
                        id="convener-search"
                        value={userSearch}
                        onChange={(event) => setUserSearch(event.target.value)}
                        placeholder="Search all users by name or email..."
                        className={inputClass}
                      />
                      {form.convenerName && (
                        <p className="mt-2 text-sm font-bold text-indigo-700 dark:text-indigo-300">
                          Selected: {form.convenerName}
                        </p>
                      )}
                      <div className="mt-2 max-h-48 overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white p-2 dark:border-white/10 dark:bg-slate-900">
                        {users.length === 0 ? (
                          <p className="px-3 py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                            {userLoadError || "No matching users found."}
                          </p>
                        ) : (
                          users.slice(0, 20).map((person) => (
                            <button
                              key={person.id}
                              type="button"
                              onClick={() => {
                                setForm((current) => ({
                                  ...current,
                                  convenerId: person.id,
                                  convenerName: person.fullName,
                                }));
                                setUserSearch(person.fullName);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-[#f3f4f6] dark:hover:bg-white/10"
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                                  {person.fullName}
                                </span>
                                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                                  {person.email}
                                </span>
                              </span>
                              <ChevronRight size={17} className="shrink-0 text-slate-400" />
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                    <label className="block text-sm font-bold sm:col-span-2">
                      Service flier
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePosterUpload}
                        className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                      />
                      {form.poster && (
                        <img
                          src={form.poster}
                          alt="Service flier preview"
                          className="mt-3 h-44 w-full max-w-sm rounded-2xl object-cover"
                        />
                      )}
                    </label>
                  </>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  {error}
                </p>
              )}
              {statusMessage && (
                <p
                  role="status"
                  className="mt-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
                >
                  {statusMessage}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="submit" disabled={saving} size="lg">
                  {saving ? "Saving..." : editing ? "Save changes" : "Publish"}
                </Button>
                {editing && (
                  <Button type="button" variant="secondary" size="lg" onClick={resetForm}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            <section className={cardClass}>
              <h2 className="mb-3 text-lg font-extrabold tracking-tight">
                Published records
              </h2>
              {loading ? (
                <div className="space-y-3 py-2">
                  {[0, 1].map((row) => (
                    <div key={row} className="skeleton h-16 rounded-2xl" />
                  ))}
                </div>
              ) : records.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No published records yet.
                </p>
              ) : (
                <div className="divide-y divide-[#e5e7eb]/70 dark:divide-white/[0.08]">
                  {records.map((record) => (
                    <div
                      key={record.id}
                      className="flex flex-col gap-3 py-4 first:pt-2 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0">
                        {record.poster && (
                          <img
                            src={record.poster}
                            alt=""
                            className="mb-3 h-32 w-full max-w-xs rounded-2xl object-cover"
                          />
                        )}
                        <p className="font-bold text-slate-900 dark:text-white">
                          {record.title}
                        </p>
                        <p className="mt-1 max-w-[65ch] text-sm text-slate-500 dark:text-slate-400">
                          {recordType === "announcements" || recordType === "birthdays"
                            ? record.body
                            : [record.date, record.time, record.location]
                                .filter(Boolean)
                                .join(" · ")}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={() => editRecord(record)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-500/30 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(record)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            </>
            )}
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
