import MemberProfile from "./member/Profile.jsx";
import MemberSettings from "./member/Settings.jsx";
import useAuth from "../context/useAuth.js";

const rolePages = {
  member: "/member",
  "cell-admin": "/cell-admin",
  "church-admin": "/church-admin",
  "department-director": "/department-director",
  superadmin: "/superadmin",
  "program-coordinator": "/program-coordinator",
  secretary: "/secretary",
  treasurer: "/treasurer",
  chair: "/chair",
  "vice-chair": "/vice-chair",
  "vice-secretary": "/vice-secretary",
  "cell-director": "/cell-director",
  "media-director": "/media-director",
  "chief-usher": "/chief-usher",
  "prayer-director": "/prayer-director",
};

function getBasePath(role) {
  return rolePages[role] || rolePages["member"];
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
