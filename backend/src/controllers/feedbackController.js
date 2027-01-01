import {
  createFeedback,
  listAllFeedback,
  listMyFeedback,
  updateFeedback,
} from "../models/feedbackRepository.js";
import { roles } from "../constants/roles.js";

const categories = new Set(["feedback", "issue", "complaint"]);
const statuses = new Set(["open", "in_progress", "resolved"]);
const managers = new Set([roles.CHURCH_ADMIN, roles.SUPERADMIN, roles.SECRETARY]);

export async function postFeedback(request, response) {
  const category = String(request.body?.category || "feedback");
  const subject = typeof request.body?.subject === "string"
    ? request.body.subject.trim()
    : "";
  const message = typeof request.body?.message === "string"
    ? request.body.message.trim()
    : "";
  if (!categories.has(category)) {
    return response.status(400).json({ error: "Choose a valid feedback type." });
  }
  if (!subject || subject.length > 160) {
    return response.status(400).json({ error: "Subject must be 1 to 160 characters." });
  }
  if (!message || message.length > 4000) {
    return response.status(400).json({ error: "Message must be 1 to 4000 characters." });
  }
  const feedback = await createFeedback({
    userId: request.user.id,
    category,
    subject,
    message,
  });
  return response.status(201).json({ data: feedback });
}

export async function getMyFeedback(request, response) {
  return response.status(200).json({
    data: await listMyFeedback(request.user.id),
  });
}

export async function getFeedbackList(request, response) {
  if (!managers.has(request.user.role)) {
    return response.status(403).json({ error: "Feedback management access required." });
  }
  return response.status(200).json({ data: await listAllFeedback() });
}

export async function patchFeedback(request, response) {
  if (!managers.has(request.user.role)) {
    return response.status(403).json({ error: "Feedback management access required." });
  }
  const id = String(request.params.feedbackId || "");
  if (!/^\d+$/.test(id)) {
    return response.status(400).json({ error: "Choose a valid feedback item." });
  }
  const { status, adminReply } = request.body ?? {};
  if (status !== undefined && !statuses.has(status)) {
    return response.status(400).json({ error: "Choose a valid feedback status." });
  }
  if (
    adminReply !== undefined &&
    (typeof adminReply !== "string" || adminReply.trim().length > 4000)
  ) {
    return response.status(400).json({ error: "Reply must be 4000 characters or fewer." });
  }
  const updated = await updateFeedback(id, {
    status,
    adminReply: typeof adminReply === "string" ? adminReply.trim() : undefined,
    resolverId: request.user.id,
  });
  if (!updated) {
    return response.status(404).json({ error: "Feedback item not found." });
  }
  return response.status(200).json({ data: updated });
}
