import crypto from "node:crypto";
import {
  AccessToken,
  ParticipantPermission,
  RoomServiceClient,
} from "livekit-server-sdk";
import { TrackSource } from "@livekit/protocol";
import { roles } from "../constants/roles.js";
import { normalizeLiveServiceDateTime } from "../services/liveServiceTime.js";
import { findActiveUserById } from "../models/userRepository.js";
import {
  addLiveServiceComment,
  createLiveService,
  endLiveService,
  expireOldLiveServices,
  findLiveServiceById,
  listLiveServiceComments,
  listLiveServiceHands,
  listLiveServiceParticipants,
  listLiveServices,
  liveServiceParticipantCanShareScreen,
  markLiveServiceParticipantJoined,
  markLiveServiceParticipantLeft,
  markLiveServiceParticipantScreenShare,
  openLiveService,
  setLiveServiceHand,
  updateLiveServiceFacilitator,
  updateLiveServiceRecord,
  updateLiveServiceSchedule,
  updateLiveServiceSemester,
  setLiveServiceBreak,
  disableLiveService,
  enableLiveService,
  deleteLiveService,
} from "../models/liveServiceRepository.js";
import {
  createRecord,
  updateRecord,
  deleteRecord,
} from "../models/recordRepository.js";
import { checkInMemberToLiveService } from "../models/memberActivityRepository.js";
import { upsertLiveServiceAudit } from "../models/liveServiceAuditRepository.js";
import { listLiveServiceAudits } from "../models/liveServiceAuditRepository.js";
import { getActiveAcademicSemester } from "../models/communityRepository.js";
import { backfillServiceSemesterLogs } from "../models/recordRepository.js";

const creators = new Set([
  roles.SECRETARY,
  roles.VICE_SECRETARY,
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
]);

function liveKitConfiguration() {
  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!url || !apiKey || !apiSecret) return null;
  return { url, apiKey, apiSecret };
}

function canManageLiveService(user, liveService) {
  return (
    creators.has(user.role) ||
    String(liveService.createdBy) === String(user.id) ||
    String(liveService.facilitatorId) === String(user.id)
  );
}

export async function getLiveServices(request, response) {
  await expireOldLiveServices();
  const activeSemester = await getActiveAcademicSemester();
  if (activeSemester) {
    await backfillServiceSemesterLogs();
  }
  return response.status(200).json({
    data: {
      sessions: await listLiveServices(),
      liveKitConfigured: Boolean(liveKitConfiguration()),
    },
  });
}

export async function getLiveServiceAudits(request, response) {
  if (!creators.has(request.user.role)) {
    return response.status(403).json({
      error: "Live service audit access required.",
    });
  }
  return response.status(200).json({
    data: await listLiveServiceAudits(request.query.limit),
  });
}

