import { findActiveUserById } from "../models/userRepository.js";
import {
  birthdayRecordExists,
  createBirthdayRecordComment,
  getBirthdayRecordEngagementSummaries,
  listBirthdayRecordComments,
  setBirthdayRecordLike,
} from "../models/birthdayRecordEngagementRepository.js";

const recordIdPattern = /^\d{1,20}$/;

function validRecordId(recordId) {
  return typeof recordId === "string" && recordIdPattern.test(recordId);
}

export async function getBirthdayRecordEngagement(request, response) {
  const rawIds = request.query.recordIds;
  const recordIds =
    typeof rawIds === "string"
      ? [...new Set(rawIds.split(",").map((id) => id.trim()).filter(Boolean))]
      : [];
  if (
    recordIds.length === 0 ||
    recordIds.length > 100 ||
    recordIds.some((id) => !validRecordId(id))
  ) {
    return response.status(400).json({ error: "Valid birthday record IDs are required." });
  }
  const summaries = await getBirthdayRecordEngagementSummaries(
    recordIds,
    String(request.user.id),
  );
  return response.status(200).json({ data: summaries });
}

async function ensureBirthdayRecord(recordId, response) {
  if (!validRecordId(recordId)) {
    response.status(400).json({ error: "A valid birthday record ID is required." });
    return false;
  }
  if (!(await birthdayRecordExists(recordId))) {
    response.status(404).json({ error: "Birthday post not found." });
    return false;
  }
  return true;
}

export async function likeBirthdayRecord(request, response) {
  const { recordId } = request.params;
  if (!(await ensureBirthdayRecord(recordId, response))) return;
  const member = await findActiveUserById(String(request.user.id));
  if (!member) return response.status(404).json({ error: "Member account not found." });
  const summary = await setBirthdayRecordLike(
    recordId,
    String(request.user.id),
    true,
  );
  return response.status(200).json({ data: summary });
}

export async function unlikeBirthdayRecord(request, response) {
  const { recordId } = request.params;
  if (!(await ensureBirthdayRecord(recordId, response))) return;
  const member = await findActiveUserById(String(request.user.id));
  if (!member) return response.status(404).json({ error: "Member account not found." });
  const summary = await setBirthdayRecordLike(
    recordId,
    String(request.user.id),
    false,
  );
  return response.status(200).json({ data: summary });
}

export async function getBirthdayRecordComments(request, response) {
  const { recordId } = request.params;
  if (!(await ensureBirthdayRecord(recordId, response))) return;
  const comments = await listBirthdayRecordComments(recordId);
  return response.status(200).json({ data: comments });
}

export async function postBirthdayRecordComment(request, response) {
  const { recordId } = request.params;
  if (!(await ensureBirthdayRecord(recordId, response))) return;
  const body =
    typeof request.body?.body === "string" ? request.body.body.trim() : "";
  if (!body || body.length > 1000) {
    return response.status(400).json({
      error: "Comments must contain between 1 and 1000 characters.",
    });
  }
  const member = await findActiveUserById(String(request.user.id));
  if (!member) return response.status(404).json({ error: "Member account not found." });
  const comment = await createBirthdayRecordComment({
    recordId,
    userId: String(request.user.id),
    memberName: member.fullName,
    body,
  });
  return response.status(201).json({ data: comment });
}
