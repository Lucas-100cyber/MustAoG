import { roles } from "../constants/roles.js";
import { createRecord, listRecords } from "../models/recordRepository.js";

const sections = new Set([
  "announcements",
  "birthdays",
  "services",
  "cell",
  "profile",
]);
const roleValues = new Set(Object.values(roles));
const sectionWriters = {
  announcements: new Set([roles.SECRETARY]),
  birthdays: new Set([roles.SECRETARY]),
  services: new Set([
    roles.MEMBER,
    roles.CELL_ADMIN,
    roles.CHURCH_ADMIN,
    roles.DEPARTMENT_DIRECTOR,
    roles.SUPERADMIN,
    roles.PROGRAM_COORDINATOR,
    roles.SECRETARY,
  ]),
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
  const role = request.user.role;

  if (!sections.has(section)) {
    return response.status(404).json({ error: "Unknown record section." });
  }

  const records = await listRecords(section, role);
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

  const record = await createRecord(section, role, payload);
  return response.status(201).json({ data: record });
}