export async function postLiveService(request, response) {
  if (!creators.has(request.user.role)) {
    return response.status(403).json({
      error: "You do not have permission to create a live service.",
    });
  }
  const title = String(request.body?.title || "").trim();
  const description = String(request.body?.description || "").trim();
  const scheduledFor = String(request.body?.scheduledFor || "").trim();
  const serviceRecordId =
    request.body?.serviceRecordId === undefined ||
    request.body?.serviceRecordId === null ||
    request.body?.serviceRecordId === ""
      ? null
      : String(request.body.serviceRecordId);
  const facilitatorId =
    request.body?.facilitatorId === undefined ||
    request.body?.facilitatorId === null ||
    request.body?.facilitatorId === ""
      ? String(request.user.id)
      : String(request.body.facilitatorId);
  if (!title || title.length > 160) {
    return response.status(400).json({ error: "Enter a live service title." });
  }
  if (!normalizeLiveServiceDateTime(scheduledFor)) {
    return response.status(400).json({ error: "Choose a valid live service date and time." });
  }
  if (description.length > 1000) {
    return response.status(400).json({ error: "Description must be 1000 characters or fewer." });
  }
  if (serviceRecordId && !/^\d+$/.test(serviceRecordId)) {
    return response.status(400).json({ error: "Choose a valid service." });
  }
  if (!/^\d+$/.test(facilitatorId)) {
    return response.status(400).json({ error: "Choose a valid facilitator." });
  }
  const facilitator = await findActiveUserById(facilitatorId);
  if (!facilitator) {
    return response.status(404).json({ error: "Facilitator not found." });
  }
  const activeSemester = await getActiveAcademicSemester();
  if (!activeSemester) {
    return response.status(409).json({
      error: "Set an active semester before creating a live service.",
    });
  }
  const roomName = `mustag-service-${crypto.randomUUID()}`;
  const liveService = await createLiveService({
    serviceRecordId,
    roomName,
    title,
    scheduledFor,
    description,
    createdBy: request.user.id,
    facilitatorId,
  });
  await updateLiveServiceSemester(liveService.id, activeSemester.name);
  const serviceRecord = await createRecord(
    "services",
    request.user.role,
    {
      title,
      description,
      date: scheduledFor.slice(0, 10),
      time: scheduledFor.slice(11, 16),
      convenerId: String(facilitatorId),
      convenerName: facilitator.fullName,
      semester: activeSemester.name,
      liveServiceId: liveService.id,
      isLiveService: true,
      liveStatus: "scheduled",
    },
    request.user.id,
  );
  await updateLiveServiceRecord(liveService.id, serviceRecord.id);
  return response.status(201).json({ data: liveService });
}

export async function patchLiveServiceFacilitator(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (!canManageLiveService(request.user, liveService)) {
    return response.status(403).json({ error: "Live service management access required." });
  }
  const facilitatorId = String(request.body?.facilitatorId || "");
  if (!/^\d+$/.test(facilitatorId)) {
    return response.status(400).json({ error: "Choose a valid facilitator." });
  }
  const facilitator = await findActiveUserById(facilitatorId);
  if (!facilitator) return response.status(404).json({ error: "Facilitator not found." });
  return response.status(200).json({
    data: await updateLiveServiceFacilitator(liveService.id, facilitatorId),
  });
}

export async function patchLiveServiceSchedule(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  const canEdit =
    creators.has(request.user.role) ||
    String(liveService.facilitatorId) === String(request.user.id);
  if (!canEdit) {
    return response.status(403).json({ error: "Live service edit access required." });
  }
  const scheduledFor = String(request.body?.scheduledFor || "").trim();
  const description = String(request.body?.description || "").trim();
  if (!normalizeLiveServiceDateTime(scheduledFor)) {
    return response.status(400).json({ error: "Choose a valid date and time." });
  }
  const updated = await updateLiveServiceSchedule(
    liveService.id,
    scheduledFor,
    description,
  );
  if (liveService.serviceRecordId) {
    const linkedRecordDate = scheduledFor.slice(0, 10);
    const linkedRecordTime = scheduledFor.slice(11, 16);
    const record = await updateRecord(
      "services",
      request.user.role,
      liveService.serviceRecordId,
      {
        title: updated.title,
        description,
        date: linkedRecordDate,
        time: linkedRecordTime,
        convenerId: updated.facilitatorId,
        convenerName: updated.facilitatorName,
        liveServiceId: updated.id,
        isLiveService: true,
        liveStatus: updated.status,
      },
      request.user.id,
    );
    if (!record) return response.status(404).json({ error: "Linked service not found." });
  }
  return response.status(200).json({ data: updated });
}

