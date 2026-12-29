import {
  createActivityRegistration,
  deleteActivityRegistration,
  listConvenerActivityRegistrations,
  listMemberActivityRegistrations,
} from "../models/activityRegistrationRepository.js";
import { findActiveUserById } from "../models/userRepository.js";

export async function registerForActivity(request, response) {
  const {
    serviceId,
    activityName,
    memberName,
    convenerId,
    convenerName,
  } = request.body ?? {};
  if (
    !serviceId ||
    typeof activityName !== "string" ||
    !activityName.trim() ||
    activityName.trim().length > 150 ||
    !convenerId ||
    !convenerName
  ) {
    return response.status(400).json({
      error: "Service, activity, and convener details are required.",
    });
  }
  const member = await findActiveUserById(request.user.id);
  if (!member) return response.status(404).json({ error: "Member account not found." });
  const registeringName =
    typeof memberName === "string" && memberName.trim()
      ? memberName.trim()
      : member.fullName;
  if (registeringName.length > 120) {
    return response.status(400).json({ error: "Username must be 120 characters or fewer." });
  }
  await createActivityRegistration({
    serviceId: String(serviceId),
    activityName: activityName.trim(),
    convenerId: String(convenerId),
    convenerName: String(convenerName),
    memberId: String(request.user.id),
    memberName: registeringName,
    memberEmail: member.email,
  });
  return response.status(201).json({ data: { registered: true } });
}

export async function cancelActivityRegistration(request, response) {
  const deleted = await deleteActivityRegistration(
    String(request.params.serviceId),
    String(request.user.id),
  );
  return response.status(200).json({ data: { registered: !deleted } });
}

export async function getActivityRegistrations(request, response) {
  const registrations = await listConvenerActivityRegistrations(String(request.user.id));
  return response.status(200).json({ data: registrations });
}

export async function getMyActivityRegistrations(request, response) {
  const registrations = await listMemberActivityRegistrations(
    String(request.user.id),
    String(request.query.serviceId || ""),
  );
  return response.status(200).json({ data: registrations });
}
