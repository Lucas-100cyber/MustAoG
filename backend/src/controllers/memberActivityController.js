import {
  awardLearningXp,
  getLearningGameStats,
  checkInMemberToService,
  getMemberActivityStats,
  listMemberServiceAttendance,
  recordMemberActivity,
} from "../models/memberActivityRepository.js";

const serviceIdPattern = /^[a-zA-Z0-9_-]{1,64}$/;

export async function getMyActivityStats(request, response) {
  const stats = await getMemberActivityStats(String(request.user.id));
  return response.status(200).json({ data: stats });
}

export async function recordMyActivity(request, response) {
  const stats = await recordMemberActivity(String(request.user.id));
  return response.status(200).json({ data: stats });
}

export async function awardLearningActivity(request, response) {
  const earnedXp =
    typeof request.body?.xp === "number" ? request.body.xp : 0;
  const streak =
    typeof request.body?.streak === "number" ? request.body.streak : 0;
  const game =
    typeof request.body?.game === "string"
      ? request.body.game.trim()
      : "general";
  const stats = await awardLearningXp(
    String(request.user.id),
    earnedXp,
    streak,
    game,
  );
  return response.status(200).json({ data: stats });
}

export async function getLearningActivityStats(request, response) {
  const game =
    typeof request.query.game === "string"
      ? request.query.game.trim()
      : "";
  const stats = await getLearningGameStats(String(request.user.id), game);
  return response.status(200).json({ data: stats });
}

export async function getMyServiceAttendance(request, response) {
  const rawIds = request.query.serviceIds;
  const serviceIds =
    typeof rawIds === "string"
      ? [...new Set(rawIds.split(",").map((id) => id.trim()).filter(Boolean))]
      : [];
  if (
    serviceIds.length > 100 ||
    serviceIds.some((id) => !serviceIdPattern.test(id))
  ) {
    return response.status(400).json({ error: "Valid service IDs are required." });
  }

  const serviceIdList = await listMemberServiceAttendance(
    String(request.user.id),
    serviceIds,
  );
  return response.status(200).json({ data: serviceIdList });
}

export async function checkInToService(request, response) {
  const serviceId = String(request.params.serviceId || "");
  if (!serviceIdPattern.test(serviceId)) {
    return response.status(400).json({ error: "A valid service ID is required." });
  }

  const attendance = await checkInMemberToService(
    String(request.user.id),
    serviceId,
  );
  if (!attendance) {
    return response.status(404).json({ error: "Service not found." });
  }
  if (attendance.closed) {
    return response.status(409).json({
      error: "Check-in opens on the service date and closes after five days.",
    });
  }

  return response.status(attendance.alreadyAttended ? 200 : 201).json({
    data: {
      ...attendance,
      stats: await getMemberActivityStats(String(request.user.id)),
    },
  });
}
