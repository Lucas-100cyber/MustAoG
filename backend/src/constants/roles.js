export const roles = Object.freeze({
  MEMBER: "member",
  CELL_ADMIN: "cell-admin",
  CHURCH_ADMIN: "church-admin",
  DEPARTMENT_DIRECTOR: "department-director",
  SUPERADMIN: "superadmin",
  PROGRAM_COORDINATOR: "program-coordinator",
  SECRETARY: "secretary",
  TREASURER: "treasurer",
  CHAIR: "chair",
  VICE_CHAIR: "vice-chair",
  VICE_SECRETARY: "vice-secretary",
  CELL_DIRECTOR: "cell-director",
  MEDIA_DIRECTOR: "media-director",
  CHIEF_USHER: "chief-usher",
  PRAYER_DIRECTOR: "prayer-director",
});

export const churchLeadershipRoles = Object.freeze([
  roles.CHURCH_ADMIN,
  roles.CELL_ADMIN,
  roles.CELL_DIRECTOR,
  roles.DEPARTMENT_DIRECTOR,
  roles.PROGRAM_COORDINATOR,
  roles.SECRETARY,
  roles.VICE_SECRETARY,
  roles.TREASURER,
  roles.CHAIR,
  roles.VICE_CHAIR,
  roles.MEDIA_DIRECTOR,
  roles.CHIEF_USHER,
  roles.PRAYER_DIRECTOR,
]);

export const cellLeadershipPositions = Object.freeze([
  "chair",
  "secretary",
  "treasurer",
]);

export const departmentLeadershipPositions = Object.freeze([
  "chair",
  "secretary",
  "treasurer",
]);

export const leadershipCapabilities = Object.freeze({
  "secretary:manage-users": [roles.SECRETARY, roles.VICE_SECRETARY],
  "secretary:manage-records": [roles.SECRETARY, roles.VICE_SECRETARY],
  "secretary:manage-announcements": [
    roles.SECRETARY,
    roles.VICE_SECRETARY,
    roles.CHURCH_ADMIN,
    roles.SUPERADMIN,
  ],
  "chair:oversee": [roles.CHAIR, roles.VICE_CHAIR],
  "treasurer:view-finances": [roles.TREASURER],
  "cell-director:manage-cells": [
    roles.CELL_DIRECTOR,
    roles.CELL_ADMIN,
    roles.CHURCH_ADMIN,
    roles.SUPERADMIN,
  ],
  "media:manage-content": [
    roles.MEDIA_DIRECTOR,
    roles.CHURCH_ADMIN,
    roles.SUPERADMIN,
  ],
});

export function roleHasCapability(role, capability) {
  const allowed = leadershipCapabilities[capability] || [];
  const sharedPrimary = sharedViceRoles[role];
  return allowed.includes(role) || (sharedPrimary ? allowed.includes(sharedPrimary) : false);
}

export function roleInPrimaryGroup(role, primaryRole) {
  if (role === primaryRole) return true;
  if (primaryRole === roles.CHAIR) return role === roles.VICE_CHAIR;
  if (primaryRole === roles.SECRETARY) return role === roles.VICE_SECRETARY;
  return false;
}

// Shared vice-role capabilities are resolved centrally so assistants never get
// broader access than the office they support.
export const sharedViceRoles = Object.freeze({
  [roles.VICE_CHAIR]: roles.CHAIR,
  [roles.VICE_SECRETARY]: roles.SECRETARY,
});
