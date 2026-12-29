import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Home,
  Megaphone,
  Network,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import Header from "../../components/Header.jsx";
import MenuPanel from "../../components/MenuPanel.jsx";
import Shortcut from "../../components/Shortcut.jsx";
import SectionHeading from "../../components/SectionHeading.jsx";
import useAuth from "../../context/useAuth.js";
import timeBasedGreeting from "../../utils/greeting.js";
import { getRecords } from "../../lib/authApi.js";

export default function SecretaryHome() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [services, setServices] = useState([]);

  useEffect(() => {
    let active = true;
    getRecords("services")
      .then((items) => {
        if (active) setServices(Array.isArray(items) ? items : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.fullName?.split(" ")[0] || "Secretary";
  const query = search.trim().toLowerCase();
  const filteredServices = services.filter((item) => {
    if (!query) return true;
    return [item.title, item.description, item.location]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });

  const navItems = [
    { label: "Home", icon: Home, href: "/secretary" },
    { label: "Department", icon: Building2, href: "/secretary/department" },
    { label: "Cell", icon: Network, href: "/secretary/cell" },
    { label: "Profile", icon: UserRound, href: "/secretary/profile" },
  ];

  const menuItems = [
    ["Home", "/secretary"],
    ["Department", "/secretary/department"],
    ["Cell", "/secretary/cell"],
    ["Profile", "/secretary/profile"],
    ["Minutes", "/secretary/minutes"],
    ["Notices", "/secretary/notices"],
    ["Records", "/secretary/records"],
  ];

  const cardClass =
    "rounded-[24px] border border-[#e5e7eb]/80 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]";

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 transition-colors dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          portalLabel="SECRETARY OFFICE"
          onMenu={setMenuOpen}
          menuOpen={menuOpen}
          showSearch
          searchOpen={searchOpen}
          search={search}
          onSearchToggle={() => setSearchOpen((value) => !value)}
          onSearchChange={setSearch}
          onNotifications={() => navigate("/secretary/notices")}
        />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <section className="page-hero">
              <div className="relative z-10 mx-auto max-w-xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
                  <Sparkles size={14} />
                  Secretary office workspace
                </div>
                <p className="text-sm font-medium text-indigo-100">
                  {timeBasedGreeting()},
                </p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {firstName}!
                </h1>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-indigo-50/90">
                  Publish announcements, coordinate services, and keep official records up to date.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/secretary/notices")}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-indigo-800 shadow-sm transition hover:bg-indigo-50"
                  >
                    Manage notices <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/secretary/minutes")}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-bold text-white transition hover:bg-white/20"
                  >
                    Meeting minutes
                  </button>
                </div>
              </div>
            </section>

            <section>
              <SectionHeading
                title="Quick access"
                subtitle="Everything you need, one tap away"
              />
              <div className="grid grid-cols-4 gap-3 sm:flex sm:justify-between sm:gap-6">
                <Shortcut
                  label="Minutes"
                  icon={CalendarCheck}
                  color="bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                  onClick={() => navigate("/secretary/minutes")}
                />
                <Shortcut
                  label="Notices"
                  icon={Megaphone}
                  color="bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                  onClick={() => navigate("/secretary/notices")}
                />
                <Shortcut
                  label="Services"
                  icon={CalendarDays}
                  color="bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200"
                  onClick={() => navigate("/secretary/notices")}
                />
                <Shortcut
                  label="Records"
                  icon={BookOpen}
                  color="bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200"
                  onClick={() => navigate("/secretary/records")}
                />
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              <div className={cardClass}>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Users size={20} />
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Department
                </p>
                <p className="mt-1 truncate text-base font-extrabold">
                  {user?.department || "Secretariat"}
                </p>
              </div>
              <div className={cardClass}>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Building2 size={20} />
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Ministry
                </p>
                <p className="mt-1 truncate text-base font-extrabold">
                  {user?.ministry || "Administration"}
                </p>
              </div>
              <div className={`col-span-2 sm:col-span-1 ${cardClass}`}>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200">
                  <CalendarCheck size={20} />
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Office
                </p>
                <p className="mt-1 truncate text-base font-extrabold">Secretary</p>
              </div>
            </section>

            <section>
              <SectionHeading
                title="Coming up"
                subtitle="Published gatherings and events"
                action="See all"
                onAction={() => navigate("/secretary/notices")}
              />
              {filteredServices.length > 0 ? (
                <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
                  {filteredServices.slice(0, 6).map((service) => (
                    <article
                      key={service.id}
                      className="ui-card w-[275px] shrink-0 overflow-hidden rounded-[26px] border border-[#e5e7eb]/80 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]"
                    >
                      <div className="h-40 overflow-hidden bg-gradient-to-br from-slate-800 to-indigo-950">
                        {service.poster ? (
                          <img
                            src={service.poster}
                            alt={service.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <CalendarDays size={42} className="text-white/80" />
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="line-clamp-1 font-bold text-slate-900 dark:text-white">
                          {service.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                          {service.description || "Details to be announced."}
                        </p>
                        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <CalendarDays size={14} className="text-indigo-500" />
                          {service.date || "Date TBD"}
                          {service.time ? ` · ${service.time}` : ""}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className={`${cardClass} p-8 text-center`}>
                  <CalendarDays size={30} className="mx-auto text-indigo-400" />
                  <p className="mt-3 font-bold">No upcoming services yet</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Publish one from the Notices screen.
                  </p>
                </div>
              )}
            </section>

            <section className="flex items-start justify-between gap-4 rounded-[26px] border border-indigo-100 bg-indigo-50/90 p-5 dark:border-indigo-800/40 dark:bg-indigo-950/40">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-indigo-950 dark:text-indigo-100">
                    Keep the community informed
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-indigo-900/80 dark:text-indigo-200/90">
                    Publish notices, assign conveners to upcoming services, and celebrate today&apos;s birthdays.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/secretary/notices")}
                className="hidden shrink-0 items-center gap-1 rounded-full bg-indigo-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-800 sm:inline-flex"
              >
                Open <ChevronRight size={14} />
              </button>
            </section>
          </motion.div>
        </main>
      </div>

      <MenuPanel
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="MUST AoG"
        subtitle="SECRETARY OFFICE"
        activeItem="Home"
        profilePhoto={user?.birthdayPhoto}
        onProfile={() => navigate("/secretary/profile")}
        items={menuItems.map(([label, href]) => ({ label, href }))}
        onNavigate={(item) => {
          setMenuOpen(false);
          navigate(item.href);
        }}
      />
      <Navibar items={navItems} />
    </div>
  );
}
