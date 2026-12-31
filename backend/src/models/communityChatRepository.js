import pool from "../db/pool.js";
import { listDepartmentsForUser } from "./userDepartmentRepository.js";

function toGroup(scopeType, scopeValue, name, unreadCount = 0) {
  return {
    id: `${scopeType}:${scopeValue}`,
    scopeType,
    scopeValue,
    name,
    unreadCount,
  };
}

async function listUnreadCounts(userId) {
  const [rows] = await pool.execute(
    `SELECT m.scope_type, m.scope_value, COUNT(*) AS unread
     FROM community_chat_messages m
     LEFT JOIN community_chat_reads r
       ON r.user_id = ?
      AND r.scope_type = m.scope_type
      AND r.scope_value = m.scope_value
     WHERE m.deleted_at IS NULL
       AND m.author_id <> ?
       AND m.id > COALESCE(r.last_read_id, 0)
     GROUP BY m.scope_type, m.scope_value`,
    [userId, userId],
  );
  return new Map(
    rows.map((row) => [
      `${row.scope_type}:${row.scope_value}`,
      Number(row.unread),
    ]),
  );
}

export async function listCommunityChatGroups(userId) {
  const [users] = await pool.execute(
    `SELECT cell_group
     FROM users
     WHERE id = ? AND status = 'active'
     LIMIT 1`,
    [userId],
  );
  const user = users[0];
  if (!user) return [];

  const unread = await listUnreadCounts(userId);
  const withUnread = (group) =>
    toGroup(
      group.scopeType,
      group.scopeValue,
      group.name,
      unread.get(group.id) || 0,
    );

  const groups = [withUnread(toGroup("fellowship", "mustag", "MustAG Fellowship"))];
  const cellName = String(user.cell_group || "").trim();
  if (cellName) {
    groups.push(withUnread(toGroup("cell", cellName, `${cellName} Cell`)));
  }
  const departments = await listDepartmentsForUser(userId);
  for (const departmentName of departments) {
    groups.push(
      withUnread(
        toGroup("department", departmentName, `${departmentName} Department`),
      ),
    );
  }
  return groups;
}

export async function canAccessCommunityChatGroup(userId, scopeType, scopeValue) {
  if (scopeType === "fellowship" && scopeValue === "mustag") {
    const [users] = await pool.execute(
      "SELECT id FROM users WHERE id = ? AND status = 'active' LIMIT 1",
      [userId],
    );
    return users.length > 0;
  }

  const [users] = await pool.execute(
    `SELECT cell_group
     FROM users
     WHERE id = ? AND status = 'active'
     LIMIT 1`,
    [userId],
  );
  const user = users[0];
  if (!user) return false;

  if (scopeType === "cell") {
    return String(user.cell_group || "").trim() === scopeValue;
  }

  if (scopeType === "department") {
    const departments = await listDepartmentsForUser(userId);
    return departments.includes(scopeValue);
  }

  return false;
}

export async function listCommunityChatMessages(
  scopeType,
  scopeValue,
  afterId = "0",
) {
  const [rows] = afterId !== "0"
    ? await pool.execute(
        `SELECT m.id, m.body, m.created_at, u.id AS author_id,
                u.full_name AS author_name
         FROM community_chat_messages m
         JOIN users u ON u.id = m.author_id
         WHERE m.scope_type = ? AND m.scope_value = ?
           AND m.deleted_at IS NULL
           AND m.id > ?
         ORDER BY m.id ASC
         LIMIT 100`,
        [scopeType, scopeValue, afterId],
      )
    : await pool.execute(
        `SELECT m.id, m.body, m.created_at, u.id AS author_id,
                u.full_name AS author_name
         FROM (
           SELECT id, body, created_at, author_id
           FROM community_chat_messages
           WHERE scope_type = ? AND scope_value = ? AND deleted_at IS NULL
           ORDER BY id DESC
           LIMIT 100
         ) m
         JOIN users u ON u.id = m.author_id
         ORDER BY m.id ASC`,
        [scopeType, scopeValue],
      );

  return rows.map((row) => ({
    id: String(row.id),
    body: row.body,
    createdAt: row.created_at,
    authorId: String(row.author_id),
    authorName: row.author_name,
  }));
}

