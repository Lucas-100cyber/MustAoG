import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Bell, Building2, CalendarDays, ChevronRight, Home, Menu, Moon, Network, Search, Sun, UserRound, X } from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";
import useAuth from "../../context/useAuth.js";
import timeBasedGreeting from "../../utils/greeting.js";
import { getRecords } from "../../lib/authApi.js";

export default function SecretaryHome() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [services, setServices] = useState([]);
  useEffect(() => {
    let active = true;
    getRecords("services").then((items) => { if (active) setServices(Array.isArray(items) ? items : []); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const firstName = user?.fullName?.split(" ")[0] || "Secretary";
  const filteredServices = services.filter((item) => item.title?.toLowerCase().includes(search.toLowerCase()));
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
            <button type="button" onClick={() => setMenuOpen(true)} className="flex items-center gap-3 text-left"><Menu size={22} /><span><span className="block text-sm font-extrabold dark:text-white">MUST <span className="text-emerald-700">AoG</span></span><span className="block text-[10px] tracking-wider text-slate-500">SECRETARY OFFICE</span></span></button>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setSearchOpen((value) => !value)} className="rounded-full p-2.5" aria-label="Search"><Search size={20} /></button>
              <button type="button" onClick={toggleTheme} className="rounded-full p-2.5" aria-label="Toggle theme">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
              <button type="button" onClick={() => navigate("/secretary/notices")} className="relative rounded-full p-2.5" aria-label="Notifications"><Bell size={20} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" /></button>
            </div>
          </div>
          {searchOpen && <div className="relative mt-3"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search services..." className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none dark:border-slate-700 dark:bg-slate-900" /></div>}
        </header>
        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-9">
            <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9">
              <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border-[35px] border-white/10" />
              <div className="relative z-10 max-w-xl"><div className="mb-5 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">Welcome to your church community</div><p className="text-sm text-emerald-100">{timeBasedGreeting()}</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{firstName}!</h1><p className="mt-3 max-w-sm text-sm leading-relaxed text-emerald-50/90">Grow in faith, stay connected, and be part of what God is doing in our community.</p><button type="button" onClick={() => navigate("/secretary/notices")} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-emerald-800">Manage notices <ArrowRight size={16} /></button></div>
            </section>
            <section><h2 className="text-lg font-bold dark:text-white">Quick access</h2><p className="mt-1 text-sm text-slate-500">Everything you need, one tap away</p><div className="mt-4 grid grid-cols-4 gap-3">{[
              ["Minutes", "/secretary/minutes"], ["Notices", "/secretary/notices"], ["Birthdays", "/secretary/notices"], ["Records", "/secretary/records"],
            ].map(([label, path]) => <button key={label} type="button" onClick={() => navigate(path)} className="flex flex-col items-center gap-2"><span className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-emerald-100 text-emerald-700"><ChevronRight size={23} /></span><span className="text-xs font-semibold text-slate-600">{label}</span></button>)}</div></section>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-[24px] bg-white p-4 dark:bg-slate-900"><p className="text-xs text-slate-500">Department</p><p className="mt-1 font-bold dark:text-white">{user?.department || "Secretariat"}</p></div><div className="rounded-[24px] bg-white p-4 dark:bg-slate-900"><p className="text-xs text-slate-500">Ministry</p><p className="mt-1 font-bold dark:text-white">{user?.ministry || "Administration"}</p></div><div className="col-span-2 rounded-[24px] bg-white p-4 sm:col-span-1 dark:bg-slate-900"><p className="text-xs text-slate-500">Office</p><p className="mt-1 font-bold dark:text-white">Secretary</p></div></section>
            <section><div className="mb-4 flex justify-between"><div><h2 className="text-lg font-bold dark:text-white">Coming up</h2><p className="mt-1 text-sm text-slate-500">Don't miss what is happening</p></div><button type="button" onClick={() => navigate("/secretary/notices")} className="text-sm font-semibold text-emerald-700">See all</button></div>{filteredServices.length ? <div className="-mx-4 flex gap-4 overflow-x-auto px-4">{filteredServices.slice(0, 6).map((service) => <article key={service.id} className="w-[275px] shrink-0 rounded-[26px] bg-white p-5 dark:bg-slate-900"><CalendarDays size={30} className="text-emerald-600" /><h3 className="mt-3 font-bold dark:text-white">{service.title}</h3><p className="mt-2 text-sm text-slate-500">{service.description}</p></article>)}</div> : <div className="rounded-[26px] bg-white p-8 text-center dark:bg-slate-900"><CalendarDays size={30} className="mx-auto text-slate-400" /><p className="mt-3 font-semibold dark:text-white">No upcoming services yet</p></div>}</section>
          </motion.div>
        </main>
      </div>
      {menuOpen && <><button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-50 bg-slate-950/40" /><aside className="fixed bottom-0 left-0 top-0 z-50 flex w-[min(82vw,340px)] flex-col bg-white p-6 dark:bg-slate-900"><div className="flex items-center justify-between"><div><p className="font-extrabold dark:text-white">MUST AoG</p><p className="text-xs text-slate-500">Secretary Office</p></div><button type="button" onClick={() => setMenuOpen(false)}><X size={21} /></button></div><div className="mt-7 space-y-2">{menuItems.map(([label, path]) => <button key={label} type="button" onClick={() => navigate(path)} className="w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold">{label}</button>)}</div><LogoutButton className="mt-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-rose-600" /></aside></>}
      <Navibar items={navItems} />
    </div>
  );
}
