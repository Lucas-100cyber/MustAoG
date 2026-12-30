export const roles = Object.freeze({
  MEMBER: "member",
  CELL_ADMIN: "cell-admin",
  CHURCH_ADMIN: "church-admin",
  DEPARTMENT_DIRECTOR: "department-director",
  SUPERADMIN: "superadmin",
  PROGRAM_COORDINATOR: "program-coordinator",
  SECRETARY: "secretary",
});

export const churchLeadershipRoles = Object.freeze([
  roles.CHURCH_ADMIN,
  roles.CELL_ADMIN,
  roles.DEPARTMENT_DIRECTOR,
  roles.PROGRAM_COORDINATOR,
  roles.SECRETARY,
]);

export const cellLeadershipPositions = Object.freeze([
  "chair",
  "secretary",
  "treasurer",
]);
