import MemberProfile from "./member/Profile.jsx";
import MemberSettings from "./member/Settings.jsx";
import useAuth from "../context/useAuth.js";

const rolePages = {
  "cell-admin": "/cell-admin",
  "church-admin": "/church-admin",
  "department-director": "/department-director",
  superadmin: "/superadmin",
  "program-coordinator": "/program-coordinator",
  secretary: "/secretary",
};

function getBasePath(role) {
  return rolePages[role] || rolePages["church-admin"];
}

export function RoleProfile() {
  const { user } = useAuth();
  const basePath = getBasePath(user?.role);
  return (
    <MemberProfile
      profileSettingsPath={`${basePath}/settings`}
      dashboardPath={basePath}
    />
  );
}

export function RoleSettings() {
  const { user } = useAuth();
  const basePath = getBasePath(user?.role);
  return (
    <MemberSettings
      profilePath={`${basePath}/profile`}
    />
  );
}
