import { Building2, Home, Network, UserRound } from "lucide-react";
import MemberProfile from "../member/Profile.jsx";

export default function SecretaryProfile() {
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
  return (
    <MemberProfile
      portalLabel="SECRETARY OFFICE"
      menuLabel="Secretary Office"
      navItems={navItems}
      menuItems={menuItems}
      profileSettingsPath="/secretary/settings"
      notificationsPath="/secretary/notices"
      dashboardPath="/secretary/department"
    />
  );
}
