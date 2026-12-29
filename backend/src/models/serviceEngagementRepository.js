import pool from "../db/pool.js";

export async function getServiceEngagementSummaries(serviceIds, userId) {
  if (serviceIds.length === 0) return [];

  const placeholders = serviceIds.map(() => "?").join(", ");
  const [likeRows] = await pool.execute(
    `SELECT service_id, COUNT(*) AS like_count,
            SUM(user_id = ?) AS liked_by_user
     FROM service_likes
     WHERE service_id IN (${placeholders})
     GROUP BY service_id`,
    [userId, ...serviceIds],
  );
  const [commentRows] = await pool.execute(
    `SELECT service_id, COUNT(*) AS comment_count
     FROM service_comments
     WHERE service_id IN (${placeholders})
     GROUP BY service_id`,
    serviceIds,
  );

  const likesByService = new Map(
    likeRows.map((row) => [
      row.service_id,
      {
        likeCount: Number(row.like_count),
        liked: Number(row.liked_by_user) > 0,
      },
    ]),
  );
  const commentsByService = new Map(
    commentRows.map((row) => [row.service_id, Number(row.comment_count)]),
  );

  return serviceIds.map((serviceId) => ({
    serviceId,
    likeCount: likesByService.get(serviceId)?.likeCount ?? 0,
    liked: likesByService.get(serviceId)?.liked ?? false,
    commentCount: commentsByService.get(serviceId) ?? 0,
  }));
}

export async function serviceExists(serviceId) {
  const [rows] = await pool.execute(
    "SELECT id FROM role_records WHERE id = ? AND section = 'services' LIMIT 1",
    [serviceId],
  );
  return rows.length > 0;
}

export async function setServiceLike(serviceId, userId, liked) {
  if (liked) {
    await pool.execute(
      "INSERT IGNORE INTO service_likes (service_id, user_id) VALUES (?, ?)",
      [serviceId, userId],
    );
  } else {
    await pool.execute(
      "DELETE FROM service_likes WHERE service_id = ? AND user_id = ?",
      [serviceId, userId],
    );
  }

  const [rows] = await pool.execute(
    "SELECT COUNT(*) AS like_count FROM service_likes WHERE service_id = ?",
    [serviceId],
  );
  return {
    serviceId,
    likeCount: Number(rows[0].like_count),
    liked,
  };
}

export async function listServiceComments(serviceId) {
  const [rows] = await pool.execute(
    `SELECT id, service_id, user_id, member_name, body, created_at
     FROM service_comments
     WHERE service_id = ?
     ORDER BY created_at DESC, id DESC`,
    [serviceId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    serviceId: row.service_id,
    memberId: row.user_id,
    memberName: row.member_name,
    body: row.body,
    createdAt: row.created_at,
  }));
}

export async function createServiceComment(comment) {
  const [result] = await pool.execute(
    `INSERT INTO service_comments (service_id, user_id, member_name, body)
     VALUES (?, ?, ?, ?)`,
    [comment.serviceId, comment.userId, comment.memberName, comment.body],
  );
  const [rows] = await pool.execute(
    `SELECT id, service_id, user_id, member_name, body, created_at
     FROM service_comments
     WHERE id = ?`,
    [result.insertId],
  );
  const row = rows[0];
  return {
    id: String(row.id),
    serviceId: row.service_id,
    memberId: row.user_id,
    memberName: row.member_name,
    body: row.body,
    createdAt: row.created_at,
  };
}
