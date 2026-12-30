import pool from "../db/pool.js";
import { addDays, dateKey, getDateParts } from "../services/birthdayDate.js";
import { isServiceCheckInOpen } from "../services/recordLifecycle.js";

function previousDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return dateKey(addDays({ year, month, day }, -1));
}

export async function recordMemberActivity(userId) {
  const today = dateKey(getDateParts());
  await pool.execute(
    `INSERT INTO member_activity_days (
      user_id, activity_date, active_seconds, last_active_at
    ) VALUES (?, ?, 0, UTC_TIMESTAMP())
    ON DUPLICATE KEY UPDATE
      active_seconds = active_seconds + CASE
        WHEN TIMESTAMPDIFF(SECOND, last_active_at, UTC_TIMESTAMP()) BETWEEN 1 AND 45
          THEN TIMESTAMPDIFF(SECOND, last_active_at, UTC_TIMESTAMP())
        ELSE 0
      END,
      last_active_at = UTC_TIMESTAMP()`,
    [userId, today],
  );
  return getMemberActivityStats(userId);
}

export async function getMemberActivityStats(userId) {
  const today = dateKey(getDateParts());
  const [dayRows] = await pool.execute(
    `SELECT DATE_FORMAT(activity_date, '%Y-%m-%d') AS activity_date,
            active_seconds
     FROM member_activity_days
     WHERE user_id = ?
     ORDER BY activity_date DESC`,
    [userId],
  );
  const activityDates = dayRows.map((row) => row.activity_date);
  const dateSet = new Set(activityDates);
  let streak = 0;
  let streakDate = dateSet.has(today) ? today : previousDate(today);
  while (dateSet.has(streakDate)) {
    streak += 1;
    streakDate = previousDate(streakDate);
  }

  const [attendanceRows] = await pool.execute(
    "SELECT COUNT(*) AS attendance_count FROM member_service_attendance WHERE user_id = ?",
    [userId],
  );
  const [actionRows] = await pool.execute(
    `SELECT
      (SELECT COUNT(*) FROM cell_posts WHERE author_id = ?) +
      (SELECT COUNT(*) FROM cell_post_comments WHERE author_id = ?) +
      (SELECT COUNT(*) FROM cell_contributions WHERE user_id = ?) +
      (SELECT COUNT(*) FROM service_comments WHERE user_id = ?) AS action_count`,
    [userId, userId, userId, userId],
  );
  const attendanceCount = Number(attendanceRows[0].attendance_count);
  const actionCount = Number(actionRows[0].action_count);

  return {
    activeDays: activityDates.length,
    streak,
    totalActiveSeconds: dayRows.reduce(
      (total, row) => total + Number(row.active_seconds),
      0,
    ),
    xp: activityDates.length * 10 + attendanceCount * 5 + actionCount * 2,
    attendanceCount,
  };
}

export async function checkInMemberToService(userId, serviceId) {
  const [services] = await pool.execute(
    `SELECT payload
     FROM role_records
     WHERE id = ? AND section = 'services'
     LIMIT 1`,
    [serviceId],
  );
  let payload = services[0]?.payload;
  if (!payload) {
    const [archivedServices] = await pool.execute(
      `SELECT payload
       FROM record_archive_items
       WHERE section = 'services' AND record_id = ?
         AND purge_at > UTC_TIMESTAMP()
       LIMIT 1`,
      [serviceId],
    );
    payload = archivedServices[0]?.payload;
  }
  if (!payload) return null;
  if (typeof payload === "string") payload = JSON.parse(payload);
  if (!isServiceCheckInOpen(payload.date)) {
    return { closed: true };
  }

  const serviceTitle = String(payload.title || "Church service").slice(0, 150);
  const [result] = await pool.execute(
    `INSERT IGNORE INTO member_service_attendance (
      user_id, service_id, service_title
    ) VALUES (?, ?, ?)`,
    [userId, serviceId, serviceTitle],
  );
  return {
    serviceId,
    serviceTitle,
    alreadyAttended: result.affectedRows === 0,
  };
}

export async function listMemberServiceAttendance(userId, serviceIds) {
  if (serviceIds.length === 0) return [];
  const placeholders = serviceIds.map(() => "?").join(", ");
  const [rows] = await pool.execute(
    `SELECT service_id
     FROM member_service_attendance
     WHERE user_id = ? AND service_id IN (${placeholders})`,
    [userId, ...serviceIds],
  );
  return rows.map((row) => row.service_id);
}
