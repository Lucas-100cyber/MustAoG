import pool from "../db/pool.js";
import { normalizeLiveServiceDateTime } from "../services/liveServiceTime.js";

export async function createLiveService({
  serviceRecordId,
  roomName,
  title,
  scheduledFor,
  description,
  createdBy,
  facilitatorId,
}) {
  const normalizedScheduledFor = normalizeLiveServiceDateTime(scheduledFor);
  if (!normalizedScheduledFor) throw new Error("Invalid live service start time.");
  const [result] = await pool.execute(
    `INSERT INTO live_services
       (service_record_id, room_name, title, scheduled_for, description, created_by, facilitator_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      serviceRecordId,
      roomName,
      title,
      normalizedScheduledFor,
      description,
      createdBy,
      facilitatorId,
    ],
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
     WHERE ls.status NOT IN ('ended', 'disabled')
       AND (
         ls.status <> 'scheduled'
         OR ls.scheduled_for >= UTC_TIMESTAMP() - INTERVAL 5 DAY
       )
     ORDER BY FIELD(ls.status, 'live', 'scheduled'), ls.created_at DESC
     LIMIT 100`,
  );
  return rows.map(mapLiveService);
}

export async function listLiveServiceParticipants(liveServiceId) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name
     FROM users u
     JOIN live_service_participants p ON p.user_id = u.id
     WHERE p.live_service_id = ? AND p.left_at IS NULL
     ORDER BY u.full_name ASC`,
    [liveServiceId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    fullName: row.full_name,
  }));
}

export async function markLiveServiceParticipantJoined(liveServiceId, userId) {
  await pool.execute(
    `INSERT INTO live_service_participants (live_service_id, user_id)
     VALUES (?, ?) ON DUPLICATE KEY UPDATE
       joined_at = CURRENT_TIMESTAMP, left_at = NULL`,
    [liveServiceId, userId],
  );
}

export async function markLiveServiceParticipantLeft(liveServiceId, userId) {
  await pool.execute(
    `UPDATE live_service_participants
     SET left_at = CURRENT_TIMESTAMP
     WHERE live_service_id = ? AND user_id = ?`,
    [liveServiceId, userId],
  );
}

export async function markLiveServiceParticipantScreenShare(liveServiceId, userId) {
  await pool.execute(
    `UPDATE live_service_participants
     SET can_share_screen = 1
     WHERE live_service_id = ? AND user_id = ?`,
    [liveServiceId, userId],
  );
}

export async function liveServiceParticipantCanShareScreen(liveServiceId, userId) {
  const [rows] = await pool.execute(
    `SELECT can_share_screen
     FROM live_service_participants
     WHERE live_service_id = ? AND user_id = ? LIMIT 1`,
    [liveServiceId, userId],
  );
  return Boolean(rows[0]?.can_share_screen);
}

export async function updateLiveServiceFacilitator(id, facilitatorId) {
  await pool.execute(
    "UPDATE live_services SET facilitator_id = ? WHERE id = ?",
    [facilitatorId, id],
  );
  return findLiveServiceById(id);
}

export async function updateLiveServiceRecord(id, serviceRecordId) {
  await pool.execute(
    "UPDATE live_services SET service_record_id = ? WHERE id = ?",
    [serviceRecordId, id],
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

export async function updateLiveServiceSchedule(id, scheduledFor, description) {
  const normalizedScheduledFor = normalizeLiveServiceDateTime(scheduledFor);
  if (!normalizedScheduledFor) throw new Error("Invalid live service start time.");
  await pool.execute(
    `UPDATE live_services
     SET scheduled_for = ?, description = ?
     WHERE id = ?`,
    [normalizedScheduledFor, description, id],
  );
  return findLiveServiceById(id);
}

export async function updateLiveServiceSemester(id, semester) {
  await pool.execute(
    "UPDATE live_services SET semester = ? WHERE id = ?",
    [semester, id],
  );
  return findLiveServiceById(id);
}

export async function setLiveServiceBreak(id, onBreak, breakEndsAt = null) {
  await pool.execute(
    `UPDATE live_services
     SET status = ?,
         break_started_at = ?,
         break_ends_at = ?
     WHERE id = ?`,
    [
      onBreak ? "break" : "live",
      onBreak ? new Date() : null,
      onBreak ? breakEndsAt : null,
      id,
    ],
  );
  return findLiveServiceById(id);
}

export async function disableLiveService(id) {
  await pool.execute(
    "UPDATE live_services SET status = 'disabled', ended_at = CURRENT_TIMESTAMP WHERE id = ?",
    [id],
  );
  return findLiveServiceById(id);
}

export async function enableLiveService(id) {
  await pool.execute(
    `UPDATE live_services
     SET status = 'scheduled', ended_at = NULL
     WHERE id = ?`,
    [id],
  );
  return findLiveServiceById(id);
}

export async function deleteLiveService(id) {
  await pool.execute("DELETE FROM live_services WHERE id = ?", [id]);
}

export async function expireOldLiveServices() {
  const [result] = await pool.execute(
    `UPDATE live_services
     SET status = 'ended', ended_at = COALESCE(ended_at, UTC_TIMESTAMP())
     WHERE status IN ('scheduled', 'live', 'break')
       AND scheduled_for < UTC_TIMESTAMP() - INTERVAL 5 DAY`,
  );
  const [expiredAudits] = await pool.execute(
    `SELECT live_service_id
     FROM live_service_audit
     WHERE scheduled_for < UTC_TIMESTAMP() - INTERVAL 5 DAY`,
  );
  if (expiredAudits.length > 0) {
    await pool.execute(
      `UPDATE live_service_audit
       SET status = 'ended'
       WHERE live_service_id IN (${expiredAudits.map(() => "?").join(",")})`,
      expiredAudits.map((row) => row.live_service_id),
    );
  }
  const [liveIds] = await pool.execute(
    `SELECT id FROM live_services
     WHERE status = 'ended'
       AND ended_at <= UTC_TIMESTAMP() - INTERVAL 5 DAY`,
  );
  if (liveIds.length > 0) {
    await pool.execute(
      `DELETE FROM live_services
       WHERE id IN (${liveIds.map(() => "?").join(",")})
         AND status = 'ended'`,
      liveIds.map((row) => row.id),
    );
  }
  if (result.affectedRows > 0) {
    return liveIds.map((row) => String(row.id));
  }
  return [];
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
    scheduledFor: row.scheduled_for,
    description: row.description,
    createdBy: String(row.created_by),
    createdByName: row.created_by_name,
    facilitatorId: String(row.facilitator_id),
    facilitatorName: row.facilitator_name,
    semester: row.semester,
    status: row.status,
    breakEndsAt: row.break_ends_at,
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
