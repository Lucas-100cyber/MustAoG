import pool from "../db/pool.js";

export async function birthdayRecordExists(recordId) {
  const [rows] = await pool.execute(
    "SELECT id FROM role_records WHERE id = ? AND section = 'birthdays' LIMIT 1",
    [recordId],
  );
  return rows.length > 0;
}

export async function getBirthdayRecordEngagementSummaries(recordIds, userId) {
  if (recordIds.length === 0) return [];
  const placeholders = recordIds.map(() => "?").join(", ");
  const [likeRows] = await pool.execute(
    `SELECT record_id, COUNT(*) AS like_count,
            SUM(user_id = ?) AS liked_by_user
     FROM birthday_record_likes
     WHERE record_id IN (${placeholders})
     GROUP BY record_id`,
    [userId, ...recordIds],
  );
  const [commentRows] = await pool.execute(
    `SELECT record_id, COUNT(*) AS comment_count
     FROM birthday_record_comments
     WHERE record_id IN (${placeholders})
     GROUP BY record_id`,
    recordIds,
  );
  const likesByRecord = new Map(
    likeRows.map((row) => [
      String(row.record_id),
      {
        likeCount: Number(row.like_count),
        liked: Number(row.liked_by_user) > 0,
      },
    ]),
  );
  const commentsByRecord = new Map(
    commentRows.map((row) => [
      String(row.record_id),
      Number(row.comment_count),
    ]),
  );

  return recordIds.map((recordId) => ({
    recordId,
    likeCount: likesByRecord.get(recordId)?.likeCount ?? 0,
    liked: likesByRecord.get(recordId)?.liked ?? false,
    commentCount: commentsByRecord.get(recordId) ?? 0,
  }));
}

export async function setBirthdayRecordLike(recordId, userId, liked) {
  if (liked) {
    await pool.execute(
      `INSERT IGNORE INTO birthday_record_likes (record_id, user_id)
       VALUES (?, ?)`,
      [recordId, userId],
    );
  } else {
    await pool.execute(
      "DELETE FROM birthday_record_likes WHERE record_id = ? AND user_id = ?",
      [recordId, userId],
    );
  }
  const [summary] = await getBirthdayRecordEngagementSummaries(
    [recordId],
    userId,
  );
  return summary;
}

export async function listBirthdayRecordComments(recordId) {
  const [rows] = await pool.execute(
    `SELECT id, record_id, user_id, member_name, body, created_at
     FROM birthday_record_comments
     WHERE record_id = ?
     ORDER BY created_at DESC, id DESC`,
    [recordId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    recordId: String(row.record_id),
    memberId: String(row.user_id),
    memberName: row.member_name,
    body: row.body,
    createdAt: row.created_at,
  }));
}

export async function createBirthdayRecordComment(comment) {
  const [result] = await pool.execute(
    `INSERT INTO birthday_record_comments
       (record_id, user_id, member_name, body)
     VALUES (?, ?, ?, ?)`,
    [comment.recordId, comment.userId, comment.memberName, comment.body],
  );
  const [rows] = await pool.execute(
    `SELECT id, record_id, user_id, member_name, body, created_at
     FROM birthday_record_comments
     WHERE id = ?`,
    [result.insertId],
  );
  const row = rows[0];
  return {
    id: String(row.id),
    recordId: String(row.record_id),
    memberId: String(row.user_id),
    memberName: row.member_name,
    body: row.body,
    createdAt: row.created_at,
  };
}
