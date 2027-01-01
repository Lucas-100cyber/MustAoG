import { departmentLeadershipPositions, roles } from "../constants/roles.js";
import {
  createDepartment,
  createDepartmentAnnouncement,
  deleteDepartment,
  deleteDepartmentAnnouncement,
  findDepartmentAnnouncement,
  findDepartmentById,
  getDepartmentDetail,
  listDepartmentsForOverview,
  replaceDepartmentLeaders,
  setDepartmentOffice,
  updateDepartment,
} from "../models/departmentRepository.js";

const departmentAdministrators = new Set([roles.CHURCH_ADMIN, roles.SUPERADMIN]);
const fullDirectoryRoles = new Set([
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
  roles.SECRETARY,
  roles.VICE_SECRETARY,
]);
const announcementManagers = new Set([
  roles.SECRETARY,
  roles.VICE_SECRETARY,
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
]);

function canViewAllDepartments(user) {
  return fullDirectoryRoles.has(user.role);
}

function canViewDepartment(user, department) {
  return (
    canViewAllDepartments(user) ||
    department.isMember ||
    department.isLeader ||
    department.isOfficeHolder
  );
}

function canManageAnnouncements(user, department, leaders, isMember) {
  if (announcementManagers.has(user.role)) return true;
  if (user.role !== roles.DEPARTMENT_DIRECTOR) return false;
  return (
    isMember ||
    leaders.some((leader) => leader.id === String(user.id))
  );
}

function parseDepartmentBody(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";
  if (!name || name.length > 100) {
    return { error: "Department name must be 1 to 100 characters." };
  }
  if (description.length > 500) {
    return { error: "Department description must be 500 characters or fewer." };
  }
  return { name, description };
}

export async function getDepartments(request, response) {
  const departments = await listDepartmentsForOverview(request.user.id);
  const visible = canViewAllDepartments(request.user)
    ? departments
    : departments.filter((department) => canViewDepartment(request.user, department));
  return response.status(200).json({
    data: visible.map((department) => ({
      ...department,
      canManageDepartment: departmentAdministrators.has(request.user.role),
      canManageLeaders: departmentAdministrators.has(request.user.role),
      canManageOffices: departmentAdministrators.has(request.user.role),
      canManageAnnouncements: canManageAnnouncements(
        request.user,
        department,
        department.leaders,
        department.isMember,
      ),
    })),
  });
}

export async function getDepartment(request, response) {
  const id = String(request.params.departmentId || "");
  if (!/^\d+$/.test(id)) {
    return response.status(400).json({ error: "Choose a valid department." });
  }
  const detail = await getDepartmentDetail(id);
  if (!detail) {
    return response.status(404).json({ error: "Department not found." });
  }
  const isMember = detail.members.some(
    (member) => member.id === String(request.user.id),
  );
  const isLeader = detail.leaders.some(
    (leader) => leader.id === String(request.user.id),
  );
  const isOfficeHolder = detail.offices.some(
    (office) => office.id === String(request.user.id),
  );
  if (
    !canViewDepartment(request.user, {
      isMember,
      isLeader,
      isOfficeHolder,
    })
  ) {
    return response.status(403).json({
      error: "You can only view departments you belong to.",
    });
  }
  const canAnnounce = canManageAnnouncements(
    request.user,
    detail.department,
    detail.leaders,
    isMember,
  );
  return response.status(200).json({
    data: {
      ...detail,
      isMember,
      isLeader,
      isOfficeHolder,
      canManageDepartment: departmentAdministrators.has(request.user.role),
      canManageLeaders: departmentAdministrators.has(request.user.role),
      canManageOffices: departmentAdministrators.has(request.user.role),
      canManageAnnouncements: canAnnounce,
    },
  });
}

export async function postDepartment(request, response) {
  if (!departmentAdministrators.has(request.user.role)) {
    return response.status(403).json({ error: "Church administrator access required." });
  }
  const parsed = parseDepartmentBody(request.body);
  if (parsed.error) return response.status(400).json({ error: parsed.error });
  const result = await createDepartment({
    ...parsed,
    actorUserId: request.user.id,
    actorName: request.user.fullName,
  });
  if (result.duplicate) {
    return response.status(409).json({ error: "A department with that name already exists." });
  }
  return response.status(201).json({ data: result });
}

export async function patchDepartment(request, response) {
  if (!departmentAdministrators.has(request.user.role)) {
    return response.status(403).json({ error: "Church administrator access required." });
  }
  const id = String(request.params.departmentId || "");
  if (!/^\d+$/.test(id)) {
    return response.status(400).json({ error: "Choose a valid department." });
  }
  const parsed = parseDepartmentBody(request.body);
  if (parsed.error) return response.status(400).json({ error: parsed.error });
  const result = await updateDepartment(id, {
    ...parsed,
    actorUserId: request.user.id,
    actorName: request.user.fullName,
  });
  if (result.notFound) return response.status(404).json({ error: "Department not found." });
  if (result.duplicate) {
    return response.status(409).json({ error: "A department with that name already exists." });
  }
  return response.status(200).json({ data: result });
}

export async function removeDepartment(request, response) {
  if (!departmentAdministrators.has(request.user.role)) {
    return response.status(403).json({ error: "Church administrator access required." });
  }
  const id = String(request.params.departmentId || "");
  if (!/^\d+$/.test(id)) {
    return response.status(400).json({ error: "Choose a valid department." });
  }
  const result = await deleteDepartment(id, {
    actorUserId: request.user.id,
    actorName: request.user.fullName,
  });
  if (result.notFound) return response.status(404).json({ error: "Department not found." });
  return response.status(200).json({ data: { deleted: true } });
}

