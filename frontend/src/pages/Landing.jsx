import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Camera,
  ChevronLeft,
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
  X,
  Settings,
  Plus,
  Minus,
  Pause,
} from "lucide-react";
import {FontAwesomeIcon} from '@fortawesome/react-fontawesome';
import {faFacebook, faInstagram, faTiktok, faWhatsapp, faYoutube} from "@fortawesome/free-brands-svg-icons"
import logo from "../assets/logo.jpeg";
import fellowshipImage from "../assets/images/IMG-20260320-WA0005.jpg";
import worshipImage from "../assets/images/community.jpg";
import communityImage from "../assets/images/IMG-20260314-WA0007.jpg";
import { getCommunityOverview, getRecords } from "../lib/authApi.js";
import useTheme from "../hooks/useTheme.js";
import { H1, H2, H3, P } from "../components/FontSize.jsx";
import Card from "../components/Card.jsx"

function ScheduleStrip({ location, days, time }) {
  const details = [
    [MapPin, location],
    [CalendarDays, days],
    [Clock3, time],
  ];

  return (
    <div className="mt-auto pt-5">
      <div className="grid gap-2 rounded-2xl border border-indigo-400/20 bg-[#1c1f2b]/90 px-4 py-3.5 text-sm text-indigo-100">
        {details.map(([Icon, value]) => (
          <div key={value} className="flex items-center gap-2.5">
            <Icon size={16} className="shrink-0 text-indigo-300" aria-hidden="true" />
            <span className="truncate">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const highlightSlides = [
  {
    label: "SUNDAY SERVICES",
    title: "Worship, teaching, fellowship.",
    detail: "Gather in faith every Sunday.",
    image: worshipImage,
    alt: "Students gathered for a MUST AoG service",
  },
  {
    label: "MIDWEEK PRAYER",
    title: "Seek God together.",
    detail: "Wednesday and Saturday nights.",
    image: communityImage,
    alt: "Members of the campus fellowship together",
  },
  {
    label: "FRIDAY PROGRAMS",
    title: "Make room for community.",
    detail: "See announcements for this term.",
    image: fellowshipImage,
    alt: "Students sharing fellowship at MUST AoG",
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesExpanded, setServicesExpanded] = useState(true);
  const [openQuestion, setOpenQuestion] = useState(null);
  const [featureIndex, setFeatureIndex] = useState(0);
  const [featurePaused, setFeaturePaused] = useState(false);
  const [services, setServices] = useState([]);
  const [servicesStatus, setServicesStatus] = useState("loading");
  const [communityStatus, setCommunityStatus] = useState("loading");
  const [community, setCommunity] = useState({
    memberCount: 0,
    serviceCount: 0,
    departments: [],
    cells: [],
  });

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    let active = true;

    getRecords("services")
      .then((serviceRecords) => {
        if (!active) return;
        setServices(Array.isArray(serviceRecords) ? serviceRecords : []);
        setServicesStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Unable to load upcoming activities.", error);
        setServicesStatus("error");
      });

    getCommunityOverview()
      .then((overview) => {
        if (!active) return;
        setCommunity({
          memberCount: Number(overview?.memberCount || 0),
          serviceCount: Number(overview?.serviceCount || 0),
          departments: Array.isArray(overview?.departments)
            ? overview.departments
            : [],
          cells: Array.isArray(overview?.cells) ? overview.cells : [],
        });
        setCommunityStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Unable to load community overview.", error);
        setCommunityStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (shouldReduceMotion || featurePaused) return undefined;

    const timer = setInterval(() => {
      setFeatureIndex((current) => (current + 1) % highlightSlides.length);
    }, 6500);

    return () => clearInterval(timer);
  }, [featurePaused, shouldReduceMotion]);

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
    ["FAQ", "faq"],
  ];

  const faqItems = [
    [
      "Who can attend MUST AoG gatherings?",
      "We are a campus fellowship for students at MUST, and visitors are welcome to join a gathering.",
    ],
    [
      "When do you meet?",
      "Sunday services, Wednesday and Saturday midnight prayers, and Friday programs are part of our regular rhythm. Check announcements for current times and locations.",
    ],
    [
      "What happens during a Sunday service?",
      "Sunday services include intercession, a School of the Bible, and the main service with worship, teaching, prayer, and fellowship.",
    ],
    [
      "How can I get involved in a department or cell?",
      "Explore the departments and community cells above, then sign in to connect with the fellowship.",
    ],
  ];

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  const communityStats = [
    [community.memberCount, "Members", Users],
    [community.cells.length, "Cells", MapPin],
    [community.departments.length, "Departments", Building2],
    [community.serviceCount, "Activities", CalendarDays],
  ];
  const hasCommunityStats = communityStats.some(([value]) => value > 0);

  return (
    <div className="landing-page min-h-screen bg-[#0c0d12] text-slate-100 dark:bg-[#0c0d12] dark:text-white">
      <header className={`sticky top-3 ${menuOpen ? "z-[60]" : "z-40"} mx-3 rounded-full border border-white/10 bg-[#0c0d12]/90 text-white shadow-xl shadow-indigo-950/15 backdrop-blur-2xl sm:mx-6 lg:mx-8 lg:max-w-7xl xl:mx-auto`}>
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-3 py-2 sm:px-5 lg:px-7">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl" aria-label="MUST Assemblies of God home">
            <img src={logo} alt="" className="h-10 w-10 rounded-full border border-white/15 object-cover shadow-sm" />
            <span>
              <span className="block text-sm font-extrabold tracking-tight">
                MUST <span className="font-black text-indigo-300">AoG</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-[0.12em] text-white/55">
                CAMPUS FELLOWSHIP
              </span>
            </span>
          </Link>
          
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {navLinks.map(([label, id]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className="rounded-full px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="inline-flex h-9 items-center rounded-full bg-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-indigo-500 sm:h-10 sm:px-5 sm:text-sm"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white md:flex"
              aria-label={`Switch portal to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10 md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="neon-mist relative overflow-hidden rounded-[32px] border border-indigo-200/10 bg-[#0c0d12] text-white shadow-2xl shadow-indigo-950/25 sm:rounded-[40px]"
          >
            <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-indigo-500/10 blur-[110px]" />
            <div className="pointer-events-none absolute -bottom-32 left-[28%] h-72 w-72 rounded-full bg-indigo-500/[0.07] blur-[110px]" />
            <div className="relative z-10 grid min-h-[460px] grid-cols-1 items-center gap-10 p-6 sm:p-10 lg:min-h-[560px] lg:grid-cols-[1.05fr_0.95fr] lg:p-14">
              <div className="mx-auto flex max-w-3xl flex-col items-center text-center lg:mx-0 lg:items-start lg:text-left">
                <span className="mb-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-indigo-200/15 bg-white/[0.04] px-4 py-2 text-[10px] font-bold tracking-[0.08em] text-indigo-100/85 backdrop-blur sm:text-xs sm:tracking-[0.12em]">
                  <Heart size={14} className="text-indigo-300" fill="currentColor" />
                  MUST AoG · CAMPUS FELLOWSHIP
                </span>
                <h1 className="text-5xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
                  Grow in faith.
                  <span className="mt-1 block bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                    Find your people.
                  </span>
                </h1>
                <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                  A campus fellowship for worship, friendship, and meaningful
                  service. Come as you are; grow with us.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-400 lg:justify-start">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
                    Worship
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
                    Community
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
                    Purpose
                  </span>
                </div>
                <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap lg:justify-start">
                  <Link
                    to="/register"
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-indigo-600 px-7 text-sm font-extrabold text-white shadow-lg shadow-indigo-950/40 transition hover:bg-indigo-500"
                  >
                    Get started
                    <ArrowRight size={17} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => scrollToSection("activities")}
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.05] px-6 text-sm font-bold text-white/90 transition hover:border-white/25 hover:bg-white/10"
                  >
                    Upcoming services
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...pageTransition, delay: shouldReduceMotion ? 0 : 0.12 }}
                whileHover={shouldReduceMotion ? {} : { y: -4 }}
                className="relative mx-auto w-full max-w-[500px]"
                role="region"
                aria-roledescription="carousel"
                aria-label="Featured fellowship moments"
              >
                <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.04] p-2 shadow-2xl shadow-black/30">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={highlightSlides[featureIndex].label}
                      role="group"
                      aria-roledescription="slide"
                      aria-label={`${featureIndex + 1} of ${highlightSlides.length}`}
                      initial={shouldReduceMotion ? false : { opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={shouldReduceMotion ? {} : { opacity: 0, x: -18 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.28 }}
                      className="relative aspect-[4/3] overflow-hidden rounded-[24px]"
                    >
                      <img
                        src={highlightSlides[featureIndex].image}
                        alt={highlightSlides[featureIndex].alt}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d12]/95 via-[#0c0d12]/10 to-transparent" />
                      <div className="absolute bottom-5 left-5 right-5">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-indigo-200">
                          {highlightSlides[featureIndex].label}
                        </p>
                        <p className="mt-2 text-xl font-extrabold text-white">
                          {highlightSlides[featureIndex].title}
                        </p>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                  <div className="px-3 py-3 sm:px-4">
                    <button
                      type="button"
                      onClick={() => scrollToSection("about")}
                      className="flex w-full items-center gap-3 text-left"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                        <CalendarDays size={19} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-white">
                          Explore our gatherings
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-400">
                          {highlightSlides[featureIndex].detail}
                        </span>
                      </span>
                      <ChevronRight size={17} className="shrink-0 text-indigo-200" />
                    </button>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center">
                        {highlightSlides.map((slide, index) => (
                          <button
                            key={slide.label}
                            type="button"
                            aria-label={`Show ${slide.label.toLowerCase()} preview`}
                            aria-current={index === featureIndex ? "true" : undefined}
                            onClick={() => setFeatureIndex(index)}
                            className="flex h-8 w-8 items-center justify-center"
                          >
                            <span
                              className={`h-2 rounded-full transition-all ${
                                index === featureIndex
                                  ? "w-6 bg-indigo-300"
                                  : "w-2 bg-white/25"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Previous featured gathering"
                          onClick={() =>
                            setFeatureIndex(
                              (current) =>
                                (current - 1 + highlightSlides.length) %
                                highlightSlides.length,
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full text-indigo-200 transition hover:bg-white/10"
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label={
                            featurePaused
                              ? "Resume featured rotation"
                              : "Pause featured rotation"
                          }
                          aria-pressed={featurePaused}
                          onClick={() => setFeaturePaused((paused) => !paused)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-indigo-200 transition hover:bg-white/10"
                        >
                          {featurePaused ? <Play size={16} /> : <Pause size={16} />}
                        </button>
                        <button
                          type="button"
                          aria-label="Next featured gathering"
                          onClick={() =>
                            setFeatureIndex(
                              (current) => (current + 1) % highlightSlides.length,
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full text-indigo-200 transition hover:bg-white/10"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <motion.div
                  aria-hidden="true"
                  animate={shouldReduceMotion ? {} : { y: [0, -7, 0] }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 5,
                    repeat: shouldReduceMotion ? 0 : Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute -left-7 top-8 hidden items-center gap-3 rounded-2xl border border-white/10 bg-[#14161f]/90 px-4 py-3 shadow-xl backdrop-blur-xl lg:flex"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-200">
                    <Users size={19} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-white">Find your community</span>
                    <span className="mt-0.5 block text-xs text-slate-400">Faith grows together</span>
                  </span>
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </section>

        <section
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10"
          id="about"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <H1 color="!text-indigo-300">About Our Community</H1>
              <H2 color="text-white">A family growing together in faith.</H2>
              <P className="!text-slate-300">
                We are a Christ-centered student community committed to worship,
                discipleship, and meaningful service. Through gatherings, cells,
                and ministry teams, there is a place for every person to
                connect.
              </P>
              <button
                type="button"
                onClick={() => scrollToSection("community")}
                className="group mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-5 text-sm font-bold text-indigo-100 transition hover:border-indigo-400/40 hover:bg-white/10"
              >
                Explore departments & cells
                <ArrowRight
                  size={16}
                  className="transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </button>
            </div>

            {communityStatus === "loading" ? (
              <div
                className="grid grid-cols-2 gap-4"
                role="status"
                aria-label="Loading community statistics"
              >
                {[0, 1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="ui-card rounded-[24px] p-6"
                    aria-hidden="true"
                  >
                    <div className="skeleton h-9 w-16 rounded-lg" />
                    <div className="skeleton mt-3 h-4 w-24 rounded-md" />
                  </div>
                ))}
              </div>
            ) : communityStatus === "error" ? (
              <div
                className="ui-card rounded-[24px] p-6 text-sm text-slate-300"
                role="status"
              >
                Community statistics are unavailable right now.
              </div>
            ) : hasCommunityStats ? (
              <div className="grid grid-cols-2 gap-4">
                {communityStats.map(([value, label, Icon], index) => (
                  <motion.div
                    key={label}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.35,
                      delay: shouldReduceMotion ? 0 : index * 0.06,
                    }}
                    className={`relative rounded-[24px] border p-6 ${
                      index === 0
                        ? "border-indigo-400/30 bg-gradient-to-br from-slate-900 to-indigo-950 text-white shadow-lg shadow-indigo-950/30"
                        : "ui-card border-white/10 bg-[#14161f] text-slate-100"
                    }`}
                  >
                    <Icon
                      size={20}
                      aria-hidden="true"
                      className={`absolute right-5 top-5 ${
                        index === 0 ? "text-white/45" : "text-indigo-300/45"
                      }`}
                    />
                    <p className="text-4xl font-extrabold tabular-nums tracking-tight">
                      {value}
                    </p>
                    <p
                      className={`mt-1.5 text-sm font-medium ${
                        index === 0 ? "text-indigo-100" : "text-slate-400"
                      }`}
                    >
                      {label}
                    </p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="ui-card rounded-[24px] p-6 text-sm text-slate-300">
                Community statistics will appear here as we grow together.
              </div>
            )}
          </div>

          <div className="mt-14">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <H1 color="!text-indigo-300">Our Services</H1>
                <p className="mt-1.5 text-sm text-slate-400">
                  Gather, grow, and serve together throughout the week.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setServicesExpanded((current) => !current)}
                aria-label={servicesExpanded ? "Collapse our services" : "Expand our services"}
                aria-controls="our-services-content"
                aria-expanded={servicesExpanded}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-xs font-bold text-indigo-200 transition hover:bg-white/10"
              >
                {servicesExpanded ? (
                  <>
                    Hide <Minus size={15} />
                  </>
                ) : (
                  <>
                    Show <Plus size={15} />
                  </>
                )}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {servicesExpanded && (
                <motion.div
                  key="service-details"
                  id="our-services-content"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.3,
                    ease: "easeInOut",
                  }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-5 lg:grid-cols-3">
                    <motion.div
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
                      className="flex"
                    >
                      <Card variant="outlined" padding="lg" className="flex w-full flex-col">
                        <H3 color="text-white">Sunday services</H3>
                        <P className="!mt-2 !text-sm !text-slate-300">
                          Each Sunday gathering includes three main parts:
                        </P>

                        <ul className="mt-4 space-y-3 text-sm text-slate-300">
                          <li className="border-l-2 border-indigo-400/70 pl-3">
                            <span className="block font-bold text-white">Intercession</span>
                            <span className="text-slate-400">
                              Prayer for our church, leaders, campus, and nations.
                            </span>
                          </li>
                          <li className="border-l-2 border-indigo-400/70 pl-3">
                            <span className="block font-bold text-white">School of the Bible</span>
                            <span className="text-slate-400">
                              Practical, scripture-centered teaching for daily life.
                            </span>
                          </li>
                          <li className="border-l-2 border-indigo-400/70 pl-3">
                            <span className="block font-bold text-white">Main service</span>
                            <span className="text-slate-400">
                              Worship, preaching, prayer, and welcoming fellowship.
                            </span>
                          </li>
                        </ul>

                        <ScheduleStrip
                          location="Check announcements"
                          days="Sundays"
                          time="See weekly schedule"
                        />
                      </Card>
                    </motion.div>

                    <motion.div
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.35,
                        delay: shouldReduceMotion ? 0 : 0.06,
                      }}
                      className="flex"
                    >
                      <Card variant="outlined" padding="lg" className="flex w-full flex-col">
                        <H3 color="text-white">Midnight Prayers</H3>
                        <P className="!mt-2 !text-sm !text-slate-300">
                          Dedicated nights of prayer and spiritual watchfulness
                          as we seek God for breakthrough, direction, protection,
                          and revival.
                        </P>
                        <ScheduleStrip
                          location="Volleyball court"
                          days="Wednesday & Saturday"
                          time="11:00 pm – 12:00 am"
                        />
                      </Card>
                    </motion.div>

                    <motion.div
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.35,
                        delay: shouldReduceMotion ? 0 : 0.12,
                      }}
                      className="flex"
                    >
                      <Card variant="outlined" padding="lg" className="flex w-full flex-col">
                        <H3 color="text-white">Friday Programs</H3>
                        <P className="!mt-2 !text-sm !text-slate-300">
                          Designed to help you unwind after a full week of
                          classes, Friday gatherings bring students together for
                          games, fellowship, prayer, and worship.
                        </P>
                        <ScheduleStrip
                          location="Check announcements"
                          days="Fridays"
                          time="Termly schedule"
                        />
                      </Card>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <section
          className="pt-8 pb-12 sm:py-12"
          id="activities"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-indigo-300">
                  What's new
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                  Recent & upcoming
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="hidden items-center gap-1 text-sm font-bold text-indigo-300 sm:flex"
              >
                View all <ChevronRight size={16} />
              </button>
            </div>

            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
              {servicesStatus === "loading" && (
                <>
                  <span className="sr-only" role="status">
                    Loading upcoming activities
                  </span>
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="ui-card w-[280px] shrink-0 rounded-[26px] p-5 sm:w-auto"
                      aria-hidden="true"
                    >
                      <div className="skeleton h-40 rounded-2xl" />
                      <div className="skeleton mt-5 h-5 w-2/3 rounded-md" />
                      <div className="skeleton mt-3 h-4 w-full rounded-md" />
                      <div className="skeleton mt-2 h-4 w-4/5 rounded-md" />
                    </div>
                  ))}
                </>
              )}
              {servicesStatus === "error" && (
                <div
                  className="ui-card flex min-h-40 w-full flex-col items-center justify-center rounded-[26px] p-6 text-center text-slate-900 dark:text-slate-100 sm:col-span-2 lg:col-span-3"
                  role="status"
                >
                  <CalendarDays size={26} className="mb-3 text-indigo-400" aria-hidden="true" />
                  <p className="font-bold">Upcoming activities are unavailable right now.</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Please check back soon.
                  </p>
                </div>
              )}
              {servicesStatus === "ready" && services.length === 0 && (
                <div className="ui-card flex min-h-40 w-full flex-col items-center justify-center rounded-[26px] p-6 text-center text-slate-900 dark:text-slate-100 sm:col-span-2 lg:col-span-3">
                  <CalendarDays size={26} className="mb-3 text-indigo-400" aria-hidden="true" />
                  <p className="font-bold">No upcoming events posted yet.</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Check back soon for what&apos;s next.
                  </p>
                </div>
              )}
              {servicesStatus === "ready" && services.map((service, index) => (
                <motion.article
                  key={service.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.4,
                    delay: shouldReduceMotion ? 0 : Math.min(index * 0.08, 0.24),
                  }}
                  whileHover={shouldReduceMotion ? {} : { y: -5 }}
                  whileTap={shouldReduceMotion ? {} : { scale: 0.985 }}
                  className="ui-card w-[280px] shrink-0 overflow-hidden rounded-[26px] border border-[#e5e7eb]/70 bg-white text-slate-900 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 sm:w-auto"
                >
                  <div className="h-40 overflow-hidden bg-indigo-100 dark:bg-slate-800">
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
                    <span className="rounded-full bg-indigo-950 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">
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
                    <button
                      type="button"
                      onClick={() => navigate("/login")}
                      className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-indigo-300"
                    >
                      View details <ArrowRight size={16} />
                    </button>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10"
          id="community"
        >
          <div className="mb-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-indigo-300">
              Find your place
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Departments & cells
            </h2>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[28px] border border-white/10 bg-[#14161f] p-6 text-slate-100">
              <h3 className="mb-4 text-lg font-extrabold tracking-tight text-white">Departments</h3>
              <div className="space-y-3">
                {community.departments.length === 0 ? (
                  <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-5 text-sm text-slate-400">
                    Departments will appear here once published.
                  </p>
                ) : (
                  community.departments.map(({ name, memberCount }) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => navigate("/login")}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-left transition hover:border-indigo-400/40 hover:bg-white/[0.07]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                        <Users size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold text-white">{name}</span>
                        <span className="mt-0.5 block text-xs tabular-nums text-slate-400">
                          {memberCount} members
                        </span>
                      </span>
                      <ChevronRight
                        size={18}
                        className="shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-200"
                      />
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-[#14161f] p-6 text-slate-100">
              <h3 className="mb-4 text-lg font-extrabold tracking-tight text-white">Community cells</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {community.cells.length === 0 ? (
                  <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-5 text-sm text-slate-400">
                    Community cells will appear here once published.
                  </p>
                ) : (
                  community.cells.map((cell) => (
                    <button
                      key={cell.name}
                      type="button"
                      onClick={() => navigate("/login")}
                      className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-indigo-400/40 hover:bg-white/[0.07]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-white">{cell.name}</span>
                        <span className="mt-0.5 block text-xs text-slate-400">
                          Community cell
                        </span>
                      </span>
                      <span className="ml-3 rounded-full bg-indigo-500/15 px-3 py-1 text-sm font-extrabold tabular-nums text-indigo-200">
                        {cell.memberCount}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-7 text-white sm:p-10">
            <div className="pointer-events-none absolute -right-14 -top-20 h-56 w-56 rounded-full border-[32px] border-white/10" />
            <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-indigo-100">
                  Stay connected
                </p>
                <h2 className="mt-1 text-3xl font-extrabold">
                  Follow our community
                </h2>
                <p className="mt-2 max-w-xl text-sm text-indigo-100">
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
                  <motion.button
                    key={label}
                    type="button"
                    aria-label={`Follow us on ${label}`}
                    whileHover={shouldReduceMotion ? {} : { scale: 1.08 }}
                    whileTap={shouldReduceMotion ? {} : { scale: 0.94 }}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                  >
                    <FontAwesomeIcon icon={Icon} className="h-[22px] w-[22px]" />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10"
          id="faq"
        >
          <div className="mb-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-indigo-300">
              Good to know
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Common questions
            </h2>
          </div>
          <div className="max-w-3xl divide-y divide-white/10 border-y border-white/10">
            {faqItems.map(([question, answer], index) => {
              const isOpen = openQuestion === index;
              const answerId = `faq-answer-${index}`;

              return (
                <motion.div
                  key={question}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.3,
                    delay: shouldReduceMotion ? 0 : index * 0.04,
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() =>
                      setOpenQuestion((current) =>
                        current === index ? null : index,
                      )
                    }
                    className="flex min-h-16 w-full items-center justify-between gap-5 py-5 text-left text-base font-bold text-white transition hover:text-indigo-200"
                  >
                    {question}
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-indigo-200">
                      {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={answerId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: shouldReduceMotion ? 0 : 0.24,
                          ease: "easeInOut",
                        }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 pr-14 text-sm leading-7 text-slate-300">
                          {answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-transparent">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-7 px-4 py-8 sm:px-6 md:grid-cols-3 lg:px-10">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt=""
                className="h-11 w-11 rounded-full object-cover"
              />
              <p className="font-extrabold">MUST Assemblies of God</p>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-300">
              A place to worship, find family and grow in purpose on campus.
            </p>
          </div>
          <div>
            <p className="font-bold">Explore</p>
            <div className="mt-2 space-y-1">
              {navLinks.map(([label, id]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToSection(id)}
                  className="flex min-h-10 items-center text-sm text-slate-400 hover:text-indigo-300"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-bold">Visit & connect</p>
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-300">
              <MapPin size={16} className="mt-1 shrink-0" />
              Malawi University of Science and Technology
            </p>
            <Link
              to="/login"
              className="mt-2 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-indigo-300"
            >
              Member login <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} MUST Assemblies of God
        </div>
      </footer>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              key="menu-backdrop"
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              className="menu-backdrop fixed inset-0 z-40"
            />
            <motion.aside
              key="navigation-menu"
              initial={shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? {} : { opacity: 0, y: -8, scale: 0.985 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: "easeOut" }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="menu-surface fixed top-20 left-4 right-4 z-50 mx-auto flex max-h-[calc(100dvh-6rem)] max-w-7xl flex-col overflow-y-auto rounded-[28px] border p-5 shadow-2xl sm:top-[5.5rem] sm:left-6 sm:right-6 sm:p-8 lg:left-8 lg:right-8"
            >
              <div className="flex items-center justify-between px-4">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-300">
                  Explore MUST AoG
                </p>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
                  aria-label="Toggle theme"
                >
                  {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
                </button>
              </div>
              <nav className="mt-3" aria-label="Menu">
                {navLinks.map(([label, id]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => scrollToSection(id)}
                    className="flex min-h-12 w-full items-center justify-between rounded-xl px-4 py-3 text-left text-lg font-bold text-white/90 transition hover:bg-white/[0.07] hover:text-white"
                  >
                    {label}
                    <ChevronRight size={18} className="text-indigo-300/60" />
                  </button>
                ))}
              </nav>
              <div className="mt-5 grid gap-3">
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-indigo-600 px-5 text-sm font-extrabold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-500"
                >
                  Get started
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-12 w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-sm font-bold text-white/90 transition hover:bg-white/10"
                >
                  Member login
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
