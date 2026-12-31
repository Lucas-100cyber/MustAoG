import pool from "../db/pool.js";

export const personalKinds = new Set(["notebook", "prayer", "sermon"]);

export async function getPersonalRecord(userId, kind) {
  const [rows] = await pool.execute(
    `SELECT kind, data, updated_at
     FROM member_personal_records
     WHERE user_id = ? AND kind = ?
     LIMIT 1`,
    [userId, kind],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    kind: row.kind,
    data: typeof row.data === "string" ? JSON.parse(row.data) : row.data,
    updatedAt: row.updated_at,
  };
}

export async function savePersonalRecord(userId, kind, data) {
  await pool.execute(
    `INSERT INTO member_personal_records (user_id, kind, data)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP`,
    [userId, kind, JSON.stringify(data)],
  );
  return getPersonalRecord(userId, kind);
}
