import pool from "../db/pool.js";

export async function listRecords(section, role) {
  const isPublicSection = ["announcements", "birthdays", "services"].includes(
    section,
  );
  const [rows] = isPublicSection
    ? await pool.execute(
        `SELECT id, section, created_by_role, payload, created_at
         FROM role_records
         WHERE section = ?
         ORDER BY created_at DESC, id DESC`,
        [section],
      )
    : await pool.execute(
        `SELECT id, section, created_by_role, payload, created_at
         FROM role_records
         WHERE section = ? AND created_by_role = ?
         ORDER BY created_at DESC, id DESC`,
        [section, role],
      );

  return rows.map((row) => ({
    id: String(row.id),
    section: row.section,
    submittedBy: row.created_by_role,
    createdAt: row.created_at,
    ...row.payload,
  }));
}

export async function createRecord(section, role, payload) {
  const [result] = await pool.execute(
    `INSERT INTO role_records (section, created_by_role, payload)
     VALUES (?, ?, ?)`,
    [section, role, JSON.stringify(payload)],
  );

  return {
    id: String(result.insertId),
    section,
    submittedBy: role,
    ...payload,
  };
}

export async function updateRecord(section, role, id, payload) {
  const [result] = await pool.execute(
    `UPDATE role_records
     SET payload = ?, created_at = created_at
     WHERE id = ? AND section = ? AND created_by_role = ?`,
    [JSON.stringify(payload), id, section, role],
  );

  if (result.affectedRows === 0) return null;
  return {
    id: String(id),
    section,
    submittedBy: role,
    ...payload,
  };
}

export async function deleteRecord(section, role, id) {
  const [result] = await pool.execute(
    `DELETE FROM role_records
     WHERE id = ? AND section = ? AND created_by_role = ?`,
    [id, section, role],
  );
  return result.affectedRows > 0;
}
