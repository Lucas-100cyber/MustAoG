import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronRight,
  Clock3,
  Heart,
  MapPin,
  Menu,
  Moon,
  Play,
  Share2,
  Sun,
  Users,
  UserRound,
  X,
  Navigation,
  Settings,
  Plus,
  Minus,
} from "lucide-react";
import {FontAwesomeIcon} from '@fortawesome/react-fontawesome';
import {faFacebook, faInstagram, faTiktok, faWhatsapp, faYoutube} from "@fortawesome/free-brands-svg-icons"
import logo from "../assets/logo.jpeg";
import fellowshipImage from "../assets/images/IMG-20260320-WA0005.jpg";
import worshipImage from "../assets/images/community.jpg";
import communityImage from "../assets/images/IMG-20260314-WA0007.jpg";
import { getCommunityOverview, getRecords } from "../lib/authApi.js";
import useTheme from "../hooks/useTheme.js";
import { H1, H2, P } from "../components/FontSize.jsx";
import Card from "../components/Card.jsx"

export default function Landing() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [services, setServices] = useState([]);
  const [community, setCommunity] = useState({
    memberCount: 0,
    serviceCount: 0,
    departments: [],
    cells: [],
  });

  useEffect(() => {
    let active = true;
    Promise.all([getRecords("services"), getCommunityOverview()])
      .then(([serviceRecords, overview]) => {
        if (!active) return;
        setServices(Array.isArray(serviceRecords) ? serviceRecords : []);
        setCommunity({
          memberCount: Number(overview?.memberCount || 0),
          serviceCount: Number(overview?.serviceCount || 0),
          departments: Array.isArray(overview?.departments)
            ? overview.departments
            : [],
          cells: Array.isArray(overview?.cells) ? overview.cells : [],
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  };

  const navLinks = [
    ["Activities", "activities"],
    ["About", "about"],
    ["Community", "community"],
  ];

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="min-h-screen bg-[#f5f7f6] text-slate-900 dark:bg-slate-950 dark:text-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
        <div className="relative mx-auto flex flex-col max-w-7xl items-end justify-end px-4 py-3 sm:px-6 lg:px-10">
          
          <nav
            className="hidden items-center gap-7 md:flex md:justify-end"
            aria-label="Public navigation"
          >
            {navLinks.map(([label, id]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className="text-sm font-semibold text-slate-600 transition hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400"
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <Link
              to="/login"
              className="hidden rounded-full bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 sm:block"
            >
              Member login 
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-full p-2.5 md:hidden"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="relative min-h-[520px] overflow-hidden rounded-[32px] bg-slate-950 text-white shadow-xl"
          >
            <img
              src={worshipImage}
              alt="MUST Assemblies of God community worship"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-emerald-950/20" />
            <div className="relative z-10 flex min-h-[520px] max-w-2xl flex-col justify-end p-7 sm:p-10 lg:p-14">
              <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold backdrop-blur">
                <Heart size={14} fill="currentColor" />
                Welcome to MustAG community
              </span>
              <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                Abinding into the Annointing without measure
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
                Discover life, worship and service with MUST Assemblies of God.
                Everyone is welcome to belong, grow and make a difference.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection("activities")}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-emerald-900 transition hover:bg-emerald-50"
                >
                  Explore activities
                  <ArrowRight size={17} />
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold backdrop-blur transition hover:bg-white/15"
                >
                  Member login
                  <ChevronRight size={17} />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        <section
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10"
          id="about"
        >
          <div className="grid items-center gap-8 ">
            
            {/** About section */}
            <div>
              <H1>About Our Community</H1>
              <H2>A family growing together in faith.</H2>
              <P className="mb-6">
                We are a Christ-centered student community committed to worship,
                discipleship and meaningful service. Through gatherings, cells
                and ministry teams, there is a place for every person to
                connect.
                </P>

                {/**Our services section */}
              <Card variant="square">
                  <div className="flex justify-between p-4">
                    <H1 >
                Our Services
              </H1>
              <div className="flex items-center gap-2">
              <Minus size={20} className="text-emerald-800"/>
              <Plus size={20} className="text-emerald-800"/>
              </div>
                  </div>
                  


              {/** sunday service section */}
              <Card variant="square" className="mt-2 border-1 border-gray-300 bg-gray-100">
                <H2>Sunday services</H2>
                <P >Every Sunday we have Church service. The service is usually divided into THREE main Parts : </P>
                
                <p className="border-l-4 p-2 text-sm font-bold border-emerald-800 ">Intercession</p>
                  <P>Our opening time of fervent, fireful prayer - standing in the gap for the church, our leaders, families, communities and the nations as we prepare our hearts to encounter God </P>

                <p className="mt-2 border-l-4 p-2 text-sm font-bold border-emerald-800 ">School  of the Bible</p>
                <P>Grounded, practical Bible teaching designed to build spiritual maturity, deepen understanding of scriptures and equip believers to live out their faith daily.</P>
                
                <p className="mt-2 border-l-4 p-2 text-sm font-bold border-emerald-800 ">Main service</p>
                <P>Our central Sunday gathering featuring vibrant articles, offerings, choruses and praise and worship Songs , life-giving preaching, prayer ministry, announcements and warm welcome for everyone : wether a first time visitor or a member.</P>
              </Card>


                {/**midnight prayers section */}
              <Card variant="square" className="mt-2 border-1 border-gray-300 bg-gray-100">
              <H2>Midnight Prayers</H2>
              <P>Dedicted times of focused night of prayers and spirtual watchfulness - seeking God for breakthrough, direction, protection and revival together as Church.</P>
              
              <div className="border-l-6 bg-gray-200 p-2 px-4 dark:bg-gray-900 dark:border-gray-400">
                <P className="flex gap-3">
                <Navigation size={24}/>
                <p>volleyball court </p>
                </P>
                <P className="flex gap-3">
                  <CalendarDays/>
                  <p>Wednesday & Saturday</p>
                </P>
              <P className="flex gap-3"><Clock3/>
              <p>11:00pm - 12:00am</p>
              </P>
              </div>
              </Card>

              {/** Friday services section --with fasting*/}
              <Card variant="square" className="mt-2 border-1 border-gray-300 bg-gray-100">
              <H2>Friday Programs</H2>
              <P>We enjoy our weekends as a family after hard time of studies. It is designed to provide soothe - refreshing your brain while connecting with God. We dance, play games, pray and more and more...</P>
              </Card>

              </Card>
              {/**view community button */}
              <button
                type="button"
                onClick={() => scrollToSection("community")}
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                View our community
                <ArrowRight size={17} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                [String(community.memberCount), "Members"],
                [String(community.cells.length), "Cells"],
                [String(community.departments.length), "Departments"],
                [String(community.serviceCount), "Activities"],
              ].map(([value, label], index) => (
                <div
                  key={label}
                  className={`rounded-[24px] p-5 ${
                    index === 0
                      ? "bg-emerald-700 text-white"
                      : "bg-white shadow-sm dark:bg-slate-900"
                  }`}
                >
                  <p className="text-3xl font-extrabold">{value}</p>
                  <p
                    className={`mt-1 text-sm ${
                      index === 0
                        ? "text-emerald-100"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className="bg-white py-16 dark:bg-slate-900/40"
          id="activities"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700 dark:text-emerald-400">
                  What's new
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                  Recent & upcoming
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="hidden items-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-400 sm:flex"
              >
                View all <ChevronRight size={16} />
              </button>
            </div>

            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
              {services.map((service, index) => (
                <article
                  key={service.id}
                  className="w-[280px] shrink-0 overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:w-auto"
                >
                  <div className="h-40 overflow-hidden bg-emerald-100 dark:bg-slate-800">
                    {service.poster ? (
                      <img
                        src={service.poster}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={index === 1 ? fellowshipImage : communityImage}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {service.category}
                    </span>
                    <h3 className="mt-3 font-bold">{service.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                      {service.description}
                    </p>
                    <div className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
                      <p className="flex items-center gap-2">
                        <CalendarDays size={14} />
                        {service.date}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock3 size={14} />
                        {service.time}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin size={14} />
                        {service.venue}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10"
          id="community"
        >
          <div className="mb-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700 dark:text-emerald-400">
              Find your place
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Departments & cells
            </h2>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[28px] bg-white p-5 dark:bg-slate-900">
              <h3 className="mb-4 font-bold">Departments</h3>
              <div className="space-y-3">
                {community.departments.map(({ name, memberCount }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => navigate("/login")}
                    className="flex w-full items-center gap-3 rounded-[20px] border border-slate-100 p-3 text-left transition hover:border-emerald-100 hover:bg-emerald-50/60 dark:border-slate-800 dark:hover:border-emerald-900 dark:hover:bg-emerald-950/30"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <Users size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{name}</span>
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                        {memberCount} members
                      </span>
                    </span>
                    <ChevronRight size={18} className="text-slate-400" />
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] bg-white p-5 dark:bg-slate-900">
              <h3 className="mb-4 font-bold">Community cells</h3>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                {community.cells.map((cell) => (
                  <button
                    key={cell.name}
                    type="button"
                    onClick={() => navigate("/login")}
                    className="flex items-center justify-between rounded-[20px] bg-slate-50 p-4 text-left transition hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/40"
                  >
                    <span>
                      <span className="block font-bold">{cell.name}</span>
                      <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                        Community cell
                      </span>
                    </span>
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {cell.memberCount}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-[30px] bg-emerald-800 p-7 text-white sm:p-10">
            <div className="pointer-events-none absolute -right-14 -top-20 h-56 w-56 rounded-full border-[32px] border-white/10" />
            <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-emerald-100">
                  Stay connected
                </p>
                <h2 className="mt-1 text-3xl font-extrabold">
                  Follow our community
                </h2>
                <p className="mt-2 max-w-xl text-sm text-emerald-100">
                  Updates, testimonies and upcoming moments shared across our
                  channels.
                </p>
              </div>
              <div className="flex gap-2">
                {[
                  ['WhatsApp', faWhatsapp],
                  ["Facebook", faFacebook],
                  ["Instagram", faInstagram],
                  ["YouTube", faYoutube],
                  ['Tiktok', faTiktok]
                ].map(([label, Icon]) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={`Follow us on ${label}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                  >
                    <FontAwesomeIcon icon={Icon} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-10">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt=""
                className="h-11 w-11 rounded-full object-cover"
              />
              <p className="font-extrabold">MUST Assemblies of God</p>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
              A place to worship, find family and grow in purpose on campus.
            </p>
          </div>
          <div>
            <p className="font-bold">Explore</p>
            <div className="mt-3 space-y-2">
              {navLinks.map(([label, id]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToSection(id)}
                  className="block text-sm text-slate-500 hover:text-emerald-700 dark:text-slate-400"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-bold">Visit & connect</p>
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              <MapPin size={16} className="mt-1 shrink-0" />
              Malawi University of Science and Technology
            </p>
            <Link
              to="/login"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-400"
            >
              Member login <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400 dark:border-slate-800">
          © {new Date().getFullYear()} MUST Assemblies of God
        </div>
      </footer>

      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 18 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            role="dialog"
            aria-label="Navigation menu"
            className="fixed bottom-4 left-4 right-4 top-4 z-50 mx-auto flex max-w-[390px] flex-col overflow-hidden rounded-[32px] bg-[#1f4f4a] p-5 text-white shadow-[0_24px_80px_rgba(2,6,23,.45)] sm:bottom-6 sm:top-6"
          >
            <div className="flex items-center justify-between px-1">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15"
                aria-label="Member login"
              >
                <UserRound size={21} />
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10"
                aria-label="Close menu"
              >
                <X size={24} />
              </button>
            </div>
            <div className="mt-7 space-y-1">
              {navLinks.map(([label, id]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    scrollToSection(id);
                  }}
                  className="flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left text-[15px] font-bold text-white/90 transition hover:bg-white/10"
                >
                  {id === "activities" ? (
                    <CalendarDays size={21} />
                  ) : id === "community" ? (
                    <Users size={21} />
                  ) : (
                    <Heart size={21} />
                  )}
                  {label}
                </button>
              ))}
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left text-[15px] font-bold text-white/90 transition hover:bg-white/10"
              >
                <ArrowRight size={21} />
                Member login
              </Link>
            </div>
          </motion.aside>
        </>
      )}
    </div>
  );
}
