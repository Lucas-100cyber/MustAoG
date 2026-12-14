import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardCheck, Moon, Settings, ShieldCheck, SquareChevronRight, Sun, UserCircle, Users } from "lucide-react";
import useTheme from "../../hooks/useTheme.js";
import { getCommunityOverview, getRecords } from "../../lib/authApi.js";
import LogoutButton from "../../components/LogoutButton.jsx";
import Header from "../../components/Header.jsx";

export default function SuperadminHome() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [stats, setStats] = useState({ members: 0, services: 0, announcements: 0 });
  useEffect(() => {
    Promise.all([getCommunityOverview(), getRecords("services"), getRecords("announcements")])
      .then(([community, services, announcements]) => setStats({ members: Number(community.memberCount || 0), services: services.length, announcements: announcements.length }))
      .catch(() => {});
  }, []);
  return (
    <div className=" min-h-screen bg-[#f5f7f6] pb-10 dark:bg-slate-950">
              <Header user/>
            <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
            <section className="rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white sm:p-9">
              <p className="text-sm text-emerald-100">System overview</p>
             <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Platform administration</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/90">Manage users, roles, records and platform-wide settings.</p>
          </section>
          <section className="mt-6 grid gap-3 sm:grid-cols-3">{[[Users, "Users", stats.members], [ShieldCheck, "Services", stats.services], [ClipboardCheck, "Announcements", stats.announcements]].map(([Icon, label, value]) =>
             <div key={label} className="rounded-[24px] bg-white p-5 dark:bg-slate-900">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Icon size={21} />
            </span>
            <p className="mt-4 text-2xl font-extrabold dark:text-white">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
            </div>)}
            </section>
            </main>
    </div>
  );
}
