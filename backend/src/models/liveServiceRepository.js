import pool from "../db/pool.js";

export async function createLiveService({
  serviceRecordId,
  roomName,
  title,
  createdBy,
  facilitatorId,
}) {
  const [result] = await pool.execute(
    `INSERT INTO live_services
       (service_record_id, room_name, title, created_by, facilitator_id)
     VALUES (?, ?, ?, ?, ?)`,
    [serviceRecordId, roomName, title, createdBy, facilitatorId],
  );
  return findLiveServiceById(result.insertId);
}

export async function findLiveServiceById(id) {
  const [rows] = await pool.execute(
    `SELECT ls.*, creator.full_name AS created_by_name,
            facilitator.full_name AS facilitator_name
     FROM live_services ls
     JOIN users creator ON creator.id = ls.created_by
     JOIN users facilitator ON facilitator.id = ls.facilitator_id
     WHERE ls.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapLiveService(rows[0]) : null;
}

export async function listLiveServices() {
  const [rows] = await pool.execute(
    `SELECT ls.*, creator.full_name AS created_by_name,
            facilitator.full_name AS facilitator_name
     FROM live_services ls
     JOIN users creator ON creator.id = ls.created_by
     JOIN users facilitator ON facilitator.id = ls.facilitator_id
     WHERE ls.status <> 'ended'
     ORDER BY FIELD(ls.status, 'live', 'scheduled'), ls.created_at DESC
     LIMIT 100`,
  );
  return rows.map(mapLiveService);
}

export async function updateLiveServiceFacilitator(id, facilitatorId) {
  await pool.execute(
    "UPDATE live_services SET facilitator_id = ? WHERE id = ?",
    [facilitatorId, id],
  );
  return findLiveServiceById(id);
}

export async function openLiveService(id) {
  await pool.execute(
    `UPDATE live_services
     SET status = 'live', started_at = COALESCE(started_at, CURRENT_TIMESTAMP)
     WHERE id = ? AND status <> 'ended'`,
    [id],
  );
  return findLiveServiceById(id);
}

export async function endLiveService(id) {
  await pool.execute(
    `UPDATE live_services
     SET status = 'ended', ended_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [id],
  );
  return findLiveServiceById(id);
}

export async function addLiveServiceComment(liveServiceId, userId, message) {
  const [result] = await pool.execute(
    `INSERT INTO live_service_comments (live_service_id, user_id, message)
     VALUES (?, ?, ?)`,
    [liveServiceId, userId, message],
  );
  const [rows] = await pool.execute(
    `SELECT c.id, c.message, c.created_at, u.id AS user_id, u.full_name
     FROM live_service_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.id = ? LIMIT 1`,
    [result.insertId],
  );
  return mapComment(rows[0]);
}

export async function listLiveServiceComments(liveServiceId) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.message, c.created_at, u.id AS user_id, u.full_name
     FROM live_service_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.live_service_id = ?
     ORDER BY c.created_at DESC
     LIMIT 200`,
    [liveServiceId],
  );
  return rows.map(mapComment);
}

export async function setLiveServiceHand(liveServiceId, userId, raised) {
  if (raised) {
    await pool.execute(
      `INSERT INTO live_service_hands (live_service_id, user_id)
       VALUES (?, ?) ON DUPLICATE KEY UPDATE raised_at = CURRENT_TIMESTAMP`,
      [liveServiceId, userId],
    );
  } else {
    await pool.execute(
      "DELETE FROM live_service_hands WHERE live_service_id = ? AND user_id = ?",
      [liveServiceId, userId],
    );
  }
}

export async function listLiveServiceHands(liveServiceId) {
  const [rows] = await pool.execute(
    `SELECT h.user_id, h.raised_at, u.full_name
     FROM live_service_hands h
     JOIN users u ON u.id = h.user_id
     WHERE h.live_service_id = ?
     ORDER BY h.raised_at ASC`,
    [liveServiceId],
  );
  return rows.map((row) => ({
    userId: String(row.user_id),
    fullName: row.full_name,
    raisedAt: row.raised_at,
  }));
}

function mapLiveService(row) {
  return {
    id: String(row.id),
    serviceRecordId: row.service_record_id ? String(row.service_record_id) : null,
    roomName: row.room_name,
    title: row.title,
    createdBy: String(row.created_by),
    createdByName: row.created_by_name,
    facilitatorId: String(row.facilitator_id),
    facilitatorName: row.facilitator_name,
    status: row.status,
    startedAt: row.started_at,
    endedAt: row.ended_at,
  };
}

function mapComment(row) {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    fullName: row.full_name,
    message: row.message,
    createdAt: row.created_at,
  };
}
