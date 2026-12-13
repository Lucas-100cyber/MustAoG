import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Building2, ChevronRight, Home, Menu, Moon, Network, Sun, UserRound, X } from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";

export default function SecretarySectionPage({ title, description }) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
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
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <button type="button" onClick={() => setMenuOpen(true)} className="flex items-center gap-3"><Menu size={22} /><span><span className="block text-sm font-extrabold dark:text-white">MUST <span className="text-emerald-700">AoG</span></span><span className="block text-[10px] tracking-wider text-slate-500">SECRETARY OFFICE</span></span></button>
          <button type="button" onClick={toggleTheme} className="rounded-full p-2.5" aria-label="Toggle theme">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
        <motion.section initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9"><p className="text-sm text-emerald-100">Secretary workspace</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{title}</h1><p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/90">{description}</p></motion.section>
        <section className="mt-6 rounded-[28px] bg-white p-5 dark:bg-slate-900">
          {[1, 2, 3].map((item) => <button key={item} type="button" className="flex w-full items-center justify-between border-b border-slate-100 py-4 text-left last:border-0 dark:border-slate-800"><span><span className="block text-sm font-bold dark:text-white">{title} item {item}</span><span className="mt-1 block text-xs text-slate-500">Updated recently</span></span><ChevronRight size={18} className="text-slate-400" /></button>)}
        </section>
      </main>
      {menuOpen && <><button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-50 bg-slate-950/40" /><aside className="fixed bottom-0 left-0 top-0 z-50 flex w-[min(82vw,340px)] flex-col bg-white p-6 dark:bg-slate-900"><div className="flex items-center justify-between"><div><p className="font-extrabold dark:text-white">MUST AoG</p><p className="text-xs text-slate-500">Secretary Office</p></div><button type="button" onClick={() => setMenuOpen(false)}><X size={21} /></button></div><div className="mt-7 space-y-2">{menuItems.map(([label, path]) => <button key={label} type="button" onClick={() => navigate(path)} className="w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold">{label}</button>)}</div><LogoutButton className="mt-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-rose-600" /></aside></>}
      <Navibar items={navItems} />
    </div>
  );
}
