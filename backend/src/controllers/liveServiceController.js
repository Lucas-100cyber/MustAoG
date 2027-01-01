import crypto from "node:crypto";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { TrackSource } from "@livekit/protocol";
import { churchLeadershipRoles, roles } from "../constants/roles.js";
import { findActiveUserById } from "../models/userRepository.js";
import {
  addLiveServiceComment,
  createLiveService,
  endLiveService,
  findLiveServiceById,
  listLiveServiceComments,
  listLiveServiceHands,
  listLiveServices,
  openLiveService,
  setLiveServiceHand,
  updateLiveServiceFacilitator,
} from "../models/liveServiceRepository.js";

const creators = new Set([...churchLeadershipRoles, roles.SUPERADMIN]);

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
  return response.status(200).json({
    data: {
      sessions: await listLiveServices(),
      liveKitConfigured: Boolean(liveKitConfiguration()),
    },
  });
}

export async function postLiveService(request, response) {
  if (!creators.has(request.user.role)) {
    return response.status(403).json({
      error: "You do not have permission to create a live service.",
    });
  }
  const title = String(request.body?.title || "").trim();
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
  const roomName = `mustag-service-${crypto.randomUUID()}`;
  const liveService = await createLiveService({
    serviceRecordId,
    roomName,
    title,
    createdBy: request.user.id,
    facilitatorId,
  });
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

export async function openLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (String(liveService.facilitatorId) !== String(request.user.id)) {
    return response.status(403).json({ error: "Only the delegated facilitator can open this live service." });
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
  });
  return response.status(200).json({
    data: await openLiveService(liveService.id),
  });
}

export async function endLiveServiceRoom(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  if (!canManageLiveService(request.user, liveService)) {
    return response.status(403).json({ error: "Live service management access required." });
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
  return response.status(200).json({ data: await endLiveService(liveService.id) });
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
      cameraAllowed: false,
    },
  });
}

export async function getLiveServiceInteraction(request, response) {
  const liveService = await findLiveServiceById(request.params.liveServiceId);
  if (!liveService) return response.status(404).json({ error: "Live service not found." });
  const [comments, hands] = await Promise.all([
    listLiveServiceComments(liveService.id),
    listLiveServiceHands(liveService.id),
  ]);
  return response.status(200).json({ data: { comments, hands } });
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
