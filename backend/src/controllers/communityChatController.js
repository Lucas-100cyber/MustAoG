import { roles } from "../constants/roles.js";
import {
  canAccessCommunityChatGroup,
  createCommunityChatMessage,
  findCommunityChatMessage,
  listCommunityChatGroups,
  listCommunityChatMessages,
  listCommunityChatReports,
  markCommunityChatRead,
  reportCommunityChatMessage,
  resolveCommunityChatReport,
  softDeleteCommunityChatMessage,
} from "../models/communityChatRepository.js";

const allowedScopes = new Set(["fellowship", "cell", "department"]);
const reportManagers = new Set([
  roles.SECRETARY,
  roles.VICE_SECRETARY,
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
  roles.CELL_ADMIN,
]);

function getScope(request) {
  const scopeType = request.params.scopeType;
  const scopeValue = request.params.scopeValue?.trim();
  if (
    !allowedScopes.has(scopeType) ||
    !scopeValue ||
    scopeValue.length > 150 ||
    (scopeType === "fellowship" && scopeValue !== "mustag")
  ) {
    return null;
  }
  return { scopeType, scopeValue };
}

export async function getCommunityChatGroups(request, response) {
  return response.status(200).json({
    data: await listCommunityChatGroups(request.user.id),
  });
}

export async function getCommunityChatMessages(request, response) {
  const scope = getScope(request);
  if (!scope) {
    return response.status(400).json({ error: "Choose a valid chat group." });
  }
  if (
    request.query.after !== undefined &&
    !/^\d+$/.test(String(request.query.after))
  ) {
    return response.status(400).json({ error: "Invalid message cursor." });
  }
  const allowed = await canAccessCommunityChatGroup(
    request.user.id,
    scope.scopeType,
    scope.scopeValue,
  );
  if (!allowed) {
    return response.status(403).json({ error: "You are not a member of this chat group." });
  }
  const afterId = String(request.query.after || "0");
  const messages = await listCommunityChatMessages(
    scope.scopeType,
    scope.scopeValue,
    afterId,
  );
  return response.status(200).json({ data: messages });
}

export async function postCommunityChatMessage(request, response) {
  const scope = getScope(request);
  if (!scope) {
    return response.status(400).json({ error: "Choose a valid chat group." });
  }
  const body =
    typeof request.body?.body === "string" ? request.body.body.trim() : "";
  if (!body || body.length > 2000) {
    return response.status(400).json({
      error: "Messages must contain 1 to 2,000 characters.",
    });
  }
  const allowed = await canAccessCommunityChatGroup(
    request.user.id,
    scope.scopeType,
    scope.scopeValue,
  );
  if (!allowed) {
    return response.status(403).json({ error: "You are not a member of this chat group." });
  }
  const message = await createCommunityChatMessage(
    scope.scopeType,
    scope.scopeValue,
    request.user.id,
    body,
  );
  await markCommunityChatRead(
    request.user.id,
    scope.scopeType,
    scope.scopeValue,
    message.id,
  );
  return response.status(201).json({ data: message });
}

export async function markCommunityChatReadController(request, response) {
  const scope = getScope(request);
  if (!scope) {
    return response.status(400).json({ error: "Choose a valid chat group." });
  }
  const lastReadId = String(request.body?.lastReadId ?? "");
  if (!/^\d+$/.test(lastReadId)) {
    return response.status(400).json({ error: "A valid message ID is required." });
  }
  const allowed = await canAccessCommunityChatGroup(
    request.user.id,
    scope.scopeType,
    scope.scopeValue,
  );
  if (!allowed) {
    return response.status(403).json({ error: "You are not a member of this chat group." });
  }
  return response.status(200).json({
    data: await markCommunityChatRead(
      request.user.id,
      scope.scopeType,
      scope.scopeValue,
      lastReadId,
    ),
  });
}

export async function deleteCommunityChatMessageController(request, response) {
  const scope = getScope(request);
  if (!scope) {
    return response.status(400).json({ error: "Choose a valid chat group." });
  }
  const messageId = String(request.params.messageId || "");
  if (!/^\d+$/.test(messageId)) {
    return response.status(400).json({ error: "A valid message ID is required." });
  }
  const message = await findCommunityChatMessage(messageId);
  if (
    !message ||
    message.scopeType !== scope.scopeType ||
    message.scopeValue !== scope.scopeValue
  ) {
    return response.status(404).json({ error: "Message not found." });
  }
  const isAuthor = message.authorId === String(request.user.id);
  const isModerator =
    [roles.SECRETARY, roles.VICE_SECRETARY, roles.CHURCH_ADMIN, roles.SUPERADMIN].includes(
      request.user.role,
    ) ||
    (request.user.role === roles.CELL_ADMIN && scope.scopeType === "cell");
  if (!isAuthor && !isModerator) {
    return response.status(403).json({ error: "You cannot delete this message." });
  }
  await softDeleteCommunityChatMessage(messageId, request.user.id);
  return response.status(200).json({ data: { deleted: true } });
}

export async function reportCommunityChatMessageController(request, response) {
  const messageId = String(request.params.messageId || "");
  if (!/^\d+$/.test(messageId)) {
    return response.status(400).json({ error: "A valid message ID is required." });
  }
  const reason =
    typeof request.body?.reason === "string" ? request.body.reason.trim() : "";
  if (!reason || reason.length > 300) {
    return response.status(400).json({
      error: "Describe the problem in 1 to 300 characters.",
    });
  }
  const message = await findCommunityChatMessage(messageId);
  if (!message) {
    return response.status(404).json({ error: "Message not found." });
  }
  const allowed = await canAccessCommunityChatGroup(
    request.user.id,
    message.scopeType,
    message.scopeValue,
  );
  if (!allowed) {
    return response.status(403).json({ error: "You are not a member of this chat group." });
  }
  return response.status(201).json({
    data: await reportCommunityChatMessage(
      messageId,
      request.user.id,
      reason,
    ),
  });
}

export async function getCommunityChatReportsController(request, response) {
  if (!reportManagers.has(request.user.role)) {
    return response.status(403).json({ error: "Moderator access required." });
  }
  return response.status(200).json({
    data: await listCommunityChatReports(),
  });
}

export async function resolveCommunityChatReportController(request, response) {
  if (!reportManagers.has(request.user.role)) {
    return response.status(403).json({ error: "Moderator access required." });
  }
  const reportId = String(request.params.reportId || "");
  if (!/^\d+$/.test(reportId)) {
    return response.status(400).json({ error: "A valid report ID is required." });
  }
  const resolved = await resolveCommunityChatReport(reportId, request.user.id);
  if (!resolved) {
    return response.status(404).json({ error: "Open report not found." });
  }
  return response.status(200).json({ data: { resolved: true } });
}
