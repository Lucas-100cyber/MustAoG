import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Building2, ChevronRight, Home, Moon, Network, Sun, UserRound, X } from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import MenuButton from "../../components/MenuButton.jsx";
import MenuPanel from "../../components/MenuPanel.jsx";
import useTheme from "../../hooks/useTheme.js";
import { createRecord, deleteRecord, getRecords, getTodaysBirthdays, getUsers, updateRecord } from "../../lib/authApi.js";

const recordTypes = [
  { key: "announcements", label: "Notifications" },
  { key: "services", label: "Upcoming services" },
  { key: "birthdays", label: "Birthdays" },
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
  const [users, setUsers] = useState([]);
  const [todaysBirthdays, setTodaysBirthdays] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [userLoadError, setUserLoadError] = useState("");
  const [form, setForm] = useState({ title: "", body: "", date: "", time: "", location: "", description: "", poster: "", convenerId: "", convenerName: "" });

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
    getRecords(recordType)
      .then((items) => { if (active) setRecords(Array.isArray(items) ? items : []); })
      .catch((loadError) => { if (active) setError(loadError.message); });
    return () => { active = false; };
  }, [recordType]);

  useEffect(() => {
    let active = true;
    setUserLoadError("");
    const timeout = window.setTimeout(() => {
      getUsers(userSearch)
        .then((items) => { if (active) setUsers(Array.isArray(items) ? items : []); })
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
  }, [userSearch]);

  const resetForm = () => {
    setEditing(null);
    setError("");
    setForm({ title: "", body: "", date: "", time: "", location: "", description: "", poster: "", convenerId: "", convenerName: "" });
    setUserSearch("");
  };

  const editRecord = (record) => {
    setEditing(record);
    setError("");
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
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    let payload;
    if (recordType === "announcements") {
      payload = { title: form.title.trim(), body: form.body.trim() };
      if (!payload.title || !payload.body) return setError("Add both a title and message.");
    } else if (recordType === "birthdays") {
      payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        poster: form.poster,
        birthdayDate: new Date().toISOString().slice(0, 10),
      };
      if (!payload.title || !payload.body) return setError("Add the birthday person's name and message.");
      if (!payload.poster) return setError("Add a birthday poster.");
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
      if (!payload.title || !payload.date) return setError("Add a service title and date.");
      if (!payload.convenerId) return setError("Choose a convener for this service.");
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
            <MenuButton onClick={() => setMenuOpen(true)} className="flex items-center gap-3 text-left">
              <span><span className="block text-sm font-extrabold dark:text-white">MUST <span className="text-emerald-700">AoG</span></span><span className="block text-[10px] tracking-wider text-slate-500">SECRETARY OFFICE</span></span>
            </MenuButton>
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
              {users.length === 0 && (
                <p className="px-3 py-4 text-center text-sm text-slate-500">
                  {userLoadError || "No matching users found."}
                </p>
              )}
            </div>
            {recordType === "birthdays" && (
              <section className="rounded-[28px] bg-rose-50 p-5 dark:bg-rose-950/30">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-rose-900 dark:text-rose-200">Today's birthdays</h2>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">{todaysBirthdays.length}</span>
                </div>
                {todaysBirthdays.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No birthdays are recorded today.</p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {todaysBirthdays.map((person) => (
                      <button key={person.id} type="button" onClick={() => setForm((current) => ({ ...current, title: person.fullName, body: `Happy birthday, ${person.fullName}! We celebrate you today.`, poster: person.birthdayPhoto || "" }))} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left dark:bg-slate-900">
                        {person.birthdayPhoto ? <img src={person.birthdayPhoto} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 font-bold text-rose-700">{person.fullName?.charAt(0)?.toUpperCase()}</span>}
                        <span><span className="block text-sm font-bold dark:text-white">{person.fullName}</span><span className="mt-1 block text-xs text-slate-500">{person.department || "Member"}</span></span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}
            <form onSubmit={submit} className="rounded-[28px] bg-white p-5 dark:bg-slate-900">
              <h2 className="font-bold dark:text-white">{editing ? "Edit" : "Publish"} {recordType === "announcements" ? "notification" : recordType === "birthdays" ? "birthday poster" : "upcoming service"}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {recordType === "announcements" && <>
                  <label className="sm:col-span-2 text-sm font-bold">Title<input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="sm:col-span-2 text-sm font-bold">Message<textarea rows={4} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                </>}
                {recordType === "birthdays" && <>
                  <label className="sm:col-span-2 text-sm font-bold">Birthday person<input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Select someone above or enter a name" className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="sm:col-span-2 text-sm font-bold">Birthday message<textarea rows={3} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="sm:col-span-2 text-sm font-bold">Birthday poster
                    <input type="file" accept="image/*" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (!file.type.startsWith("image/") || file.size > 800 * 1024) {
                        setError("Select an image smaller than 800KB.");
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setForm((current) => ({ ...current, poster: String(reader.result || "") }));
                      reader.readAsDataURL(file);
                    }} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
                    {form.poster && <img src={form.poster} alt="Birthday poster preview" className="mt-3 h-44 w-full rounded-2xl object-cover" />}
                  </label>
                </>}
                {recordType === "services" && <>
                  <label className="sm:col-span-2 text-sm font-bold">Service title<input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Date<input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Time<input type="time" value={form.time} onChange={(event) => setForm((current) => ({ ...current, time: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="text-sm font-bold">Location<input value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label className="sm:col-span-2 text-sm font-bold">Description<textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-bold" htmlFor="convener-search">Convener</label>
                    <input id="convener-search" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search all users by name or email..." className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950" />
                    {form.convenerName && <p className="mt-2 text-sm font-bold text-emerald-700">Selected: {form.convenerName}</p>}
                    {(userSearch.trim() || users.length > 0) && (
                      <div className="mt-2 max-h-48 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-950">
                        {users.slice(0, 20).map((person) => (
                          <button key={person.id} type="button" onClick={() => { setForm((current) => ({ ...current, convenerId: person.id, convenerName: person.fullName })); setUserSearch(person.fullName); }} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                            <span><span className="block text-sm font-bold dark:text-white">{person.fullName}</span><span className="mt-0.5 block text-xs text-slate-500">{person.email}</span></span>
                            <ChevronRight size={17} className="text-slate-400" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <label className="sm:col-span-2 text-sm font-bold">Service flier
                    <input type="file" accept="image/*" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (!file.type.startsWith("image/") || file.size > 800 * 1024) {
                        setError("Select an image smaller than 800KB.");
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setForm((current) => ({ ...current, poster: String(reader.result || "") }));
                      reader.readAsDataURL(file);
                    }} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
                    {form.poster && <img src={form.poster} alt="Service flier preview" className="mt-3 h-44 w-full rounded-2xl object-cover" />}
                  </label>
                </>}
              </div>
              {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
              <div className="mt-5 flex gap-2"><button type="submit" className="rounded-full bg-emerald-700 px-5 py-3 text-sm font-bold text-white">{editing ? "Save changes" : "Publish"}</button>{editing && <button type="button" onClick={resetForm} className="rounded-full border px-5 py-3 text-sm font-bold">Cancel</button>}</div>
            </form>
            <section className="rounded-[28px] bg-white p-5 dark:bg-slate-900">
              <h2 className="mb-2 font-bold dark:text-white">Published records</h2>
              {records.map((record) => (
                <div key={record.id} className="flex items-start justify-between gap-3 border-b border-slate-100 py-4 last:border-0 dark:border-slate-800">
                  <div className="min-w-0">
                    {record.poster && <img src={record.poster} alt="" className="mb-3 h-32 w-full max-w-xs rounded-2xl object-cover" />}
                    <p className="font-bold dark:text-white">{record.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{recordType === "announcements" || recordType === "birthdays" ? record.body : [record.date, record.time, record.location].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex shrink-0 gap-1"><button type="button" onClick={() => editRecord(record)} className="rounded-full px-3 py-2 text-xs font-bold text-emerald-700">Edit</button><button type="button" onClick={() => remove(record)} className="rounded-full px-3 py-2 text-xs font-bold text-rose-600">Remove</button></div>
                </div>
              ))}
              {records.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No published records yet.</p>}
            </section>
          </motion.div>
        </main>
      </div>
      <MenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} title="MUST AoG" subtitle="SECRETARY OFFICE" activeItem="Notices" profilePhoto={null} onProfile={() => navigate("/secretary/profile")} items={menuItems.map(([label, href]) => ({ label, href }))} onNavigate={(item) => { setMenuOpen(false); navigate(item.href); }} />
      <Navibar items={navItems} />
    </div>
  );
}
