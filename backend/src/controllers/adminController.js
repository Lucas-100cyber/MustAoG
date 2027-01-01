import bcrypt from "bcryptjs";
import {
  changeUserRole,
  changeUserStatus,
  deleteUserByAdmin,
  listAdminUsers,
  listAuditLogs,
  resetUserPasswordByAdmin,
} from "../models/adminRepository.js";
import { roles } from "../constants/roles.js";

const roleValues = new Set(Object.values(roles));

export async function getAdminUsers(request, response) {
  const users = await listAdminUsers({
    search: typeof request.query.search === "string" ? request.query.search : "",
    role: typeof request.query.role === "string" ? request.query.role : "",
    status: typeof request.query.status === "string" ? request.query.status : "",
  });
  return response.status(200).json({ data: users });
}

export async function patchAdminUserRole(request, response) {
  const { role } = request.body ?? {};
  if (!roleValues.has(role)) {
    return response.status(400).json({ error: "Choose a valid role." });
  }
  const userId = String(request.params.userId || "");
  if (!/^\d+$/.test(userId)) {
    return response.status(400).json({ error: "A valid user ID is required." });
  }
  const result = await changeUserRole(request.user.id, userId, role);
  if (result.forbidden) {
    return response.status(403).json({ error: "Super administrator access required." });
  }
  if (result.selfChange) {
    return response.status(400).json({ error: "You cannot change your own role." });
  }
  if (result.notFound) {
    return response.status(404).json({ error: "User not found." });
  }
  if (result.lastSuperadmin) {
    return response.status(409).json({
      error: "At least one active super administrator account must remain.",
    });
  }
  return response.status(200).json({ data: { changed: result.changed, role } });
}

export async function patchAdminUserStatus(request, response) {
  const { status } = request.body ?? {};
  if (!["active", "disabled"].includes(status)) {
    return response.status(400).json({ error: "Choose an active or disabled status." });
  }
  const userId = String(request.params.userId || "");
  if (!/^\d+$/.test(userId)) {
    return response.status(400).json({ error: "A valid user ID is required." });
  }
  const result = await changeUserStatus(request.user.id, userId, status);
  if (result.forbidden) {
    return response.status(403).json({ error: "Super administrator access required." });
  }
  if (result.selfChange) {
    return response.status(400).json({ error: "You cannot change your own account status." });
  }
  if (result.notFound) {
    return response.status(404).json({ error: "User not found." });
  }
  if (result.lastSuperadmin) {
    return response.status(409).json({
      error: "At least one active super administrator account must remain.",
    });
  }
  return response.status(200).json({ data: { changed: result.changed, status } });
}

export async function postAdminUserPasswordReset(request, response) {
  const { newPassword } = request.body ?? {};
  if (
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return response.status(400).json({
      error: "New password must be at least 8 characters and at most 72 bytes.",
    });
  }
  const userId = String(request.params.userId || "");
  if (!/^\d+$/.test(userId)) {
    return response.status(400).json({ error: "A valid user ID is required." });
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  const result = await resetUserPasswordByAdmin(request.user.id, userId, passwordHash);
  if (result.forbidden) {
    return response.status(403).json({ error: "Super administrator access required." });
  }
  if (result.notFound) {
    return response.status(404).json({ error: "Active user not found." });
  }
  return response.status(200).json({
    data: { changed: true },
    message: "Password reset successfully.",
  });
}

export async function deleteAdminUser(request, response) {
  const userId = String(request.params.userId || "");
  if (!/^\d+$/.test(userId)) {
    return response.status(400).json({ error: "A valid user ID is required." });
  }
  const result = await deleteUserByAdmin(request.user.id, userId);
  if (result.forbidden) {
    return response.status(403).json({ error: "Super administrator access required." });
  }
  if (result.selfChange) {
    return response.status(400).json({ error: "You cannot delete your own account here." });
  }
  if (result.notFound) {
    return response.status(404).json({ error: "Active user not found." });
  }
  if (result.lastSuperadmin) {
    return response.status(409).json({
      error: "At least one active super administrator account must remain.",
    });
  }
  return response.status(200).json({ data: { deleted: true } });
}

export async function getAdminAuditLogs(request, response) {
  const logs = await listAuditLogs(request.query.limit);
  return response.status(200).json({ data: logs });
}
