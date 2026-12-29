import { Building2, Home, Network, UserRound } from "lucide-react";
import MemberProfile from "./member/Profile.jsx";
import MemberSettings from "./member/Settings.jsx";
import useAuth from "../context/useAuth.js";

const rolePages = {
  "cell-admin": {
    basePath: "/cell-admin",
    portalLabel: "CELL ADMINISTRATOR",
  },
  "church-admin": {
    basePath: "/church-admin",
    portalLabel: "CHURCH ADMINISTRATOR",
  },
  "department-director": {
    basePath: "/department-director",
    portalLabel: "PROJECT & DEPARTMENT DIRECTOR",
  },
  superadmin: {
    basePath: "/superadmin",
    portalLabel: "ADMINISTRATION",
  },
  "program-coordinator": {
    basePath: "/program-coordinator",
    portalLabel: "PROJECT COORDINATOR",
  },
  secretary: {
    basePath: "/secretary",
    portalLabel: "SECRETARY OFFICE",
  },
};

function getRolePage(role) {
  return rolePages[role] || rolePages["church-admin"];
}

function getRoleNavigation(role, basePath) {
  const navItems = [{ label: "Home", icon: Home, href: basePath }];
  const menuItems = [["Home", basePath]];
  if (role === "secretary") {
    navItems.push(
      { label: "Department", icon: Building2, href: "/secretary/department" },
      { label: "Cell", icon: Network, href: "/secretary/cell" },
    );
    menuItems.push(
      ["Department", "/secretary/department"],
      ["Cell", "/secretary/cell"],
      ["Minutes", "/secretary/minutes"],
      ["Notices", "/secretary/notices"],
      ["Records", "/secretary/records"],
    );
  }
  navItems.push({
    label: "Profile",
    icon: UserRound,
    href: `${basePath}/profile`,
  });
  menuItems.push(["Profile", `${basePath}/profile`], ["Settings", `${basePath}/settings`]);
  return { navItems, menuItems };
}

export function RoleProfile() {
  const { user } = useAuth();
  const { basePath, portalLabel } = getRolePage(user?.role);
  const { navItems, menuItems } = getRoleNavigation(user?.role, basePath);
  return (
    <MemberProfile
      portalLabel={portalLabel}
      navItems={navItems}
      menuItems={menuItems}
      profilePath={`${basePath}/profile`}
      profileSettingsPath={`${basePath}/settings`}
      notificationsPath={`${basePath}/notifications`}
      dashboardPath={basePath}
    />
  );
}

export function RoleSettings() {
  const { user } = useAuth();
  const { basePath } = getRolePage(user?.role);
  const { navItems } = getRoleNavigation(user?.role, basePath);
  return (
    <MemberSettings
      profilePath={`${basePath}/profile`}
      notificationsPath={`${basePath}/notifications`}
      navItems={navItems}
    />
  );
}
