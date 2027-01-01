const rolePaths = {
  member: {
    home: "/member/home",
    profile: "/member/profile",
    settings: "/member/settings",
    inbox: "/member/home?tab=announcements",
    cell: "/cell",
  },
  "cell-admin": {
    home: "/cell-admin",
    profile: "/cell-admin/profile",
    settings: "/cell-admin/settings",
    inbox: "/cell-admin?tab=announcements",
    cell: "/cell-admin/cells",
  },
  "church-admin": {
    home: "/church-admin",
    profile: "/church-admin/profile",
    settings: "/church-admin/settings",
    inbox: "/church-admin?tab=announcements",
    cell: "/cell",
  },
  "department-director": {
    home: "/department-director",
    profile: "/department-director/profile",
    settings: "/department-director/settings",
    inbox: "/department-director?tab=announcements",
    cell: "/cell",
  },
  "project-director": {
    home: "/department-director",
    profile: "/department-director/profile",
    settings: "/department-director/settings",
    inbox: "/department-director?tab=announcements",
    cell: "/cell",
  },
  superadmin: {
    home: "/superadmin",
    profile: "/superadmin/profile",
    settings: "/superadmin/settings",
    inbox: "/superadmin?tab=announcements",
    cell: "/cell",
  },
  "program-coordinator": {
    home: "/program-coordinator",
    profile: "/program-coordinator/profile",
    settings: "/program-coordinator/settings",
    inbox: "/program-coordinator?tab=announcements",
    cell: "/cell",
  },
  "project-coordinator": {
    home: "/program-coordinator",
    profile: "/program-coordinator/profile",
    settings: "/program-coordinator/settings",
    inbox: "/program-coordinator?tab=announcements",
    cell: "/cell",
  },
  secretary: {
    home: "/secretary",
    profile: "/secretary/profile",
    settings: "/secretary/settings",
    inbox: "/secretary?tab=announcements",
    cell: "/secretary/cell",
  },
  treasurer: {
    home: "/treasurer",
    profile: "/treasurer/profile",
    settings: "/treasurer/settings",
    inbox: "/treasurer?tab=announcements",
    cell: "/cell",
  },
  chair: {
    home: "/chair",
    profile: "/chair/profile",
    settings: "/chair/settings",
    inbox: "/chair?tab=announcements",
    cell: "/cell",
  },
  "vice-chair": {
    home: "/vice-chair",
    profile: "/vice-chair/profile",
    settings: "/vice-chair/settings",
    inbox: "/vice-chair?tab=announcements",
    cell: "/cell",
  },
  "vice-secretary": {
    home: "/vice-secretary",
    profile: "/vice-secretary/profile",
    settings: "/vice-secretary/settings",
    inbox: "/vice-secretary?tab=announcements",
    cell: "/cell",
  },
  "cell-director": {
    home: "/cell-director",
    profile: "/cell-director/profile",
    settings: "/cell-director/settings",
    inbox: "/cell-director?tab=announcements",
    cell: "/cell",
  },
  "media-director": {
    home: "/media-director",
    profile: "/media-director/profile",
    settings: "/media-director/settings",
    inbox: "/media-director?tab=announcements",
    cell: "/cell",
  },
  "chief-usher": {
    home: "/chief-usher",
    profile: "/chief-usher/profile",
    settings: "/chief-usher/settings",
    inbox: "/chief-usher?tab=announcements",
    cell: "/cell",
  },
  "prayer-director": {
    home: "/prayer-director",
    profile: "/prayer-director/profile",
    settings: "/prayer-director/settings",
    inbox: "/prayer-director?tab=announcements",
    cell: "/cell",
  },
};

export const expandedRoleBases = [
  "treasurer",
  "chair",
  "vice-chair",
  "vice-secretary",
  "cell-director",
  "media-director",
  "chief-usher",
  "prayer-director",
];

export const allAccountRoles = [
  "member",
  "cell-admin",
  "church-admin",
  "department-director",
  "superadmin",
  "program-coordinator",
  "secretary",
  ...expandedRoleBases,
];

export function getRolePaths(role) {
  return rolePaths[role] || rolePaths.member;
}

export function getRoleBasePath(role) {
  return getRolePaths(role).home.replace(/\/home$/, "");
}

const primaryExtraPaths = ["/learn", "/more"];

export function isPrimaryRoute(pathname, role) {
  const paths = getRolePaths(role);
  const base = getRoleBasePath(role);
  const normalized = String(pathname || "/").replace(/\/+$/, "") || "/";
  const home = String(paths.home || "").replace(/\/+$/, "") || "/";
  if (normalized === home || normalized === base) return true;
  if (normalized === "/cell") return true;
  if (primaryExtraPaths.includes(normalized)) return true;
  return false;
}