export async function openLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (String(liveService.facilitatorId) !== String(request.user.id)) {
    return response.status(403).json({ error: "Only the delegated facilitator can open this live service." });
  }
  const scheduledTime = liveService.scheduledFor
    ? new Date(liveService.scheduledFor).getTime()
    : 0;
  const earlyStart = scheduledTime > Date.now();
  const confirmedEarly = request.body?.confirmEarly === true;
  if (earlyStart && !confirmedEarly) {
    return response.status(409).json({
      code: "EARLY_START_CONFIRMATION",
      error: "This service is scheduled for a later time. Open it early?",
      scheduledFor: liveService.scheduledFor,
    });
  }
  if (
    earlyStart &&
    !confirmedEarly
  ) {
    return response.status(409).json({
      error: "The scheduled start time has not arrived yet.",
    });
  }
  const configuration = liveKitConfiguration();
  if (!configuration) {
    return response.status(503).json({
      error: "LiveKit is not configured. Add LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.",
    });
  }
  const roomService = new RoomServiceClient(
    configuration.url,
    configuration.apiKey,
    configuration.apiSecret,
  );
  await roomService.createRoom({
    name: liveService.roomName,
    emptyTimeout: 60 * 60,
    maxParticipants: 500,
  }).catch((createError) => {
    if (
      createError?.code !== "already_exists" &&
      !String(createError?.message || "").toLowerCase().includes("already exists")
    ) {
      throw createError;
    }
  });
  const opened = await openLiveService(liveService.id);
  await upsertLiveServiceAudit(opened);
  return response.status(200).json({ data: opened });
}

export async function endLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (String(liveService.facilitatorId) !== String(request.user.id)) {
    return response.status(403).json({
      error: "Only the delegated facilitator can end this live service.",
    });
  }
  const configuration = liveKitConfiguration();
  if (configuration) {
    const roomService = new RoomServiceClient(
      configuration.url,
      configuration.apiKey,
      configuration.apiSecret,
    );
    await roomService.deleteRoom(liveService.roomName);
  }
  const ended = await endLiveService(liveService.id);
  if (liveService.serviceRecordId) {
    await updateRecord(
      "services",
      request.user.role,
      liveService.serviceRecordId,
      {
        title: ended.title,
        description: ended.description,
        date: ended.scheduledFor?.slice(0, 10),
        time: ended.scheduledFor?.slice(11, 16),
        convenerId: ended.facilitatorId,
        convenerName: ended.facilitatorName,
        liveServiceId: ended.id,
        isLiveService: true,
        liveStatus: "ended",
      },
      request.user.id,
    );
  }
  await upsertLiveServiceAudit(ended);
  return response.status(200).json({ data: ended });
}

export async function getLiveServiceAccess(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (liveService.status !== "live") {
    return response.status(409).json({ error: "This live service is not open yet." });
  }
  const configuration = liveKitConfiguration();
  if (!configuration) {
    return response.status(503).json({ error: "LiveKit is not configured." });
  }
  const facilitator = String(liveService.facilitatorId) === String(request.user.id);
  await markLiveServiceParticipantJoined(liveService.id, request.user.id);
  await upsertLiveServiceAudit(
    await findLiveServiceById(liveService.id),
  );
  if (liveService.serviceRecordId) {
    await checkInMemberToLiveService(
      String(request.user.id),
      liveService.serviceRecordId,
      liveService.title,
    ).catch(() => {});
  }
  const canShareScreen =
    facilitator ||
    (await liveServiceParticipantCanShareScreen(
      liveService.id,
      request.user.id,
    ));
  const token = new AccessToken(
    configuration.apiKey,
    configuration.apiSecret,
    {
      identity: String(request.user.id),
      name: request.user.fullName,
    },
  );
  token.addGrant({
    room: liveService.roomName,
    roomJoin: true,
    canSubscribe: true,
    canPublishData: true,
    canPublish: true,
    canPublishSources: facilitator
      ? [TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE]
      : [TrackSource.MICROPHONE],
  });
  return response.status(200).json({
    data: {
      url: configuration.url,
      token: await token.toJwt(),
      roomName: liveService.roomName,
      facilitator,
      canShareScreen,
      cameraAllowed: false,
    },
  });
}

export async function getLiveServiceInteraction(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  const [comments, hands, participants] = await Promise.all([
    listLiveServiceComments(liveService.id),
    listLiveServiceHands(liveService.id),
    listLiveServiceParticipants(liveService.id),
  ]);
  return response.status(200).json({ data: { comments, hands, participants } });
}

