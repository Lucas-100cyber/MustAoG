import crypto from "node:crypto";
import pool from "../db/pool.js";

function makeInviteCode() {
  return crypto.randomBytes(5).toString("hex").toUpperCase().slice(0, 8);
}

function mapRoom(row, participants = []) {
  return {
    id: String(row.id),
    name: row.name,
    gameType: row.game_type,
    scope: row.scope,
    cellId: row.cell_id === null ? null : String(row.cell_id),
    cellName: row.cell_name || null,
    createdBy: row.created_by === null ? null : String(row.created_by),
    createdByName: row.created_by_name || null,
    inviteCode: row.invite_code,
    status: row.status,
    createdAt: row.created_at,
    closedAt: row.closed_at,
    participants,
  };
}

async function attachParticipants(rooms) {
  if (rooms.length === 0) return rooms;
  const ids = rooms.map((room) => room.id);
  const placeholders = ids.map(() => "?").join(", ");
  const [rows] = await pool.execute(
    `SELECT m.room_id, m.score, u.id, u.full_name
     FROM game_room_members m
     JOIN users u ON u.id = m.user_id
     WHERE m.room_id IN (${placeholders}) AND u.status = 'active'
     ORDER BY m.score DESC, u.full_name ASC`,
    ids,
  );
  const byRoom = new Map();
  for (const row of rows) {
    const key = String(row.room_id);
    if (!byRoom.has(key)) byRoom.set(key, []);
    byRoom.get(key).push({
      id: String(row.id),
      fullName: row.full_name,
      score: Number(row.score),
    });
  }
  return rooms.map((room) => ({
    ...room,
    participants: byRoom.get(room.id) || [],
  }));
}

async function selectRooms(whereSql, values) {
  const [rows] = await pool.execute(
    `SELECT r.id, r.name, r.game_type, r.scope, r.cell_id, r.created_by,
            r.invite_code, r.status, r.created_at, r.closed_at,
            c.name AS cell_name, u.full_name AS created_by_name
     FROM game_rooms r
     LEFT JOIN cells c ON c.id = r.cell_id
     LEFT JOIN users u ON u.id = r.created_by
     WHERE ${whereSql}
     ORDER BY FIELD(r.status, 'open', 'closed') ASC, r.created_at DESC, r.id DESC
     LIMIT 100`,
    values,
  );
  return attachParticipants(rows.map((row) => mapRoom(row)));
}

export async function listGameRoomsForUser(userId) {
  return selectRooms(
    `(
       r.scope = 'open'
       OR r.created_by = ?
       OR r.cell_id = (
         SELECT c.id FROM cells c JOIN users u ON TRIM(u.cell_group) = c.name
         WHERE u.id = ? LIMIT 1
       )
       OR EXISTS (
         SELECT 1 FROM game_room_members m
         WHERE m.room_id = r.id AND m.user_id = ?
       )
     )`,
    [userId, userId, userId],
  );
}

export async function listAllGameRooms(cellId = null) {
  if (cellId) {
    return selectRooms("r.cell_id = ?", [cellId]);
  }
  return selectRooms("1 = 1", []);
}

export async function findGameRoom(roomId) {
  const rooms = await selectRooms("r.id = ?", [roomId]);
  return rooms[0] || null;
}

export async function findGameRoomPermissionRow(roomId) {
  const [rows] = await pool.execute(
    `SELECT id, name, game_type, scope, cell_id, created_by, invite_code,
            status, created_at, closed_at
     FROM game_rooms WHERE id = ? LIMIT 1`,
    [roomId],
  );
  return rows[0] || null;
}

