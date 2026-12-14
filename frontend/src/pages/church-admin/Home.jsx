import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CalendarDays, Moon, Settings, Sun, Users } from "lucide-react";
import useTheme from "../../hooks/useTheme.js";
import { getCommunityOverview, getRecords } from "../../lib/authApi.js";
import LogoutButton from "../../components/LogoutButton.jsx";
import MenuButton from "../../components/MenuButton.jsx";
import MenuPanel from "../../components/MenuPanel.jsx";

export default function ChurchAdminHome() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [stats, setStats] = useState({ members: 0, services: 0, announcements: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    Promise.all([getCommunityOverview(), getRecords("services"), getRecords("announcements")])
      .then(([community, services, announcements]) => setStats({ members: Number(community.memberCount || 0), services: services.length, announcements: announcements.length }))
      .catch(() => {});
  }, []);
  return (
    <div className="min-h-screen bg-[#f5f7f6] pb-10 dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between"><div className="flex items-center gap-3"><MenuButton onClick={() => setMenuOpen(true)} /><div><p className="text-sm font-extrabold dark:text-white">MUST <span className="text-emerald-700">AoG</span></p><p className="text-[10px] tracking-wider text-slate-500">CHURCH ADMINISTRATOR</p></div></div><div className="flex"><button type="button" onClick={toggleTheme} className="rounded-full p-2.5 text-slate-600" aria-label="Toggle theme">{theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button><button type="button" onClick={() => navigate("/member/settings")} className="rounded-full p-2.5 text-slate-600" aria-label="Settings"><Settings size={20} /></button><LogoutButton className="rounded-full p-2.5 text-rose-600 disabled:opacity-60" label="" ariaLabel="Log out" /></div></div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
        <section className="rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9"><p className="text-sm text-emerald-100">Church operations</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Church overview</h1><p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/90">Monitor people, services and announcements across the church.</p></section>
        <section className="mt-6 grid gap-3 sm:grid-cols-3">{[[Users, "Members", stats.members], [CalendarDays, "Services", stats.services], [Bell, "Announcements", stats.announcements]].map(([Icon, label, value]) => <div key={label} className="rounded-[24px] bg-white p-5 dark:bg-slate-900"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><Icon size={21} /></span><p className="mt-4 text-2xl font-extrabold dark:text-white">{value}</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>)}</section>
      </main>
      <MenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} title="MUST AoG" subtitle="CHURCH ADMINISTRATOR" onProfile={() => navigate("/member/profile")} items={[{label:"Dashboard",href:"/church-admin"},{label:"Settings",href:"/member/settings"}]} onNavigate={(item)=>{setMenuOpen(false);navigate(item.href);}} />
    </div>
  );
}
