import { Building2, Home, Network, UserRound } from "lucide-react";
import MemberSettings from "../member/Settings.jsx";

export default function SecretarySettings() {
  const navItems = [
    { label: "Home", icon: Home, href: "/secretary" },
    { label: "Department", icon: Building2, href: "/secretary/department" },
    { label: "Cell", icon: Network, href: "/secretary/cell" },
    { label: "Profile", icon: UserRound, href: "/secretary/profile" },
  ];
  return (
    <MemberSettings
      profilePath="/secretary/profile"
      notificationsPath="/secretary/notices"
      navItems={navItems}
    />
  );
}