export async function createCommunityChatMessage(
  scopeType,
  scopeValue,
  authorId,
  body,
) {
  const [result] = await pool.execute(
    `INSERT INTO community_chat_messages
       (scope_type, scope_value, author_id, body)
     VALUES (?, ?, ?, ?)`,
    [scopeType, scopeValue, authorId, body],
  );
  const [rows] = await pool.execute(
    `SELECT m.id, m.body, m.created_at, u.id AS author_id,
            u.full_name AS author_name
     FROM community_chat_messages m
     JOIN users u ON u.id = m.author_id
     WHERE m.id = ? AND m.scope_type = ? AND m.scope_value = ?
     LIMIT 1`,
    [result.insertId, scopeType, scopeValue],
  );
  const row = rows[0];
  return {
    id: String(row.id),
    body: row.body,
    createdAt: row.created_at,
    authorId: String(row.author_id),
    authorName: row.author_name,
  };
}

export async function markCommunityChatRead(userId, scopeType, scopeValue, lastReadId) {
  await pool.execute(
    `INSERT INTO community_chat_reads
       (user_id, scope_type, scope_value, last_read_id)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       last_read_id = GREATEST(last_read_id, VALUES(last_read_id))`,
    [userId, scopeType, scopeValue, lastReadId],
  );
  return { lastReadId: String(lastReadId) };
}

export async function findCommunityChatMessage(messageId) {
  const [rows] = await pool.execute(
    `SELECT id, scope_type, scope_value, author_id, body, created_at
     FROM community_chat_messages
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [messageId],
  );
  const row = rows[0];
  return row
    ? {
        id: String(row.id),
        scopeType: row.scope_type,
        scopeValue: row.scope_value,
        authorId: String(row.author_id),
        body: row.body,
        createdAt: row.created_at,
      }
    : null;
}

export async function softDeleteCommunityChatMessage(messageId, deletedBy) {
  const [result] = await pool.execute(
    `UPDATE community_chat_messages
     SET deleted_at = UTC_TIMESTAMP(), deleted_by = ?
     WHERE id = ? AND deleted_at IS NULL`,
    [deletedBy, messageId],
  );
  return result.affectedRows > 0;
}

export async function reportCommunityChatMessage(messageId, reporterId, reason) {
  await pool.execute(
    `INSERT INTO community_chat_reports (message_id, reporter_id, reason)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE reason = VALUES(reason), status = 'open', resolved_at = NULL`,
    [messageId, reporterId, reason],
  );
  return { reported: true };
}

export async function listCommunityChatReports() {
  const [rows] = await pool.execute(
    `SELECT r.id, r.message_id, r.reason, r.status, r.created_at,
            r.resolved_at, m.scope_type, m.scope_value, m.body,
            m.deleted_at, author.full_name AS author_name,
            reporter.full_name AS reporter_name,
            resolver.full_name AS resolved_by_name
     FROM community_chat_reports r
     JOIN community_chat_messages m ON m.id = r.message_id
     JOIN users author ON author.id = m.author_id
     JOIN users reporter ON reporter.id = r.reporter_id
     LEFT JOIN users resolver ON resolver.id = r.resolved_by
     ORDER BY (r.status = 'open') DESC, r.created_at DESC, r.id DESC
     LIMIT 100`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    messageId: String(row.message_id),
    reason: row.reason,
    status: row.status,
    scopeType: row.scope_type,
    scopeValue: row.scope_value,
    messageBody: row.body,
    messageDeleted: row.deleted_at !== null,
    authorName: row.author_name,
    reporterName: row.reporter_name,
    resolvedByName: row.resolved_by_name,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
  }));
}

export async function resolveCommunityChatReport(reportId, resolverId) {
  const [result] = await pool.execute(
    `UPDATE community_chat_reports
     SET status = 'resolved', resolved_by = ?, resolved_at = UTC_TIMESTAMP()
     WHERE id = ? AND status = 'open'`,
    [resolverId, reportId],
  );
  return result.affectedRows > 0;
}