export async function createGameRoom({
  name,
  gameType,
  scope,
  cellId,
  createdBy,
  opponentId,
}) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    let inviteCode = makeInviteCode();
    let insertedId = null;
    for (let attempt = 0; attempt < 5 && !insertedId; attempt += 1) {
      try {
        const [result] = await connection.execute(
          `INSERT INTO game_rooms
             (name, game_type, scope, cell_id, created_by, invite_code)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [name, gameType, scope, cellId || null, createdBy, inviteCode],
        );
        insertedId = result.insertId;
      } catch (error) {
        if (error.code !== "ER_DUP_ENTRY") throw error;
        inviteCode = makeInviteCode();
      }
    }
    if (!insertedId) {
      await connection.rollback();
      return { inviteCodeError: true };
    }
    await connection.execute(
      "INSERT IGNORE INTO game_room_members (room_id, user_id) VALUES (?, ?)",
      [insertedId, createdBy],
    );
    if (opponentId && String(opponentId) !== String(createdBy)) {
      await connection.execute(
        "INSERT IGNORE INTO game_room_members (room_id, user_id) VALUES (?, ?)",
        [insertedId, opponentId],
      );
    }
    await connection.commit();
    return { id: String(insertedId), inviteCode };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function userBelongsToRoomCell(roomId, userId) {
  const [rows] = await pool.execute(
    `SELECT 1
     FROM game_rooms r
     JOIN users u ON u.id = ? AND u.status = 'active'
     JOIN cells c ON c.id = r.cell_id
     WHERE r.id = ? AND TRIM(COALESCE(u.cell_group, '')) = c.name
     LIMIT 1`,
    [userId, roomId],
  );
  return rows.length > 0;
}

export async function joinGameRoom(roomId, userId) {
  const room = await findGameRoomPermissionRow(roomId);
  if (!room) return { notFound: true };
  if (room.status !== "open") return { closed: true };
  await pool.execute(
    "INSERT IGNORE INTO game_room_members (room_id, user_id) VALUES (?, ?)",
    [roomId, userId],
  );
  return { joined: true };
}

export async function findOpenRoomByInviteCode(inviteCode) {
  const [rows] = await pool.execute(
    `SELECT id FROM game_rooms
     WHERE invite_code = ? AND status = 'open' LIMIT 1`,
    [inviteCode],
  );
  return rows[0] ? String(rows[0].id) : null;
}

export async function setGameRoomScore(roomId, userId, score) {
  const room = await findGameRoomPermissionRow(roomId);
  if (!room) return { notFound: true };
  if (room.status !== "open") return { closed: true };
  await pool.execute(
    `INSERT INTO game_room_members (room_id, user_id, score)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE score = GREATEST(score, VALUES(score))`,
    [roomId, userId, score],
  );
  return { updated: true };
}

export async function updateGameRoom(roomId, { name, gameType, status }) {
  const fields = [];
  const values = [];
  if (typeof name === "string") {
    fields.push("name = ?");
    values.push(name);
  }
  if (typeof gameType === "string") {
    fields.push("game_type = ?");
    values.push(gameType);
  }
  if (typeof status === "string") {
    fields.push("status = ?", "closed_at = ?");
    values.push(status, status === "closed" ? new Date() : null);
  }
  if (fields.length === 0) return { unchanged: true };
  values.push(roomId);
  await pool.execute(
    `UPDATE game_rooms SET ${fields.join(", ")} WHERE id = ?`,
    values,
  );
  return { updated: true };
}

export async function deleteGameRoom(roomId) {
  const [result] = await pool.execute("DELETE FROM game_rooms WHERE id = ?", [
    roomId,
  ]);
  return result.affectedRows > 0;
}

export async function listGameInviteMembers(excludeUserId) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, cell_group
     FROM users
     WHERE status = 'active' AND id <> ?
     ORDER BY full_name ASC
     LIMIT 500`,
    [excludeUserId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    fullName: row.full_name,
    cellGroup: row.cell_group || "",
  }));
}

export async function listGameCells() {
  const [rows] = await pool.execute(
    "SELECT id, name FROM cells ORDER BY name ASC",
  );
  return rows.map((row) => ({ id: String(row.id), name: row.name }));
}

export async function findGameCellByName(name) {
  const [rows] = await pool.execute(
    "SELECT id, name FROM cells WHERE name = ? LIMIT 1",
    [name],
  );
  return rows[0] ? { id: String(rows[0].id), name: rows[0].name } : null;
}

export async function pickRandomActiveMember(excludeUserId, cellName = "") {
  let rows = [];
  if (cellName) {
    [rows] = await pool.execute(
      `SELECT id, full_name, cell_group, role
       FROM users
       WHERE status = 'active' AND id <> ?
         AND TRIM(COALESCE(cell_group, '')) = ?
       ORDER BY RAND() LIMIT 1`,
      [excludeUserId, cellName],
    );
  }
  if (rows.length === 0) {
    [rows] = await pool.execute(
      `SELECT id, full_name, cell_group, role
       FROM users
       WHERE status = 'active' AND id <> ?
       ORDER BY RAND() LIMIT 1`,
      [excludeUserId],
    );
  }
  const row = rows[0];
  return row
    ? {
        id: String(row.id),
        fullName: row.full_name,
        cellGroup: row.cell_group,
        role: row.role,
      }
    : null;
}
