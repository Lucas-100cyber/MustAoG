import pool from "../db/pool.js";
import {
  createGameRoom,
  deleteGameRoom,
  findGameCellByName,
  findGameRoom,
  findGameRoomPermissionRow,
  findOpenRoomByInviteCode,
  joinGameRoom,
  listAllGameRooms,
  listGameCells,
  listGameInviteMembers,
  listGameRoomsForUser,
  pickRandomActiveMember,
  setGameRoomScore,
  updateGameRoom,
  userBelongsToRoomCell,
} from "../models/gameRepository.js";
import { roles } from "../constants/roles.js";
import { findActiveUserById } from "../models/userRepository.js";

const roomManagers = new Set([
  roles.CELL_ADMIN,
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
  roles.CELL_DIRECTOR,
]);
const gameTypes = new Set([
  "bible-quiz",
  "rapid-recognition",
  "flashcards",
  "general",
]);
const inviteCodePattern = /^[A-Z0-9]{4,12}$/;

async function directorCellId(userId) {
  const owner = await findActiveUserById(userId);
  const cellName = String(owner?.cellGroup || "").trim();
  if (!cellName) return null;
  const [rows] = await pool.execute(
    "SELECT id FROM cells WHERE name = ? LIMIT 1",
    [cellName],
  );
  return rows[0] ? String(rows[0].id) : null;
}

async function canManageRoom(user, room) {
  if (String(room.created_by) === String(user.id)) return true;
  if (!roomManagers.has(user.role)) return false;
  if (user.role !== roles.CELL_DIRECTOR) return true;
  const cellId = await directorCellId(user.id);
  return Boolean(cellId && room.cell_id && String(room.cell_id) === cellId);
}

export async function getGameRooms(request, response) {
  const rooms = await listGameRoomsForUser(request.user.id);
  return response.status(200).json({ data: rooms });
}

async function createRoomResponse(request, response, forcedScope = null) {
  const name = typeof request.body?.name === "string"
    ? request.body.name.trim().slice(0, 120)
    : "";
  const gameType = typeof request.body?.gameType === "string"
    ? request.body.gameType.trim()
    : "general";
  const rawScope =
    forcedScope || (request.body?.scope === "cell" ? "cell" : "open");
  const cellId = request.body?.cellId ? String(request.body.cellId) : null;
  const opponentId = request.body?.opponentId ? String(request.body.opponentId) : "";
  if (!name) {
    return response.status(400).json({ error: "Room name is required." });
  }
  if (!gameTypes.has(gameType)) {
    return response.status(400).json({ error: "Choose a valid game." });
  }
  if (rawScope === "cell" && !roomManagers.has(request.user.role)) {
    return response.status(403).json({
      error: "Only cell directors and administrators can configure cell rooms.",
    });
  }
  if (rawScope === "cell" && !/^\d+$/.test(cellId || "")) {
    return response.status(400).json({ error: "Choose a valid cell for the room." });
  }
  if (request.user.role === roles.CELL_DIRECTOR && rawScope === "cell") {
    const ownCellId = await directorCellId(request.user.id);
    if (!ownCellId || ownCellId !== cellId) {
      return response.status(403).json({
        error: "Cell directors can only configure rooms for their own cell.",
      });
    }
  }
  if (opponentId) {
    if (!/^\d+$/.test(opponentId) || opponentId === String(request.user.id)) {
      return response.status(400).json({ error: "Choose another active member to invite." });
    }
    const opponent = await findActiveUserById(opponentId);
    if (!opponent) {
      return response.status(404).json({ error: "Invited member not found." });
    }
  }
  const result = await createGameRoom({
    name,
    gameType,
    scope: rawScope,
    cellId: rawScope === "cell" ? cellId : null,
    createdBy: request.user.id,
    opponentId: opponentId || null,
  });
  if (result.inviteCodeError) {
    return response.status(500).json({ error: "Could not create a room invite code." });
  }
  const room = await findGameRoom(result.id);
  return response.status(201).json({ data: room });
}

export async function postGameRoom(request, response) {
  return createRoomResponse(request, response);
}

export async function postAdminGameRoom(request, response) {
  if (!roomManagers.has(request.user.role)) {
    return response.status(403).json({
      error: "Cell director or administrator access required.",
    });
  }
  return createRoomResponse(request, response, "cell");
}

async function canAccessRoom(request, roomId) {
  const room = await findGameRoomPermissionRow(roomId);
  if (!room) return { notFound: true };
  if (room.scope === "cell" && !roomManagers.has(request.user.role)) {
    const belongs = await userBelongsToRoomCell(roomId, request.user.id);
    if (!belongs) return { forbidden: true };
  }
  return { room };
}

export async function joinGameRoomController(request, response) {
  const roomId = String(request.params.roomId || "");
  if (!/^\d+$/.test(roomId)) {
    return response.status(400).json({ error: "Choose a valid room." });
  }
  const access = await canAccessRoom(request, roomId);
  if (access.notFound) return response.status(404).json({ error: "Room not found." });
  if (access.forbidden) {
    return response.status(403).json({ error: "This room is only open to its cell members." });
  }
  const result = await joinGameRoom(roomId, request.user.id);
  if (result.notFound) return response.status(404).json({ error: "Room not found." });
  if (result.closed) return response.status(409).json({ error: "This room is closed." });
  return response.status(200).json({ data: await findGameRoom(roomId) });
}

