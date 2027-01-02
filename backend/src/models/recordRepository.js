import pool from "../db/pool.js";
import { roles } from "../constants/roles.js";
import { dateKey, getDateParts } from "../services/birthdayDate.js";
import {
  isServiceCheckInOpen,
  shouldArchiveService,
} from "../services/recordLifecycle.js";

function readPayload(payload) {
  return typeof payload === "string" ? JSON.parse(payload) : payload;
}

function serviceLogValues(payload) {
  const semester =
    typeof payload.semester === "string" ? payload.semester.trim() : "";
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  return [
    semester || "Unassigned",
    title || "Untitled service",
    /^\d{4}-\d{2}-\d{2}$/.test(payload.date || "") ? payload.date : null,
    payload.time || null,
    payload.location || payload.venue || null,
  ];
}

async function saveServiceSemesterLog(
  connection,
  serviceId,
  payload,
  status = "upcoming",
  archivedAt = null,
) {
  await connection.execute(
    `INSERT INTO service_semester_logs (
      service_id, semester, title, service_date, service_time, location,
      status, archived_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      semester = VALUES(semester),
      title = VALUES(title),
      service_date = VALUES(service_date),
      service_time = VALUES(service_time),
      location = VALUES(location),
      status = VALUES(status),
      archived_at = VALUES(archived_at)`,
    [serviceId, ...serviceLogValues(payload), status, archivedAt],
  );
}

function mapRecord(row) {
  const payload = readPayload(row.payload);
  return {
    id: String(row.id),
    section: row.section,
    submittedBy: row.created_by_role,
    createdAt: row.created_at,
    ...(row.scope ? { scope: row.scope } : {}),
    ...payload,
    ...(row.section === "services"
      ? { checkInOpen: isServiceCheckInOpen(payload.date) }
      : {}),
  };
}

export async function backfillServiceSemesterLogs() {
  const [activeSemesters] = await pool.execute(
    "SELECT name FROM academic_semesters WHERE is_active = TRUE LIMIT 1",
  );
  const activeSemester = activeSemesters[0]?.name || "Unassigned";
  await pool.execute(
    `UPDATE service_semester_logs
     SET semester = ?
     WHERE semester = 'Unassigned'`,
    [activeSemester],
  );
  await pool.execute(
    `UPDATE service_semester_logs logs
     JOIN live_services live ON live.service_record_id = logs.service_id
     SET logs.semester = COALESCE(live.semester, ?)`,
    [activeSemester],
  );
  return activeSemester;
}

export async function listRecords(section, role, userId = null) {
  const isPublicSection = ["announcements", "birthdays", "services"].includes(
    section,
  );
  let query = `SELECT id, section, created_by_role, payload, created_at, scope
               FROM role_records WHERE section = ?`;
  const values = [section];

  if (section === "services") {
    query += ` AND (
      JSON_UNQUOTE(JSON_EXTRACT(payload, '$.date')) IS NULL
      OR JSON_UNQUOTE(JSON_EXTRACT(payload, '$.date')) >= ?
    )`;
    values.push(dateKey(getDateParts()));
  } else if (section === "announcements") {
    query += " AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)";
  } else if (section === "profile") {
    query += ` AND (
      (scope = 'shared' AND created_by_role = ?)
      OR (scope = 'personal' AND user_id = ?)
    )`;
    values.push(role, userId);
  } else if (!isPublicSection) {
    query += " AND created_by_role = ?";
    values.push(role);
  }

  query += " ORDER BY created_at DESC, id DESC";
  const [rows] = await pool.execute(query, values);
  return rows.map(mapRecord);
}

