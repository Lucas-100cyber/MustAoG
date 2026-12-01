import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/images.jpeg";
import ThemeToggle from "./ThemeToggle.jsx";
import useScrollDirection from "../hooks/useScrollDirection.js";
import useAuth from "../context/useAuth.js";
import {
Menu,
X,
Bell,
Search,
HandHeart,
Settings,
LayoutGrid,
Share2,
CircleHelp,
Info,
Square,
LogOut,
LockKeyhole,
ChartNoAxesGantt,
} from "lucide-react";

export default function Header() {
const [isOpen, setIsOpen] = useState(false);
const { scrollY, isAtTop } = useScrollDirection();
const { pathname } = useLocation();
const navigate = useNavigate();
const { signOut } = useAuth();
const currentRole = pathname.split("/")[1];
const homeHref = [
  "member",
  "cell-admin",
  "church-admin",
  "department-director",
  "superadmin",
  "program-coordinator",
  "secretary",
].includes(currentRole)
  ? `/${currentRole}/home`
  : "/";
const compactProgress = Math.min(scrollY / 100, 1);
const isCompact = !isAtTop;

useEffect(() => {
if (!isOpen) return;

const handleEscape = (event) => {
  if (event.key === "Escape") setIsOpen(false);
};

const isMobile = window.matchMedia("(max-width: 767px)").matches;
const previousOverflow = document.body.style.overflow;
if (isMobile) document.body.style.overflow = "hidden";

window.addEventListener("keydown", handleEscape);

return () => {
  if (isMobile) document.body.style.overflow = previousOverflow;
  window.removeEventListener("keydown", handleEscape);
};

}, [isOpen]);

const menuItems = [
{ label: "Settings", icon: Settings, href: "/settings" },
{ label: "Add Widget", icon: LayoutGrid, href: "#widgets" },
{ label: "Share the App", icon: Share2, action: "share" },
{ label: "Get Help", icon: CircleHelp, href: "#help" },
{ label: "About", icon: Info, href: "#about" },
{ label: "About the Publisher", icon: Square, href: "#publisher" },
{ label: "Sign Out", icon: LogOut, action: "logout" },
{ label: "Change Password", icon: LockKeyhole, href: "/profile" },
{ label: "Hymn Book", icon: ChartNoAxesGantt, href: "https://www.hymne-app.vercel.app" },
];

const handleMenuAction = async (action) => {
if (action === "logout") {
  try {
    await signOut();
    setIsOpen(false);
    navigate("/login", { replace: true });
  } catch (error) {
    console.error("Could not sign out.", error);
  }
  return;
}

if (action === "share" && navigator.share) {
try {
await navigator.share({
title: "MUST AoG",
text: "http://localhost:5173/",
});
} catch (error) {
if (error.name !== "AbortError") {
console.error(error);
}
}
}

setIsOpen(false);

};

return (
<>
<header className="sticky top-0 z-50 w-full bg-[#F2F2F2]/95 backdrop-blur-md">
  <div className="mx-auto max-w-3xl px-4 md:px-8">
    <div className="flex min-h-14 items-center gap-3">
      <Link
        to={homeHref}
        aria-label="MUST AoG home"
        aria-hidden={!isCompact}
        tabIndex={isCompact ? 0 : -1}
        className={`flex shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap transition-[width,opacity] duration-300 ease-out ${
          isCompact ? "opacity-100" : "pointer-events-none w-0 opacity-0"
        }`}
        style={{ width: isCompact ? "min(48vw, 190px)" : 0 }}
      >
        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white text-gray-700 sm:h-9 sm:w-9">
          <img src={logo} alt="" className="h-full w-full object-cover" />
        </div>
        <span
          className="font-bold leading-none tracking-tight text-gray-900 transition-[font-size] duration-300"
          style={{ fontSize: `${20 - compactProgress * 2}px` }}
        >
          MUST <span className="text-gray-500">AoG</span>
        </span>
      </Link>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <ThemeToggle />
        <button
          type="button"
          aria-label="Search"
          className="hidden rounded-full p-2.5 text-gray-600 transition-colors hover:bg-white hover:text-black sm:flex"
        >
          <Search size={20} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="rounded-full p-2.5 text-gray-600 transition-colors hover:bg-white hover:text-black"
        >
          <Bell size={20} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          aria-controls="header-navigation-menu"
          className="rounded-full p-2.5 text-gray-700 transition-colors hover:bg-white"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </div>

    <Link
      to={homeHref}
      aria-label="MUST AoG home"
      aria-hidden={isCompact}
      tabIndex={isCompact ? -1 : 0}
      className={`flex items-center gap-3 overflow-hidden transition-[max-height,opacity,padding] duration-300 ease-out ${
        isCompact
          ? "pointer-events-none max-h-0 pb-0 opacity-0"
          : "max-h-28 pb-3 opacity-100"
      }`}
    >
      <div
        className="shrink-0 overflow-hidden rounded-full bg-white text-gray-700 transition-[width,height] duration-300"
        style={{
          width: "clamp(48px, 14vw, 64px)",
          height: "clamp(48px, 14vw, 64px)",
        }}
      >
        <img src={logo} alt="" className="h-full w-full object-cover" />
      </div>
      <div className="min-w-0">
        <p
          className="whitespace-nowrap font-bold leading-none tracking-tight text-gray-900 transition-[font-size] duration-300"
          style={{ fontSize: "clamp(38px, 11vw, 52px)" }}
        >
          MUST <span className="text-gray-500">AoG</span>
        </p>
        <p className="pt-1 text-[10px] font-medium tracking-wider text-gray-500 sm:text-xs">
          Anointing without measure
        </p>
      </div>
    </Link>
  </div>
  </header>

  {isOpen &&
    createPortal(
      <div className="fixed inset-0 z-[9999]">

        {/* Background Overlay */}
        <div
          className="absolute inset-0 bg-black/50 md:bg-transparent"
          onClick={() => setIsOpen(false)}
        />

        {/* Side Drawer */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          id="header-navigation-menu"
          className="absolute right-0 top-0 flex h-full w-[78%] max-w-sm flex-col rounded-l-3xl bg-[#F8F6F7] px-5 pb-8 pt-20 shadow-xl animate-in slide-in-from-right duration-300 md:fixed md:right-4 md:top-16 md:h-auto md:max-h-[calc(100vh-5rem)] md:w-80 md:rounded-2xl md:px-4 md:pt-5"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            className="absolute right-5 top-5 rounded-full p-2 text-gray-600 hover:bg-gray-200"
          >
            <X size={23} />
          </button>

          {/* Spiritual Support */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="mb-8 flex w-full items-center justify-center gap-3 rounded-full bg-black px-4 py-4 text-sm font-bold text-white transition-transform active:scale-95"
          >
            <HandHeart size={20} />
            Spiritual Support
          </button>

          {/* Menu Items */}
          <div className="flex-1 space-y-1 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;

              const className =
                "flex w-full items-center gap-4 rounded-xl px-1 py-4 text-left text-[15px] font-medium text-gray-900 transition-colors hover:bg-gray-200/70";

              return item.href ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={className}
                >
                  <Icon size={23} strokeWidth={2} />
                  {item.label}
                </a>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleMenuAction(item.action)}
                  className={className}
                >
                  <Icon size={23} strokeWidth={2} />
                  {item.label}
                </button>
              );
            })}
          </div>

        </aside>
      </div>,
      document.body
    )}
</>

);
}