export async function putDepartmentLeaders(request, response) {
  if (!departmentAdministrators.has(request.user.role)) {
    return response.status(403).json({ error: "Church administrator access required." });
  }
  const id = String(request.params.departmentId || "");
  if (!/^\d+$/.test(id)) {
    return response.status(400).json({ error: "Choose a valid department." });
  }
  const raw = request.body?.userIds;
  if (!Array.isArray(raw)) {
    return response.status(400).json({ error: "Choose department leaders." });
  }
  const userIds = [...new Set(raw.map((value) => String(value)))];
  if (userIds.some((value) => !/^\d+$/.test(value))) {
    return response.status(400).json({ error: "Choose valid department leaders." });
  }
  const result = await replaceDepartmentLeaders(id, userIds, {
    actorUserId: request.user.id,
    actorName: request.user.fullName,
  });
  if (result.notFound) return response.status(404).json({ error: "Department not found." });
  if (result.invalidMember) {
    return response.status(400).json({
      error: "Department leaders must be active members of the department.",
    });
  }
  return response.status(200).json({ data: { updated: true } });
}

export async function postDepartmentAnnouncement(request, response) {
  const id = String(request.params.departmentId || "");
  if (!/^\d+$/.test(id)) {
    return response.status(400).json({ error: "Choose a valid department." });
  }
  const detail = await getDepartmentDetail(id);
  if (!detail) return response.status(404).json({ error: "Department not found." });
  const isMember = detail.members.some(
    (member) => member.id === String(request.user.id),
  );
  if (!canManageAnnouncements(request.user, detail.department, detail.leaders, isMember)) {
    return response.status(403).json({
      error: "Only department directors and church administrators can post department announcements.",
    });
  }
  const title = typeof request.body?.title === "string" ? request.body.title.trim() : "";
  const body = typeof request.body?.body === "string" ? request.body.body.trim() : "";
  if (!title || title.length > 150) {
    return response.status(400).json({ error: "Title must be 1 to 150 characters." });
  }
  if (!body || body.length > 4000) {
    return response.status(400).json({ error: "Message must be 1 to 4,000 characters." });
  }
  const announcement = await createDepartmentAnnouncement(
    id,
    request.user.id,
    title,
    body,
  );
  return response.status(201).json({ data: announcement });
}

export async function removeDepartmentAnnouncement(request, response) {
  const id = String(request.params.departmentId || "");
  const announcementId = String(request.params.announcementId || "");
  if (!/^\d+$/.test(id) || !/^\d+$/.test(announcementId)) {
    return response.status(400).json({ error: "Choose a valid department announcement." });
  }
  const detail = await getDepartmentDetail(id);
  if (!detail) return response.status(404).json({ error: "Department not found." });
  const announcement = await findDepartmentAnnouncement(id, announcementId);
  if (!announcement) {
    return response.status(404).json({ error: "Department announcement not found." });
  }
  const isMember = detail.members.some(
    (member) => member.id === String(request.user.id),
  );
  const canManage = canManageAnnouncements(
    request.user,
    detail.department,
    detail.leaders,
    isMember,
  );
  if (!canManage && String(announcement.author_id) !== String(request.user.id)) {
    return response.status(403).json({ error: "You cannot delete this announcement." });
  }
  await deleteDepartmentAnnouncement(id, announcementId);
  return response.status(200).json({ data: { deleted: true } });
}

export async function putDepartmentOffice(request, response) {
  if (!departmentAdministrators.has(request.user.role)) {
    return response.status(403).json({
      error: "Church administrator access required.",
    });
  }
  const departmentId = String(request.params.departmentId || "");
  const position = String(request.params.position || "");
  if (!/^\d+$/.test(departmentId)) {
    return response.status(400).json({ error: "Choose a valid department." });
  }
  if (!departmentLeadershipPositions.includes(position)) {
    return response.status(400).json({ error: "Choose a valid department office." });
  }
  const body = request.body ?? {};
  if (!Object.hasOwn(body, "userId")) {
    return response.status(400).json({
      error: "Select a department member or provide null to remove the assignment.",
    });
  }
  const userId =
    body.userId === null || body.userId === "" ? null : String(body.userId);
  if (userId !== null && !/^\d+$/.test(userId)) {
    return response.status(400).json({ error: "Choose a valid department member." });
  }
  const result = await setDepartmentOffice({
    departmentId,
    position,
    userId,
    actorUserId: request.user.id,
    actorName: request.user.fullName,
  });
  if (result.notFound) {
    return response.status(404).json({ error: "Department not found." });
  }
  if (result.selfAssignment) {
    return response.status(400).json({
      error: "You cannot change your own department office.",
    });
  }
  if (result.protectedRole) {
    return response.status(403).json({
      error: "Super administrator accounts cannot be appointed to department offices here.",
    });
  }
  if (result.invalidMember) {
    return response.status(400).json({
      error: "The selected member must be active and belong to this department.",
    });
  }
  if (result.duplicateLeader) {
    return response.status(409).json({
      error: "A member cannot hold more than one office in the same department.",
    });
  }
  return response.status(200).json({
    data: { user: result.user, changed: result.changed },
  });
}
