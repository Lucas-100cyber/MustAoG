import { roles } from "../constants/roles.js";
import {
  createRecord,
  deleteRecord,
  listArchivedRecords,
  listRecords,
  listServiceSemesterLogs,
  updateRecord,
} from "../models/recordRepository.js";
import { getServiceDateKey } from "../services/recordLifecycle.js";
import { getActiveAcademicSemester } from "../models/communityRepository.js";

const sections = new Set([
  "announcements",
  "birthdays",
  "services",
  "cell",
  "profile",
]);
const roleValues = new Set(Object.values(roles));
const communityContentManagers = new Set([
  roles.CELL_ADMIN,
  roles.CHURCH_ADMIN,
  roles.DEPARTMENT_DIRECTOR,
  roles.SUPERADMIN,
  roles.PROGRAM_COORDINATOR,
  roles.SECRETARY,
]);
const archiveViewRoles = new Set([
  roles.SECRETARY,
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
]);
const sectionWriters = {
  announcements: new Set([roles.SECRETARY]),
  birthdays: communityContentManagers,
  services: communityContentManagers,
  cell: new Set([
    roles.MEMBER,
    roles.CELL_ADMIN,
    roles.CHURCH_ADMIN,
    roles.DEPARTMENT_DIRECTOR,
    roles.SUPERADMIN,
    roles.PROGRAM_COORDINATOR,
    roles.SECRETARY,
  ]),
  profile: new Set([
    roles.MEMBER,
    roles.CELL_ADMIN,
    roles.CHURCH_ADMIN,
    roles.DEPARTMENT_DIRECTOR,
    roles.SUPERADMIN,
    roles.PROGRAM_COORDINATOR,
    roles.SECRETARY,
  ]),
};

export async function getRecords(request, response) {
  const { section } = request.params;
  const role = request.user?.role;

  if (!sections.has(section)) {
    return response.status(404).json({ error: "Unknown record section." });
  }

  const records = await listRecords(section, role, request.user?.id ?? null);
  return response.status(200).json({ data: records });
}

export async function postRecord(request, response) {
  const { section } = request.params;
  const { payload } = request.body ?? {};
  const role = request.user.role;

  if (!sections.has(section)) {
    return response.status(404).json({ error: "Unknown record section." });
  }

  if (!roleValues.has(role) || !sectionWriters[section].has(role)) {
    return response.status(403).json({
      error: "Your account role cannot create records in this section.",
    });
  }

  if (
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return response.status(400).json({ error: "Payload must be an object." });
  }
  if (section === "services") {
    if (
      typeof payload.convenerId !== "string" ||
      !payload.convenerId.trim() ||
      typeof payload.convenerName !== "string" ||
      !payload.convenerName.trim()
    ) {
      return response.status(400).json({
        error: "A convener must be selected for every service.",
      });
    }
  }

  if (section === "services") {
    const error = validateServicePayload(payload);
    if (error) return response.status(400).json({ error });
    const activeSemester = await getActiveAcademicSemester();
    if (!activeSemester) {
      return response.status(409).json({
        error: "Set an active semester before publishing a service.",
      });
    }
    payload.semester = activeSemester.name;
  }

  const requestedScope = request.body?.scope ?? payload.scope;
  const scope = requestedScope === "personal" ? "personal" : "shared";
  const record = await createRecord(
    section,
    role,
    payload,
    request.user.id,
    scope,
  );
  return response.status(201).json({ data: record });
}

export async function patchRecord(request, response) {
  const { section, id } = request.params;
  const { payload } = request.body ?? {};
  const role = request.user.role;

  if (!sections.has(section) || !sectionWriters[section]?.has(role)) {
    return response.status(403).json({
      error: "This role cannot edit records in this section.",
    });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return response.status(400).json({ error: "Payload must be an object." });
  }
  if (section === "services") {
    if (
      typeof payload.convenerId !== "string" ||
      !payload.convenerId.trim() ||
      typeof payload.convenerName !== "string" ||
      !payload.convenerName.trim()
    ) {
      return response.status(400).json({
        error: "A convener must be selected for every service.",
      });
    }
  }

  if (section === "services") {
    const error = validateServicePayload(payload);
    if (error) return response.status(400).json({ error });
    const activeSemester = await getActiveAcademicSemester();
    if (!activeSemester) {
      return response.status(409).json({
        error: "Set an active semester before updating a service.",
      });
    }
    payload.semester = activeSemester.name;
  }

  const record = await updateRecord(
    section,
    role,
    id,
    payload,
    request.user.id,
  );
  if (!record) return response.status(404).json({ error: "Record not found." });
  return response.status(200).json({ data: record });
}

export async function deleteRecordController(request, response) {
  const { section, id } = request.params;
  const role = request.user.role;

  if (!sections.has(section) || !sectionWriters[section]?.has(role)) {
    return response.status(403).json({
      error: "This role cannot delete records in this section.",
    });
  }

  const deleted = await deleteRecord(section, role, id, request.user.id);
  if (!deleted) return response.status(404).json({ error: "Record not found." });
  return response.status(200).json({ data: { id: String(id) } });
}

function validateServicePayload(payload) {
  if (
    typeof payload.title !== "string" ||
    !payload.title.trim() ||
    payload.title.trim().length > 150
  ) {
    return "A service title of 150 characters or fewer is required.";
  }
  if (!getServiceDateKey(payload.date)) {
    return "Enter a valid service date.";
  }
  return null;
}

export async function getArchivedRecords(request, response) {
  const { section } = request.params;
  if (!["announcements", "services"].includes(section)) {
    return response.status(404).json({ error: "Unknown archive section." });
  }

  const canViewFullArchive = archiveViewRoles.has(request.user.role);
  if (!canViewFullArchive && section !== "services") {
    return response.status(403).json({ error: "Archive access is not available." });
  }

  const records = await listArchivedRecords(section, {
    checkInOnly: !canViewFullArchive,
  });
  return response.status(200).json({ data: records });
}

export async function getServiceSemesterLogs(request, response) {
  if (!archiveViewRoles.has(request.user.role)) {
    return response.status(403).json({ error: "Service log access is not available." });
  }
  const semester =
    typeof request.query.semester === "string" ? request.query.semester.trim() : "";
  const logs = await listServiceSemesterLogs(semester);
  return response.status(200).json({ data: logs });
}
