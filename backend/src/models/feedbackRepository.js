import pool from "../db/pool.js";

function mapFeedback(row) {
  return {
    id: String(row.id),
    userId: row.user_id === null ? null : String(row.user_id),
    memberName: row.member_name || null,
    memberEmail: row.member_email || null,
    category: row.category,
    subject: row.subject,
    message: row.message,
    status: row.status,
    adminReply: row.admin_reply || "",
    resolvedBy: row.resolved_by === null ? null : String(row.resolved_by),
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createFeedback({ userId, category, subject, message }) {
  const [result] = await pool.execute(
    `INSERT INTO feedback_reports (user_id, category, subject, message)
     VALUES (?, ?, ?, ?)`,
    [userId, category, subject, message],
  );
  const [rows] = await pool.execute(
    `SELECT f.*, u.full_name AS member_name, u.email AS member_email
     FROM feedback_reports f
     LEFT JOIN users u ON u.id = f.user_id
     WHERE f.id = ? LIMIT 1`,
    [result.insertId],
  );
  return mapFeedback(rows[0]);
}

export async function listMyFeedback(userId) {
  const [rows] = await pool.execute(
    `SELECT f.*, u.full_name AS member_name, u.email AS member_email
     FROM feedback_reports f
     LEFT JOIN users u ON u.id = f.user_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC, f.id DESC
     LIMIT 100`,
    [userId],
  );
  return rows.map(mapFeedback);
}

export async function listAllFeedback() {
  const [rows] = await pool.execute(
    `SELECT f.*, u.full_name AS member_name, u.email AS member_email
     FROM feedback_reports f
     LEFT JOIN users u ON u.id = f.user_id
     ORDER BY FIELD(f.status, 'open', 'in_progress', 'resolved') ASC,
              f.created_at DESC, f.id DESC
     LIMIT 250`,
  );
  return rows.map(mapFeedback);
}

export async function updateFeedback(id, { status, adminReply, resolverId }) {
  const fields = [];
  const values = [];
  if (status !== undefined) {
    fields.push("status = ?");
    values.push(status);
    if (status === "resolved") {
      fields.push("resolved_by = ?", "resolved_at = CURRENT_TIMESTAMP");
      values.push(resolverId);
    } else {
      fields.push("resolved_by = NULL", "resolved_at = NULL");
    }
  }
  if (adminReply !== undefined) {
    fields.push("admin_reply = ?");
    values.push(adminReply || null);
  }
  if (fields.length === 0) return null;
  values.push(id);
  await pool.execute(
    `UPDATE feedback_reports SET ${fields.join(", ")} WHERE id = ?`,
    values,
  );
  const [rows] = await pool.execute(
    `SELECT f.*, u.full_name AS member_name, u.email AS member_email
     FROM feedback_reports f
     LEFT JOIN users u ON u.id = f.user_id
     WHERE f.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapFeedback(rows[0]) : null;
}
