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

export async function awardLearningXp(userId, earnedXp, streak, gameKey = "general") {
  const xp = Math.max(0, Math.min(1000, Number(earnedXp) || 0));
  const currentStreak = Math.max(0, Math.min(1000, Number(streak) || 0));
  if (xp === 0) return getMemberActivityStats(userId);
  await pool.execute(
    `INSERT INTO member_learning_stats
       (user_id, xp, streak, best_streak)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       xp = xp + VALUES(xp),
       streak = VALUES(streak),
       best_streak = GREATEST(best_streak, VALUES(best_streak))`,
    [userId, xp, currentStreak, currentStreak],
  );
  await pool.execute(
    `INSERT INTO member_learning_game_stats
       (user_id, game_key, xp, streak, best_streak, plays)
     VALUES (?, ?, ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE
       xp = xp + VALUES(xp),
       streak = VALUES(streak),
       best_streak = GREATEST(best_streak, VALUES(best_streak)),
       plays = plays + 1`,
    [userId, gameKey, xp, currentStreak, currentStreak],
  );
  return getMemberActivityStats(userId);
}

export async function getLearningGameStats(userId, gameKey = "") {
  if (gameKey) {
    const [rows] = await pool.execute(
      `SELECT xp, streak, best_streak, plays
       FROM member_learning_game_stats
       WHERE user_id = ? AND game_key = ?`,
      [userId, gameKey],
    );
    const row = rows[0];
    return {
      xp: Number(row?.xp || 0),
      streak: Number(row?.streak || 0),
      bestStreak: Number(row?.best_streak || 0),
      plays: Number(row?.plays || 0),
    };
  }
  const [rows] = await pool.execute(
    `SELECT game_key, xp, streak, best_streak, plays
     FROM member_learning_game_stats
     WHERE user_id = ?`,
    [userId],
  );
  return Object.fromEntries(
    rows.map((row) => [
      row.game_key,
      {
        xp: Number(row.xp),
        streak: Number(row.streak),
        bestStreak: Number(row.best_streak),
        plays: Number(row.plays),
      },
    ]),
  );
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
  const [learningRows] = await pool.execute(
    `SELECT xp, streak, best_streak
     FROM member_learning_stats
     WHERE user_id = ?`,
    [userId],
  );
  const learningXp = Number(learningRows[0]?.xp || 0);
  const learningStreak = Number(learningRows[0]?.streak || 0);
  const learningBestStreak = Number(learningRows[0]?.best_streak || 0);
  const [gameRows] = await pool.execute(
    `SELECT game_key, xp, streak, best_streak, plays
     FROM member_learning_game_stats
     WHERE user_id = ?`,
    [userId],
  );
  const learningGames = Object.fromEntries(
    gameRows.map((row) => [
      row.game_key,
      {
        xp: Number(row.xp),
        streak: Number(row.streak),
        bestStreak: Number(row.best_streak),
        plays: Number(row.plays),
      },
    ]),
  );
  const gameBestStreak = gameRows.reduce(
    (maximum, row) => Math.max(maximum, Number(row.best_streak)),
    0,
  );
  const learningGameXp = gameRows.reduce(
    (total, row) => total + Number(row.xp),
    0,
  );

  return {
    activeDays: activityDates.length,
    streak,
    totalActiveSeconds: dayRows.reduce(
      (total, row) => total + Number(row.active_seconds),
      0,
    ),
    xp:
      activityDates.length * 10 +
      attendanceCount * 5 +
      actionCount * 2 +
      learningXp,
    attendanceCount,
    learningStreak: gameRows.length > 0 ? gameBestStreak : learningStreak,
    learningBestStreak: gameRows.length > 0 ? gameBestStreak : learningBestStreak,
    learningXp: learningGameXp + learningXp,
    learningGames,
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

export async function checkInMemberToLiveService(userId, serviceId, serviceTitle) {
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
