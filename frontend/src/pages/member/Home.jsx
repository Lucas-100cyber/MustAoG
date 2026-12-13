
import { useEffect, useState } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Home as HomeIcon,
  CalendarDays,
  Megaphone,
  UserRound,
  Bell,
  Search,
  Heart,
  ArrowRight,
  ChevronRight,
  Clock3,
  MapPin,
  X,
  Menu,
  Sparkles,
  Users,
  BookOpen,
  Cake,
  Music2,
  CalendarCheck,
  Sun,
  Moon,
} from "lucide-react";

import timeBasedGreeting from "../../utils/greeting.js";
import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useUnreadNotifications from "../../hooks/useUnreadNotifications.js";
import BirthdayModal from "../../components/BirthdayModal.jsx";
import useAuth from "../../context/useAuth.js";
import {
  cancelActivityRegistration,
  getMyActivityRegistrations,
  getConvenerActivityRegistrations,
  getRecords,
  registerForActivity,
} from "../../lib/authApi.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatDate = (date) => {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function SectionHeading({ title, subtitle, action, onAction }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>

      {action && (
        <button
          onClick={onAction}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          {action}
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}

function Shortcut({ icon: Icon, label, color, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className="group flex min-w-0 flex-col items-center gap-2"
    >
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-[22px] ${color} transition-transform duration-200 group-hover:-translate-y-1`}
      >
        <Icon size={23} strokeWidth={1.8} />
      </div>

      <span className="text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>
    </motion.button>
  );
}

function ServiceCard({ service, registered, liked, onRegister, onLike, onOpen }) {
  return (
    <motion.article
      layout
      whileTap={{ scale: 0.98 }}
      className="w-[275px] shrink-0 overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <button onClick={onOpen} className="block w-full text-left">
        <div className="relative h-40 overflow-hidden bg-emerald-100 dark:bg-slate-800">
          {service.poster ? (
            <img
              src={service.poster}
              alt={service.title}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-700 to-teal-500">
              <CalendarDays size={42} className="text-white/80" />
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold capitalize text-emerald-800 backdrop-blur">
            {service.category || "Church event"}
          </span>
        </div>

        <div className="p-4">
          <h3 className="line-clamp-1 font-bold text-slate-900 dark:text-white">
            {service.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {service.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <CalendarDays size={14} />
              {formatDate(service.date)}
            </span>

            <span className="flex items-center gap-1">
              <Clock3 size={14} />
              {service.time}
            </span>
          </div>
        </div>
      </button>

      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        <button
          onClick={onLike}
          className={`flex items-center gap-1.5 text-sm font-semibold ${
            liked
              ? "text-rose-500"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <Heart size={17} fill={liked ? "currentColor" : "none"} />
          {service.likes || 0}
        </button>

        <button
          onClick={onRegister}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            registered
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-emerald-700 text-white hover:bg-emerald-800"
          }`}
        >
          {registered ? "Registered" : "Register"}
        </button>
      </div>
    </motion.article>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function Home({ initialTab = "Home" }) {
  const shouldReduceMotion = useReducedMotion();
  const routeTo = useNavigate();
  const { user: authenticatedUser } = useAuth();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedService, setSelectedService] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [services, setServices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [convenerRegistrations, setConvenerRegistrations] = useState([]);
  const { unreadCount, markRead } = useUnreadNotifications();

  const [registered, setRegistered] = useState(new Set());
  const [liked, setLiked] = useState([]);

  const user = {
    firstName: authenticatedUser?.fullName?.split(" ")[0] || "Member",
    fullName: authenticatedUser?.fullName || "Member",
    department: authenticatedUser?.department || "",
    year: authenticatedUser?.yearOfStudy || "",
    ministry: authenticatedUser?.ministry || "Member",
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getRecords("services"),
      getRecords("announcements"),
    ])
      .then(([servicesRecords, announcementRecords]) => {
        if (!active) return;
        setServices(Array.isArray(servicesRecords) ? servicesRecords : []);
        setAnnouncements(Array.isArray(announcementRecords) ? announcementRecords : []);
      })
      .catch(() => {
        if (active) {
          setServices([]);
          setAnnouncements([]);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getMyActivityRegistrations()
      .then((registrations) => {
        if (!active) return;
        setRegistered(
          new Set(
            (Array.isArray(registrations) ? registrations : []).map(
              (registration) => registration.serviceId,
            ),
          ),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getConvenerActivityRegistrations()
      .then((registrations) => {
        if (active) setConvenerRegistrations(Array.isArray(registrations) ? registrations : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredServices = services.filter((service) =>
    service.title?.toLowerCase().includes(search.toLowerCase())
  );

  const toggleRegistration = async (id) => {
    const isRegistered = registered.has(id);
    try {
      if (isRegistered) {
        await cancelActivityRegistration(id);
      } else {
        const service = services.find((item) => String(item.id) === String(id));
        if (!service?.convenerId) {
          window.alert("This activity does not have a convener assigned.");
          return;
        }
        await registerForActivity({
          serviceId: String(id),
          activityName: service.title,
          convenerId: service.convenerId,
          convenerName: service.convenerName,
        });
      }
      setRegistered((current) => {
        const next = new Set(current);
        if (isRegistered) next.delete(id);
        else next.add(id);
        return next;
      });
    } catch (error) {
      window.alert(error.message);
    }
  };

  const toggleLike = (id) => {
    setLiked((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const navigate = (tab) => {
    if (tab === "Profile") {
      setMenuOpen(false);
      setSearchOpen(false);
      routeTo("/member/profile");
      return;
    }

    setActiveTab(tab);
    setMenuOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (activeTab === "Announcements") markRead();
  }, [activeTab, markRead]);

  const shortcuts = [
    {
      label: "Services",
      icon: CalendarCheck,
      color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      action: () => navigate("Services"),
    },
    {
      label: "Updates",
      icon: Megaphone,
      color: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
      action: () => navigate("Announcements"),
    },
    {
      label: "Devotions",
      icon: BookOpen,
      color: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
      action: () => navigate("Devotions"),
    },
  ];

  const tabs = [
    { label: "Home", icon: HomeIcon },
    { label: "Services", icon: CalendarDays },
    { label: "Announcements", icon: Megaphone },
    { label: "Profile", icon: UserRound },
  ];

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div
      className={`min-h-screen pb-28 transition-colors duration-300 ${
        darkMode ? "dark bg-slate-950" : "bg-[#f5f7f6]"
      }`}
    >
      <div className="mx-auto min-h-screen max-w-7xl">
        {/* TOP BAR */}
        <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMenuOpen(true)}
                className="rounded-full p-2 text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800"
                aria-label="Open menu"
              >
                <Menu size={22} />
              </button>

              <div>
                <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  MUST <span className="text-emerald-700 dark:text-emerald-400">AoG</span>
                </p>
                <p className="text-[10px] font-medium tracking-wider text-slate-500">
                  MEMBER PORTAL
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setSearchOpen((value) => !value)}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Search"
              >
                <Search size={20} />
              </button>

              <button
                onClick={() => setDarkMode((value) => !value)}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <button
                onClick={() => {
                  markRead();
                  navigate("Announcements");
                }}
                className="relative rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={`${unreadCount} unread notifications`}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-slate-950">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="relative mt-3">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search services..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <AnimatePresence mode="wait">
            {/* HOME */}
            {activeTab === "Home" && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
                transition={pageTransition}
                className="space-y-9"
              >
                {/* PERSONAL GREETING */}
                <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white shadow-lg shadow-emerald-900/10 sm:p-9">
                  <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border-[35px] border-white/10" />
                  <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-white/5" />

                  <div className="relative z-10 max-w-xl">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur">
                      <Sparkles size={14} />
                      Welcome to your church community
                    </div>

                    <p className="text-sm font-medium text-emerald-100">
                      {timeBasedGreeting()},
                    </p>

                    <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {user.firstName}!
                    </h1>

                    <p className="mt-3 max-w-sm text-sm leading-relaxed text-emerald-50/90">
                      Grow in faith, stay connected, and be part of what God is
                      doing in our community.
                    </p>

                    <button
                      onClick={() => navigate("Services")}
                      className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50"
                    >
                      Explore services
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </section>

                {/* QUICK ACTIONS */}
                <section>
                  <SectionHeading
                    title="Quick access"
                    subtitle="Everything you need, one tap away"
                  />

                  <div className="grid grid-cols-4 gap-3 sm:flex sm:justify-between sm:gap-6">
                    {shortcuts.map((item) => (
                      <Shortcut key={item.label} {...item} onClick={item.action} />
                    ))}
                  </div>
                </section>

                {/* MEMBER SUMMARY */}
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-[24px] bg-white p-4 dark:bg-slate-900">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <Users size={20} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Department
                    </p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {user.department}
                    </p>
                  </div>

                  <div className="rounded-[24px] bg-white p-4 dark:bg-slate-900">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <Music2 size={20} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Ministry
                    </p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {user.ministry}
                    </p>
                  </div>

                  <div className="col-span-2 rounded-[24px] bg-white p-4 dark:bg-slate-900 sm:col-span-1">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                      <BookOpen size={20} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Academic year
                    </p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {user.year}
                    </p>
                  </div>
                </section>

                {/* UPCOMING SERVICES */}
                <section>
                  <SectionHeading
                    title="Coming up"
                    subtitle="Don't miss what is happening"
                    action="See all"
                    onAction={() => navigate("Services")}
                  />

                  {services.length > 0 ? (
                    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
                      {services.slice(0, 6).map((service) => (
                        <ServiceCard
                          key={service.id}
                          service={service}
                          registered={registered.has(service.id)}
                          liked={liked.includes(service.id)}
                          onRegister={() => toggleRegistration(service.id)}
                          onLike={() => toggleLike(service.id)}
                          onOpen={() => setSelectedService(service)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-[26px] bg-white p-8 text-center dark:bg-slate-900">
                      <CalendarDays
                        size={30}
                        className="mx-auto text-slate-400"
                      />
                      <p className="mt-3 font-semibold text-slate-800 dark:text-white">
                        No upcoming services yet
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Check back later for new events.
                      </p>
                    </div>
                  )}
                </section>

                {/* COMMUNITY MESSAGE */}
                <section className="rounded-[26px] border border-emerald-100 bg-emerald-50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/40">
                  <div className="flex items-start gap-3">
                    <div className="rounded-2xl bg-white p-3 text-emerald-700 dark:bg-slate-900 dark:text-emerald-300">
                      <Sparkles size={21} />
                    </div>
                    <div>
                      <h3 className="font-bold text-emerald-950 dark:text-emerald-100">
                        Stay connected
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-emerald-800 dark:text-emerald-200">
                        Your church community is more than a place to attend.
                        It is a family to grow with and serve.
                      </p>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {/* SERVICES */}
            {activeTab === "Services" && (
              <motion.section
                key="services"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={pageTransition}
              >
                <SectionHeading
                  title="Church services"
                  subtitle="Upcoming gatherings and events"
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredServices.map((service) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      registered={registered.has(service.id)}
                      liked={liked.includes(service.id)}
                      onRegister={() => toggleRegistration(service.id)}
                      onLike={() => toggleLike(service.id)}
                      onOpen={() => setSelectedService(service)}
                    />
                  ))}
                </div>

                {filteredServices.length === 0 && (
                  <p className="rounded-3xl bg-white p-8 text-center text-sm text-slate-500 dark:bg-slate-900">
                    No matching services found.
                  </p>
                )}
              </motion.section>
            )}

            {/* ANNOUNCEMENTS */}
            {activeTab === "Announcements" && (
              <motion.section
                key="announcements"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={pageTransition}
              >
                <SectionHeading
                  title="Notifications"
                  subtitle="Announcements and updates from your church"
                />
                {convenerRegistrations.length > 0 && (
                  <div className="mb-4 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Activity registrations</p>
                    {convenerRegistrations.map((registration) => (
                      <article key={registration.id} className="rounded-[24px] bg-emerald-50 p-5 dark:bg-emerald-950/40">
                        <p className="font-bold text-slate-900 dark:text-white">{registration.memberName}</p>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Registered for <span className="font-bold">{registration.activityName}</span></p>
                        <p className="mt-2 text-xs text-slate-400">{new Date(registration.createdAt).toLocaleString()}</p>
                      </article>
                    ))}
                  </div>
                )}
                {announcements.length > 0 ? (
                  <div className="space-y-3">
                    {announcements.map((announcement) => (
                      <article key={announcement.id} className="rounded-[24px] bg-white p-5 dark:bg-slate-900">
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                            <Megaphone size={19} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 dark:text-white">
                              {announcement.title || "Church update"}
                            </h3>
                            {announcement.body && (
                              <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                                {announcement.body}
                              </p>
                            )}
                            {announcement.createdAt && (
                              <p className="mt-2 text-xs text-slate-400">
                                {new Date(announcement.createdAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[28px] bg-white p-8 text-center dark:bg-slate-900">
                    <Megaphone size={34} className="mx-auto text-emerald-600" />
                    <h3 className="mt-3 font-bold text-slate-900 dark:text-white">Stay tuned</h3>
                    <p className="mt-1 text-sm text-slate-500">Notifications will appear here when published.</p>
                  </div>
                )}
              </motion.section>
            )}

            {activeTab === "Devotions" && (
              <motion.section
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={pageTransition}
              >
                <SectionHeading
                  title={activeTab}
                  subtitle="A space for our church community"
                />

                <div className="rounded-[28px] bg-white p-8 text-center dark:bg-slate-900">
                  {activeTab === "Birthdays" ? (
                    <Cake size={34} className="mx-auto text-rose-500" />
                  ) : (
                    <BookOpen size={34} className="mx-auto text-amber-500" />
                  )}

                  <p className="mt-3 font-bold text-slate-900 dark:text-white">
                    Coming soon
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    This section is ready for its content.
                  </p>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>
      </div>

      <Navibar activeTab={activeTab} onNavigate={navigate} />
      <BirthdayModal />

      {/* SIDE MENU */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              aria-label="Close menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm"
            />

            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              className="fixed bottom-0 left-0 top-0 z-50 flex w-[min(82vw,340px)] flex-col bg-white p-6 shadow-2xl dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    MUST AoG
                  </p>
                  <p className="text-xs text-slate-500">
                    Member Portal
                  </p>
                </div>

                <button
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close menu"
                >
                  <X size={21} />
                </button>
              </div>

              <div className="my-7 rounded-3xl bg-emerald-50 p-4 dark:bg-emerald-950/50">
                <p className="font-bold text-slate-900 dark:text-white">
                  {user.fullName}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {user.department} · {user.year}
                </p>
              </div>

              <div className="space-y-2">
                {tabs.map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    onClick={() => navigate(label)}
                    className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-sm font-semibold ${
                      activeTab === label
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon size={19} />
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-auto border-t border-slate-100 pt-5 dark:border-slate-800">
                <LogoutButton className="mb-4 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:hover:bg-rose-950/30" />
                <p className="text-xs text-slate-400">
                  MUST Assemblies of God
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* SERVICE DETAILS MODAL */}
      <AnimatePresence>
        {selectedService && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-5">
            <motion.button
              aria-label="Close service details"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedService(null)}
              className="absolute inset-0"
            />

            <motion.div
              initial={{ y: 80, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[30px] bg-white dark:bg-slate-900 sm:rounded-[30px]"
            >
              <div className="relative h-52 bg-emerald-100 dark:bg-slate-800">
                {selectedService.poster ? (
                  <img
                    src={selectedService.poster}
                    alt={selectedService.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-700 to-teal-500">
                    <CalendarDays size={45} className="text-white" />
                  </div>
                )}

                <button
                  onClick={() => setSelectedService(null)}
                  className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-800 backdrop-blur"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {selectedService.category || "Church event"}
                </span>

                <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {selectedService.title}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedService.description}
                </p>

                <div className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                  <p className="flex items-center gap-3">
                    <CalendarDays size={18} className="text-emerald-600" />
                    {formatDate(selectedService.date)}
                  </p>

                  <p className="flex items-center gap-3">
                    <Clock3 size={18} className="text-emerald-600" />
                    {selectedService.time}
                  </p>

                  <p className="flex items-center gap-3">
                    <MapPin size={18} className="text-emerald-600" />
                    {selectedService.venue}
                  </p>
                </div>

                <button
                  onClick={() => toggleRegistration(selectedService.id)}
                  className="mt-7 w-full rounded-full bg-emerald-700 py-3.5 font-bold text-white transition hover:bg-emerald-800"
                >
                  {registered.has(selectedService.id)
                    ? "Cancel registration"
                    : "Register for this event"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
