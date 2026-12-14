import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Building2, ChevronRight, Home, Moon, Network, Sun, UserRound, X } from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";
import MenuButton from "../../components/MenuButton.jsx";
import MenuPanel from "../../components/MenuPanel.jsx";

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
          <MenuButton onClick={() => setMenuOpen(true)} className="flex items-center gap-3">
            <span><span className="block text-sm font-extrabold dark:text-white">MUST <span className="text-emerald-700">AoG</span></span><span className="block text-[10px] tracking-wider text-slate-500">SECRETARY OFFICE</span></span>
          </MenuButton>
          <button type="button" onClick={toggleTheme} className="rounded-full p-2.5" aria-label="Toggle theme">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
        <motion.section initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9"><p className="text-sm text-emerald-100">Secretary workspace</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{title}</h1><p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/90">{description}</p></motion.section>
        <section className="mt-6 rounded-[28px] bg-white p-5 dark:bg-slate-900">
          {[1, 2, 3].map((item) => <button key={item} type="button" className="flex w-full items-center justify-between border-b border-slate-100 py-4 text-left last:border-0 dark:border-slate-800"><span><span className="block text-sm font-bold dark:text-white">{title} item {item}</span><span className="mt-1 block text-xs text-slate-500">Updated recently</span></span><ChevronRight size={18} className="text-slate-400" /></button>)}
        </section>
      </main>
      <MenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} title="MUST AoG" subtitle="SECRETARY OFFICE" activeItem={title} profilePhoto={null} onProfile={() => navigate("/secretary/profile")} items={menuItems.map(([label, href]) => ({ label, href }))} onNavigate={(item) => { setMenuOpen(false); navigate(item.href); }} />
      <Navibar items={navItems} />
    </div>
  );
}