export async function joinGameRoomByCode(request, response) {
  const inviteCode = String(request.body?.inviteCode || "").trim().toUpperCase();
  if (!inviteCodePattern.test(inviteCode)) {
    return response.status(400).json({ error: "Enter a valid room invite code." });
  }
  const roomId = await findOpenRoomByInviteCode(inviteCode);
  if (!roomId) return response.status(404).json({ error: "No open room uses that code." });
  const access = await canAccessRoom(request, roomId);
  if (access.forbidden) {
    return response.status(403).json({ error: "This room is only open to its cell members." });
  }
  await joinGameRoom(roomId, request.user.id);
  return response.status(200).json({ data: await findGameRoom(roomId) });
}

export async function postGameRoomScore(request, response) {
  const roomId = String(request.params.roomId || "");
  if (!/^\d+$/.test(roomId)) {
    return response.status(400).json({ error: "Choose a valid room." });
  }
  const score = Number(request.body?.score);
  if (!Number.isFinite(score) || score < 0 || score > 1_000_000) {
    return response.status(400).json({ error: "Enter a valid score." });
  }
  const access = await canAccessRoom(request, roomId);
  if (access.notFound) return response.status(404).json({ error: "Room not found." });
  if (access.forbidden) {
    return response.status(403).json({ error: "This room is only open to its cell members." });
  }
  const result = await setGameRoomScore(roomId, request.user.id, Math.round(score));
  if (result.notFound) return response.status(404).json({ error: "Room not found." });
  if (result.closed) return response.status(409).json({ error: "This room is closed." });
  return response.status(200).json({ data: await findGameRoom(roomId) });
}

export async function patchGameRoomController(request, response) {
  const roomId = String(request.params.roomId || "");
  if (!/^\d+$/.test(roomId)) {
    return response.status(400).json({ error: "Choose a valid room." });
  }
  const room = await findGameRoomPermissionRow(roomId);
  if (!room) return response.status(404).json({ error: "Room not found." });
  if (!(await canManageRoom(request.user, room))) {
    return response.status(403).json({ error: "You cannot change this room." });
  }
  const updates = {};
  if (typeof request.body?.name === "string") {
    updates.name = request.body.name.trim().slice(0, 120);
    if (!updates.name) {
      return response.status(400).json({ error: "Room name cannot be empty." });
    }
  }
  if (typeof request.body?.gameType === "string") {
    if (!gameTypes.has(request.body.gameType)) {
      return response.status(400).json({ error: "Choose a valid game." });
    }
    updates.gameType = request.body.gameType;
  }
  if (request.body?.status === "open" || request.body?.status === "closed") {
    updates.status = request.body.status;
  }
  await updateGameRoom(roomId, updates);
  return response.status(200).json({ data: await findGameRoom(roomId) });
}

export async function deleteGameRoomController(request, response) {
  const roomId = String(request.params.roomId || "");
  if (!/^\d+$/.test(roomId)) {
    return response.status(400).json({ error: "Choose a valid room." });
  }
  const room = await findGameRoomPermissionRow(roomId);
  if (!room) return response.status(404).json({ error: "Room not found." });
  if (!(await canManageRoom(request.user, room))) {
    return response.status(403).json({ error: "You cannot remove this room." });
  }
  await deleteGameRoom(roomId);
  return response.status(200).json({ data: { deleted: true } });
}

export async function getAdminGameRooms(request, response) {
  if (!roomManagers.has(request.user.role)) {
    return response.status(403).json({
      error: "Cell director or administrator access required.",
    });
  }
  let cellId =
    typeof request.query.cellId === "string" && /^\d+$/.test(request.query.cellId)
      ? request.query.cellId
      : null;
  if (request.user.role === roles.CELL_DIRECTOR) {
    cellId = await directorCellId(request.user.id);
    if (!cellId) return response.status(200).json({ data: [] });
  }
  return response.status(200).json({ data: await listAllGameRooms(cellId) });
}

export async function getGameMembers(request, response) {
  return response.status(200).json({
    data: await listGameInviteMembers(request.user.id),
  });
}

export async function getGameCells(request, response) {
  if (!roomManagers.has(request.user.role)) {
    return response.status(403).json({
      error: "Cell director or administrator access required.",
    });
  }
  const cells = await listGameCells();
  if (request.user.role !== roles.CELL_DIRECTOR) {
    return response.status(200).json({ data: cells });
  }
  const owner = await findActiveUserById(request.user.id);
  const ownCell = await findGameCellByName(String(owner?.cellGroup || "").trim());
  return response.status(200).json({ data: ownCell ? [ownCell] : [] });
}

export async function getPrayerPartner(request, response) {
  const cellOnly = request.query.cellOnly === "1" || request.query.cellOnly === "true";
  let cellName = "";
  if (cellOnly) {
    const owner = await findActiveUserById(request.user.id);
    cellName = String(owner?.cellGroup || "").trim();
  }
  const partner = await pickRandomActiveMember(request.user.id, cellName);
  if (!partner) {
    return response.status(404).json({
      error: "No other active members are available to pray with right now.",
    });
  }
  return response.status(200).json({ data: partner });
}