export async function postLiveServiceComment(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  const message = String(request.body?.message || "").trim();
  if (!message || message.length > 1000) {
    return response.status(400).json({ error: "Enter a message of 1 to 1000 characters." });
  }
  return response.status(201).json({
    data: await addLiveServiceComment(liveService.id, request.user.id, message),
  });
}

export async function putLiveServiceHand(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  await setLiveServiceHand(liveService.id, request.user.id, Boolean(request.body?.raised));
  return response.status(200).json({
    data: await listLiveServiceHands(liveService.id),
  });
}

export async function postLiveServiceLeave(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  await markLiveServiceParticipantLeft(liveService.id, request.user.id);
  await upsertLiveServiceAudit(await findLiveServiceById(liveService.id));
  return response.status(200).json({ data: { left: true } });
}

export async function postLiveServiceScreenShare(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (String(liveService.facilitatorId) !== String(request.user.id)) {
    return response.status(403).json({
      error: "Only the facilitator can delegate material sharing.",
    });
  }
  const participantIdentity = String(request.body?.participantId || "");
  if (!/^\d+$/.test(participantIdentity)) {
    return response.status(400).json({ error: "Choose a joined participant." });
  }
  const participant = await findActiveUserById(participantIdentity);
  if (!participant) return response.status(404).json({ error: "Participant not found." });
  const configuration = liveKitConfiguration();
  if (!configuration) return response.status(503).json({ error: "LiveKit is not configured." });
  const roomService = new RoomServiceClient(
    configuration.url,
    configuration.apiKey,
    configuration.apiSecret,
  );
  await roomService.updateParticipant(
    liveService.roomName,
    participantIdentity,
    {
      permission: new ParticipantPermission({
        canSubscribe: true,
        canPublish: true,
        canPublishData: true,
        canPublishSources: [TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE],
      }),
    },
  );
  await markLiveServiceParticipantScreenShare(liveService.id, participantIdentity);
  return response.status(200).json({
    data: {
      participantId: participantIdentity,
      canShareScreen: true,
    },
  });
}

export async function postLiveServiceBreak(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (String(liveService.facilitatorId) !== String(request.user.id)) {
    return response.status(403).json({ error: "Only the facilitator can manage breaks." });
  }
  const onBreak = Boolean(request.body?.onBreak);
  const breakEndsAt = onBreak
    ? String(request.body?.breakEndsAt || "").trim()
    : null;
  if (onBreak && (!breakEndsAt || Number.isNaN(new Date(breakEndsAt).getTime()))) {
    return response.status(400).json({ error: "Choose a valid break end time." });
  }
  return response.status(200).json({
    data: await setLiveServiceBreak(liveService.id, onBreak, breakEndsAt),
  });
}

export async function deleteLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (!creators.has(request.user.role)) {
    return response.status(403).json({ error: "Only an administrator or secretary can delete a live service." });
  }
  const configuration = liveKitConfiguration();
  if (configuration) {
    const roomService = new RoomServiceClient(
      configuration.url,
      configuration.apiKey,
      configuration.apiSecret,
    );
    await roomService.deleteRoom(liveService.roomName).catch(() => {});
  }
  if (liveService.serviceRecordId) {
    await deleteRecord("services", request.user.role, liveService.serviceRecordId);
  }
  await deleteLiveService(liveService.id);
  return response.status(200).json({ data: { deleted: true } });
}

export async function disableLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (!creators.has(request.user.role)) {
    return response.status(403).json({ error: "Only an administrator or secretary can disable a live service." });
  }
  await disableLiveService(liveService.id);
  return response.status(200).json({ data: await findLiveServiceById(liveService.id) });
}

export async function enableLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (!creators.has(request.user.role)) {
    return response.status(403).json({ error: "Only an administrator or secretary can enable a live service." });
  }
  return response.status(200).json({
    data: await enableLiveService(liveService.id),
  });
}
