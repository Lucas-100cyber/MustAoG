import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
Menu,
X,
Bell,
Search,
Church,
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

const navLinks = [
{ label: "Home", href: "/" },
{ label: "About", href: "#about" },
{ label: "Events", href: "#events" },
{ label: "Contact", href: "#contact" },
];

useEffect(() => {
if (!isOpen) return;

const handleEscape = (event) => {
  if (event.key === "Escape") setIsOpen(false);
};

const previousOverflow = document.body.style.overflow;
document.body.style.overflow = "hidden";

window.addEventListener("keydown", handleEscape);

return () => {
  document.body.style.overflow = previousOverflow;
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
{ label: "Hymn Book", icon: ChartNoAxesGantt, href: "www.hymne-app.vercel.app" },
];

const handleMenuAction = async (action) => {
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
<div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 md:px-8">

      <a href="/" className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-gray-700">
          <Church size={23} strokeWidth={1.8} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900">
            MUST <span className="text-gray-500">AoG</span>
          </h1>

          <p className="text-[10px] font-medium tracking-wider text-gray-500">
            Annointing without measure
          </p>
        </div>
      </a>

      <nav className="hidden items-center gap-7 md:flex">
        {navLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className="text-sm font-medium text-gray-600 transition-colors hover:text-black"
          >
            {link.label}
          </a>
        ))}
      </nav>

      <div className="flex items-center gap-2">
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
          onClick={() => setIsOpen(true)}
          aria-label="Open menu"
          aria-expanded={isOpen}
          className="rounded-full p-2.5 text-gray-700 transition-colors hover:bg-white md:hidden"
        >
          <Menu size={22} />
        </button>
      </div>
    </div>
  </header>

  {isOpen &&
    createPortal(
      <div className="fixed inset-0 z-[9999] md:hidden">

        {/* Background Overlay */}
        <div
          className="absolute inset-0 bg-black/50"
          onClick={() => setIsOpen(false)}
        />

        {/* Side Drawer */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="absolute rounded-l-3xl right-0 top-0 flex h-full w-[78%] max-w-sm flex-col bg-[#F8F6F7] px-5 pb-8 pt-20 shadow-xl animate-in slide-in-from-right duration-300"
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

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleMenuAction(item.action)}
                  className="flex w-full items-center gap-4 rounded-xl px-1 py-4 text-left text-[15px] font-medium text-gray-900 transition-colors hover:bg-gray-200/70"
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