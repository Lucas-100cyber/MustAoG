import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Bell, Building2, ChevronRight, Home, Menu, Moon, Network, Sun, UserRound, X } from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";
import { createRecord, deleteRecord, getRecords, updateRecord } from "../../lib/authApi.js";

const recordTypes = [
  { key: "announcements", label: "Notifications" },
  { key: "birthdays", label: "Birthdays" },
  { key: "services", label: "Upcoming services" },
];

export default function SecretaryNotices() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [recordType, setRecordType] = useState("announcements");
  const [records, setRecords] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", body: "", name: "", date: "", time: "", location: "", description: "" });

  useEffect(() => {
    let active = true;
    getRecords(recordType)
      .then((items) => { if (active) setRecords(Array.isArray(items) ? items : []); })
      .catch((loadError) => { if (active) setError(loadError.message); });
    return () => { active = false; };
  }, [recordType]);

  const resetForm = () => {
    setEditing(null);
    setError("");
    setForm({ title: "", body: "", name: "", date: "", time: "", location: "", description: "" });
  };

  const editRecord = (record) => {
    setEditing(record);
    setError("");
    setForm({
      title: record.title || "",
      body: record.body || "",
      name: record.name || "",
      date: record.date || "",
      time: record.time || "",
      location: record.location || "",
      description: record.description || "",
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    let payload;
    if (recordType === "announcements") {
      payload = { title: form.title.trim(), body: form.body.trim() };
      if (!payload.title || !payload.body) return setError("Add both a title and message.");
    } else if (recordType === "birthdays") {
      payload = { name: form.name.trim(), date: form.date };
      if (!payload.name || !payload.date) return setError("Add both a name and birthday.");
    } else {
      payload = { title: form.title.trim(), description: form.description.trim(), date: form.date, time: form.time, location: form.location.trim() };
      if (!payload.title || !payload.date) return setError("Add a service title and date.");
    }
    try {
      const saved = editing ? await updateRecord(recordType, editing.id, payload) : await createRecord(recordType, payload);
      setRecords((current) => editing ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      resetForm();
    } catch (submitError) {
      setError(submitError.message);
    }
  };

  const remove = async (record) => {
    setError("");
    try {
      await deleteRecord(recordType, record.id);
      setRecords((current) => current.filter((item) => item.id !== record.id));
      if (editing?.id === record.id) resetForm();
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
    ["Home", "/secretary"], ["Department", "/secretary/department"], ["Cell", "/secretary/cell"], ["Profile", "/secretary/profile"],
    ["Minutes", "/secretary/minutes"], ["Notices", "/secretary/notices"], ["Records", "/secretary/records"],
  ];

  return (
    <div className="min-h-screen pb-28 bg-[#f5f7f6] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setMenuOpen(true)} className="flex items-center gap-3 text-left">
              <Menu size={22} /><span><span className="block text-sm font-extrabold dark:text-white">MUST <span className="text-emerald-700">AoG</span></span><span className="block text-[10px] tracking-wider text-slate-500">SECRETARY OFFICE</span></span>
            </button>
            <button type="button" onClick={toggleTheme} className="rounded-full p-2.5 text-slate-600" aria-label="Toggle theme">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
          </div>
        </header>
        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <section className="rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9">
              <p className="text-sm text-emerald-100">Notices</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Publish community updates</h1>
            </section>
            <div className="flex gap-2 overflow-x-auto rounded-2xl bg-white p-2 dark:bg-slate-900">
              {recordTypes.map((type) => (
                <button key={type.key} type="button" onClick={() => { setRecordType(type.key); resetForm(); }} className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold ${recordType === type.key ? "bg-emerald-700 text-white" : "text-slate-500"}`}>{type.label}</button>
              ))}
            </div>
            <form onSubmit={submit} className="rounded-[28px] bg-white p-5 dark:bg-slate-900">
              <h2 className="font-bold dark:text-white">{editing ? "Edit" : "Publish"} {recordType === "announcements" ? "notification" : recordType === "birthdays" ? "birthday" : "upcoming service"}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {recordType === "announcements" && <>
                  <label className="sm:col-span-2 text-sm font-bold">Title<input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="sm:col-span-2 text-sm font-bold">Message<textarea rows={4} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                </>}
                {recordType === "birthdays" && <>
                  <label className="text-sm font-bold">Name<input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Birthday<input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                </>}
                {recordType === "services" && <>
                  <label className="sm:col-span-2 text-sm font-bold">Service title<input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Date<input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Time<input type="time" value={form.time} onChange={(event) => setForm((current) => ({ ...current, time: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Location<input value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="sm:col-span-2 text-sm font-bold">Description<textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                </>}
              </div>
              {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
              <div className="mt-5 flex gap-2"><button type="submit" className="rounded-full bg-emerald-700 px-5 py-3 text-sm font-bold text-white">{editing ? "Save changes" : "Publish"}</button>{editing && <button type="button" onClick={resetForm} className="rounded-full border px-5 py-3 text-sm font-bold">Cancel</button>}</div>
            </form>
            <section className="rounded-[28px] bg-white p-5 dark:bg-slate-900">
              <h2 className="mb-2 font-bold dark:text-white">Published records</h2>
              {records.map((record) => (
                <div key={record.id} className="flex items-start justify-between gap-3 border-b border-slate-100 py-4 last:border-0 dark:border-slate-800">
                  <div className="min-w-0"><p className="font-bold dark:text-white">{recordType === "birthdays" ? record.name : record.title}</p><p className="mt-1 text-sm text-slate-500">{recordType === "announcements" ? record.body : recordType === "birthdays" ? record.date : [record.date, record.time, record.location].filter(Boolean).join(" · ")}</p></div>
                  <div className="flex shrink-0 gap-1"><button type="button" onClick={() => editRecord(record)} className="rounded-full px-3 py-2 text-xs font-bold text-emerald-700">Edit</button><button type="button" onClick={() => remove(record)} className="rounded-full px-3 py-2 text-xs font-bold text-rose-600">Remove</button></div>
                </div>
              ))}
              {records.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No published records yet.</p>}
            </section>
          </motion.div>
        </main>
      </div>
      {menuOpen && <><button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-50 bg-slate-950/40" /><aside className="fixed bottom-0 left-0 top-0 z-50 flex w-[min(82vw,340px)] flex-col bg-white p-6 dark:bg-slate-900"><div className="flex items-center justify-between"><div><p className="font-extrabold dark:text-white">MUST AoG</p><p className="text-xs text-slate-500">Secretary Office</p></div><button type="button" onClick={() => setMenuOpen(false)}><X size={21} /></button></div><div className="mt-7 space-y-2">{menuItems.map(([label, path]) => <button key={label} type="button" onClick={() => navigate(path)} className="w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold">{label}</button>)}</div><LogoutButton className="mt-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-rose-600" /></aside></>}
      <Navibar items={navItems} />
    </div>
  );
}
