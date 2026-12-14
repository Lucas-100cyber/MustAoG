import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Bell, CalendarDays, ChevronRight, Moon, Settings, Sun, Users } from "lucide-react";
import useTheme from "../../hooks/useTheme.js";
import { getCommunityOverview, getRecords } from "../../lib/authApi.js";
import LogoutButton from "../../components/LogoutButton.jsx";
import MenuButton from "../../components/MenuButton.jsx";
import MenuPanel from "../../components/MenuPanel.jsx";

export default function CellAdminHome() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [stats, setStats] = useState({ members: 0, services: 0, announcements: 0 });
  useEffect(() => {
    let active = true;
    Promise.all([getCommunityOverview(), getRecords("services"), getRecords("announcements")])
      .then(([community, services, announcements]) => {
        if (active) setStats({
          members: Number(community.memberCount || 0),
          services: Array.isArray(services) ? services.length : 0,
          announcements: Array.isArray(announcements) ? announcements.length : 0,
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return (
    <WorkspaceShell title="Cell management" subtitle="Cell Administrator" navigate={navigate} theme={theme} toggleTheme={toggleTheme}>
      <MetricGrid items={[["Members", stats.members, Users], ["Gatherings", stats.services, CalendarDays], ["Notices", stats.announcements, Bell]]} />
      <ActionGrid navigate={navigate} label="cell" actions={[["Add member", Users], ["Schedule gathering", CalendarDays], ["Review records", ChevronRight]]} />
    </WorkspaceShell>
  );
}

function WorkspaceShell({ title, subtitle, navigate, theme, toggleTheme, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#f5f7f6] pb-10 text-slate-900 dark:bg-slate-950 dark:text-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between"><div className="flex items-center gap-3"><MenuButton onClick={() => setMenuOpen(true)} /><div><p className="text-sm font-extrabold">MUST <span className="text-emerald-700">AoG</span></p><p className="text-[10px] tracking-wider text-slate-500">{subtitle.toUpperCase()}</p></div></div><div className="flex"><button type="button" onClick={toggleTheme} className="rounded-full p-2.5" aria-label="Toggle theme">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button><button type="button" onClick={() => navigate("/member/settings")} className="rounded-full p-2.5" aria-label="Settings"><Settings size={20} /></button><LogoutButton className="rounded-full p-2.5 text-rose-600 disabled:opacity-60" label="" ariaLabel="Log out" /></div></div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10"><section className="overflow-hidden rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9"><p className="text-sm text-emerald-100">Overview</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{title}</h1><p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/90">Coordinate your people, gatherings and follow-ups from one clear workspace.</p></section><div className="mt-6 space-y-6">{children}</div></main>
      <MenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} title="MUST AoG" subtitle={subtitle.toUpperCase()} onProfile={() => navigate("/member/profile")} items={[{label:"Dashboard",href:"/cell-admin"}, {label:"Settings",href:"/member/settings"}]} onNavigate={(item)=>{setMenuOpen(false);navigate(item.href);}} />
    </div>
  );
}

function MetricGrid({ items }) {
  return <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">{items.map(([label, value, Icon]) => <motion.div key={label} whileTap={{ scale: 0.98 }} className="rounded-[24px] bg-white p-5 dark:bg-slate-900"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><Icon size={21} /></span><p className="mt-4 text-2xl font-extrabold">{value}</p><p className="mt-1 text-sm text-slate-500">{label}</p></motion.div>)}</section>;
}

function ActionGrid({ navigate, label, actions }) {
  return <section className="rounded-[28px] bg-white p-5 dark:bg-slate-900"><h2 className="text-lg font-bold">Quick actions</h2><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">{actions.map(([name, Icon]) => <button key={name} type="button" onClick={() => navigate(`/${label === "cell" ? "cell-admin" : label}`)} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-left text-sm font-bold dark:bg-slate-800"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><Icon size={19} /></span>{name}</button>)}</div></section>;
}