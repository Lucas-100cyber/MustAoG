import pool from "../db/pool.js";
import { listDepartmentsForUser } from "./userDepartmentRepository.js";

function toGroup(scopeType, scopeValue, name) {
  return {
    id: `${scopeType}:${scopeValue}`,
    scopeType,
    scopeValue,
    name,
  };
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

  const groups = [toGroup("fellowship", "mustag", "MustAG Fellowship")];
  const cellName = String(user.cell_group || "").trim();
  if (cellName) {
    groups.push(toGroup("cell", cellName, `${cellName} Cell`));
  }
  const departments = await listDepartmentsForUser(userId);
  for (const departmentName of departments) {
    groups.push(
      toGroup("department", departmentName, `${departmentName} Department`),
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
         WHERE m.scope_type = ? AND m.scope_value = ? AND m.id > ?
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
           WHERE scope_type = ? AND scope_value = ?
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