export async function createRecord(
  section,
  role,
  payload,
  userId = null,
  scope = "shared",
) {
  const resolvedScope =
    section === "profile" && scope === "personal" ? "personal" : "shared";
  const ownerId = resolvedScope === "personal" ? userId : null;
  if (section !== "services") {
    const [result] = await pool.execute(
      `INSERT INTO role_records (section, created_by_role, payload, user_id, scope)
       VALUES (?, ?, ?, ?, ?)`,
      [section, role, JSON.stringify(payload), ownerId, resolvedScope],
    );
    return {
      id: String(result.insertId),
      section,
      submittedBy: role,
      scope: resolvedScope,
      ...payload,
    };
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO role_records (section, created_by_role, payload, user_id, scope)
       VALUES (?, ?, ?, ?, ?)`,
      [section, role, JSON.stringify(payload), ownerId, resolvedScope],
    );
    await saveServiceSemesterLog(connection, result.insertId, payload);
    await connection.commit();
    return {
      id: String(result.insertId),
      section,
      submittedBy: role,
      ...payload,
      checkInOpen: isServiceCheckInOpen(payload.date),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateRecord(section, role, id, payload, userId = null) {
  const canManageAnyCreator =
    ["services", "birthdays"].includes(section) && role !== roles.MEMBER;
  let creatorFilter = canManageAnyCreator ? "" : "AND created_by_role = ?";
  const values = canManageAnyCreator
    ? [JSON.stringify(payload), id, section]
    : [JSON.stringify(payload), id, section, role];
  if (section === "profile") {
    creatorFilter = `AND (
      (scope = 'shared' AND created_by_role = ?)
      OR (scope = 'personal' AND user_id = ?)
    )`;
    values.splice(3, 1, role, userId);
  }

  if (section !== "services") {
    const [result] = await pool.execute(
      `UPDATE role_records
       SET payload = ?, created_at = created_at
       WHERE id = ? AND section = ? ${creatorFilter}`,
      values,
    );
    if (result.affectedRows === 0) return null;
    return {
      id: String(id),
      section,
      submittedBy: role,
      ...payload,
    };
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `UPDATE role_records
       SET payload = ?, created_at = created_at
       WHERE id = ? AND section = ? ${creatorFilter}`,
      values,
    );
    if (result.affectedRows === 0) {
      await connection.rollback();
      return null;
    }
    await saveServiceSemesterLog(connection, id, payload);
    await connection.commit();
    return {
      id: String(id),
      section,
      submittedBy: role,
      ...payload,
      checkInOpen: isServiceCheckInOpen(payload.date),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteRecord(section, role, id, userId = null) {
  const canManageAnyCreator =
    ["services", "birthdays"].includes(section) && role !== roles.MEMBER;
  let creatorFilter = canManageAnyCreator ? "" : "AND created_by_role = ?";
  const values = canManageAnyCreator ? [id, section] : [id, section, role];
  if (section === "profile") {
    creatorFilter = `AND (
      (scope = 'shared' AND created_by_role = ?)
      OR (scope = 'personal' AND user_id = ?)
    )`;
    values.splice(2, 1, role, userId);
  }
  const connection = section === "services" ? await pool.getConnection() : pool;

  try {
    if (section === "services") await connection.beginTransaction();
    const [result] = await connection.execute(
      `DELETE FROM role_records
       WHERE id = ? AND section = ? ${creatorFilter}`,
      values,
    );
    if (result.affectedRows > 0 && section === "services") {
      await connection.execute(
        "UPDATE service_semester_logs SET status = 'removed' WHERE service_id = ?",
        [id],
      );
    }
    if (section === "services") await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    if (section === "services") await connection.rollback();
    throw error;
  } finally {
    if (section === "services") connection.release();
  }
}

async function archiveRecord(section, id, now) {
  const nowSql = toMysqlUtc(now);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT id, created_by_role, payload, created_at
       FROM role_records
       WHERE id = ? AND section = ?
       FOR UPDATE`,
      [id, section],
    );
    if (rows.length === 0) {
      await connection.rollback();
      return false;
    }

    const row = rows[0];
    const payload = readPayload(row.payload);
    const isDue = section === "services"
      ? shouldArchiveService(payload.date, now)
      : new Date(row.created_at).getTime() <= now.getTime() - 24 * 60 * 60 * 1000;
    if (!isDue) {
      await connection.rollback();
      return false;
    }
    const semester = section === "services"
      ? payload.semester?.trim() || "Unassigned"
      : null;
    await connection.execute(
      `INSERT IGNORE INTO record_archive_items (
        section, record_id, created_by_role, payload, record_created_at,
        archived_at, purge_at, semester
      ) VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(?, INTERVAL 1 MONTH), ?)`,
      [
        section,
        row.id,
        row.created_by_role,
        JSON.stringify(payload),
        row.created_at,
        nowSql,
        nowSql,
        semester,
      ],
    );
    if (section === "services") {
      await saveServiceSemesterLog(
        connection,
        row.id,
        payload,
        "archived",
        nowSql,
      );
    }
    await connection.execute("DELETE FROM role_records WHERE id = ?", [row.id]);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function archiveRecordById(section, id, now = new Date()) {
  if (!["announcements", "services"].includes(section)) {
    throw new Error("Only announcements and services can be archived.");
  }
  return archiveRecord(section, id, now);
}

async function purgeArchiveItemById(id, nowSql) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT section, record_id
       FROM record_archive_items
       WHERE id = ? AND purge_at <= ?
       FOR UPDATE`,
      [id, nowSql],
    );
    if (rows.length === 0) {
      await connection.rollback();
      return false;
    }
    const archive = rows[0];
    if (archive.section === "services") {
      await connection.execute(
        "UPDATE service_semester_logs SET status = 'expired' WHERE service_id = ?",
        [archive.record_id],
      );
    }
    await connection.execute("DELETE FROM record_archive_items WHERE id = ?", [id]);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function purgeArchivedRecordById(id, now = new Date()) {
  return purgeArchiveItemById(id, toMysqlUtc(now));
}

function toMysqlUtc(date) {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export async function archiveExpiredRecords(now = new Date()) {
  const today = dateKey(getDateParts(now));
  const nowSql = toMysqlUtc(now);
  const [services] = await pool.execute(
    `SELECT id, payload FROM role_records WHERE section = 'services'`,
  );
  let archivedServices = 0;
  for (const service of services) {
    const payload = readPayload(service.payload);
    if (shouldArchiveService(payload.date, now) && await archiveRecord("services", service.id, now)) {
      archivedServices += 1;
    }
  }

  const [announcements] = await pool.execute(
    `SELECT id FROM role_records
     WHERE section = 'announcements'
       AND created_at <= DATE_SUB(?, INTERVAL 1 DAY)`,
    [nowSql],
  );
  let archivedAnnouncements = 0;
  for (const announcement of announcements) {
    if (await archiveRecord("announcements", announcement.id, now)) {
      archivedAnnouncements += 1;
    }
  }

  const [expiredArchives] = await pool.execute(
    "SELECT id FROM record_archive_items WHERE purge_at <= ?",
    [nowSql],
  );
  let purgedArchives = 0;
  for (const archive of expiredArchives) {
    if (await purgeArchiveItemById(archive.id, nowSql)) purgedArchives += 1;
  }

  return {
    archivedServices,
    archivedAnnouncements,
    purgedArchives,
    today,
  };
}

export async function listArchivedRecords(section, { checkInOnly = false } = {}) {
  const [rows] = await pool.execute(
    `SELECT record_id, section, created_by_role, payload, record_created_at,
            archived_at, purge_at, semester
     FROM record_archive_items FORCE INDEX (idx_record_archive_order)
     WHERE section = ? AND purge_at > UTC_TIMESTAMP()
     ORDER BY archived_at DESC, record_id DESC`,
    [section],
  );
  return rows
    .map((row) => {
      const payload = readPayload(row.payload);
      return {
        id: String(row.record_id),
        section: row.section,
        submittedBy: row.created_by_role,
        createdAt: row.record_created_at,
        archivedAt: row.archived_at,
        purgeAt: row.purge_at,
        semester: row.semester,
        ...payload,
        ...(row.section === "services"
          ? { checkInOpen: isServiceCheckInOpen(payload.date) }
          : {}),
      };
    })
    .filter((record) => !checkInOnly || record.checkInOpen);
}

export async function listServiceSemesterLogs(semester = "") {
  const semesterFilter = semester
    ? "WHERE CAST(logs.semester AS BINARY) = CAST(? AS BINARY)"
    : "";
  const values = semester ? [semester] : [];
  const [rows] = await pool.execute(
    `SELECT logs.service_id, logs.semester, logs.title,
            DATE_FORMAT(logs.service_date, '%Y-%m-%d') AS service_date,
            logs.service_time, logs.location, logs.status, logs.archived_at,
            (SELECT COUNT(*) FROM member_service_attendance AS attendance
             WHERE CAST(attendance.service_id AS UNSIGNED) = logs.service_id)
              AS attendance_count
     FROM service_semester_logs AS logs
     ${semesterFilter}
     ORDER BY logs.semester DESC, logs.service_date DESC, logs.service_id DESC`,
    values,
  );
  return rows.map((row) => ({
    id: String(row.service_id),
    semester: row.semester,
    title: row.title,
    date: row.service_date,
    time: row.service_time,
    location: row.location,
    status: row.status,
    archivedAt: row.archived_at,
    attendanceCount: Number(row.attendance_count),
  }));
}
