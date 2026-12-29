import { findActiveUserById } from "../models/userRepository.js";
import {
  createServiceComment,
  getServiceEngagementSummaries,
  listServiceComments,
  serviceExists,
  setServiceLike,
} from "../models/serviceEngagementRepository.js";

const serviceIdPattern = /^[a-zA-Z0-9_-]{1,64}$/;

function validServiceId(serviceId) {
  return typeof serviceId === "string" && serviceIdPattern.test(serviceId);
}

export async function getServiceEngagement(request, response) {
  const rawIds = request.query.serviceIds;
  const serviceIds =
    typeof rawIds === "string"
      ? [...new Set(rawIds.split(",").map((id) => id.trim()).filter(Boolean))]
      : [];

  if (
    serviceIds.length === 0 ||
    serviceIds.length > 100 ||
    serviceIds.some((id) => !validServiceId(id))
  ) {
    return response.status(400).json({ error: "Valid service IDs are required." });
  }

  const summaries = await getServiceEngagementSummaries(
    serviceIds,
    String(request.user.id),
  );
  return response.status(200).json({ data: summaries });
}

async function ensureService(serviceId, response) {
  if (!validServiceId(serviceId)) {
    response.status(400).json({ error: "A valid service ID is required." });
    return false;
  }
  if (!(await serviceExists(serviceId))) {
    response.status(404).json({ error: "Service not found." });
    return false;
  }
  return true;
}

export async function likeService(request, response) {
  const serviceId = request.params.serviceId;
  if (!(await ensureService(serviceId, response))) return;

  const member = await findActiveUserById(String(request.user.id));
  if (!member) return response.status(404).json({ error: "Member account not found." });

  const summary = await setServiceLike(serviceId, String(request.user.id), true);
  return response.status(200).json({ data: summary });
}

export async function unlikeService(request, response) {
  const serviceId = request.params.serviceId;
  if (!(await ensureService(serviceId, response))) return;

  const member = await findActiveUserById(String(request.user.id));
  if (!member) return response.status(404).json({ error: "Member account not found." });

  const summary = await setServiceLike(serviceId, String(request.user.id), false);
  return response.status(200).json({ data: summary });
}

export async function getServiceComments(request, response) {
  const serviceId = request.params.serviceId;
  if (!(await ensureService(serviceId, response))) return;

  const comments = await listServiceComments(serviceId);
  return response.status(200).json({ data: comments });
}

export async function postServiceComment(request, response) {
  const serviceId = request.params.serviceId;
  if (!(await ensureService(serviceId, response))) return;

  const body =
    typeof request.body?.body === "string" ? request.body.body.trim() : "";
  if (!body || body.length > 1000) {
    return response.status(400).json({
      error: "Comments must contain between 1 and 1000 characters.",
    });
  }

  const member = await findActiveUserById(String(request.user.id));
  if (!member) return response.status(404).json({ error: "Member account not found." });

  const comment = await createServiceComment({
    serviceId,
    userId: String(request.user.id),
    memberName: member.fullName,
    body,
  });
  return response.status(201).json({ data: comment });
}
