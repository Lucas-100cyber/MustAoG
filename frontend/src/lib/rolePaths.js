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
    inbox: "/secretary/notices?type=announcements",
    cell: "/secretary/cell",
  },
};

export function getRolePaths(role) {
  return rolePaths[role] || rolePaths.member;
}
