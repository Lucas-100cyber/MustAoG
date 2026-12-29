import pool from "../db/pool.js";
import { getBirthdayPostContent } from "../services/birthdayContent.js";

export async function listBirthdaysByMonthDay(month, day) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, birthday_photo, birthday_caption,
            birthday_content_updated_at
     FROM users
     WHERE status = 'active'
       AND date_of_birth IS NOT NULL
       AND MONTH(date_of_birth) = ?
       AND DAY(date_of_birth) = ?
     ORDER BY full_name ASC`,
    [month, day],
  );
  return rows.map((row) => ({
    id: String(row.id),
    fullName: row.full_name,
    birthdayPhoto: row.birthday_photo,
    birthdayCaption: row.birthday_caption,
    birthdayContentUpdatedAt: row.birthday_content_updated_at,
  }));
}

export async function createBirthdayPost(user, birthdayDate) {
  const { photo, caption } = getBirthdayPostContent(user, birthdayDate);
  await pool.execute(
    `INSERT IGNORE INTO birthday_posts
       (user_id, birthday_date, member_name, photo, caption)
     VALUES (?, ?, ?, ?, ?)`,
    [
      user.id,
      birthdayDate,
      user.fullName,
      photo,
      caption,
    ],
  );
  const [rows] = await pool.execute(
    `SELECT id, user_id, birthday_date, member_name, photo, caption, created_at,
            is_hidden
     FROM birthday_posts
     WHERE user_id = ? AND birthday_date = ?
     LIMIT 1`,
    [user.id, birthdayDate],
  );
  if (Number(rows[0]?.is_hidden) === 1) return null;
  return mapBirthdayPost(rows[0]);
}

function mapBirthdayPost(row) {
  return {
    id: String(row.id),
    memberId: String(row.user_id),
    birthdayDate: row.birthday_date,
    memberName: row.member_name,
    photo: row.photo,
    caption: row.caption,
    createdAt: row.created_at,
  };
}

export async function listActiveBirthdayPosts(birthdayDate, viewerId) {
  const [rows] = await pool.execute(
    `SELECT post.id, post.user_id, post.birthday_date, post.member_name,
            post.photo, post.caption, post.created_at,
            (SELECT COUNT(*) FROM birthday_post_likes likes
             WHERE likes.post_id = post.id) AS like_count,
            EXISTS(
              SELECT 1 FROM birthday_post_likes own_like
              WHERE own_like.post_id = post.id AND own_like.user_id = ?
            ) AS liked,
            (SELECT COUNT(*) FROM birthday_post_comments comments
             WHERE comments.post_id = post.id) AS comment_count
     FROM birthday_posts post
     WHERE post.birthday_date = ? AND post.is_hidden = FALSE
     ORDER BY post.created_at DESC, post.id DESC`,
    [viewerId, birthdayDate],
  );
  return rows.map((row) => ({
    ...mapBirthdayPost(row),
    likeCount: Number(row.like_count),
    liked: Number(row.liked) > 0,
    commentCount: Number(row.comment_count),
  }));
}

export async function findBirthdayPost(postId) {
  const [rows] = await pool.execute(
    `SELECT id, user_id, birthday_date, member_name, photo, caption, created_at
     FROM birthday_posts
     WHERE id = ? AND is_hidden = FALSE
     LIMIT 1`,
    [postId],
  );
  return rows[0] ? mapBirthdayPost(rows[0]) : null;
}

export async function updateBirthdayPost(postId, { photo, caption }) {
  await pool.execute(
    `UPDATE birthday_posts
     SET photo = ?, caption = ?
     WHERE id = ? AND is_hidden = FALSE`,
    [photo, caption, postId],
  );
  await pool.execute(
    `UPDATE birthday_push_jobs
     SET body = ?
     WHERE event_key = ? AND status = 'pending'`,
    [caption, `birthday-post:${postId}`],
  );
  return findBirthdayPost(postId);
}

export async function deleteBirthdayPost(postId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      "DELETE FROM birthday_post_comments WHERE post_id = ?",
      [postId],
    );
    await connection.execute(
      "DELETE FROM birthday_post_likes WHERE post_id = ?",
      [postId],
    );
    await connection.execute(
      `DELETE FROM birthday_push_jobs
       WHERE event_key = ? AND status = 'pending'`,
      [`birthday-post:${postId}`],
    );
    const [result] = await connection.execute(
      `UPDATE birthday_posts
       SET is_hidden = TRUE
       WHERE id = ? AND is_hidden = FALSE`,
      [postId],
    );
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function setBirthdayPostLike(postId, userId, liked) {
  if (liked) {
    await pool.execute(
      `INSERT IGNORE INTO birthday_post_likes (post_id, user_id)
       VALUES (?, ?)`,
      [postId, userId],
    );
  } else {
    await pool.execute(
      "DELETE FROM birthday_post_likes WHERE post_id = ? AND user_id = ?",
      [postId, userId],
    );
  }
  const [rows] = await pool.execute(
    "SELECT COUNT(*) AS like_count FROM birthday_post_likes WHERE post_id = ?",
    [postId],
  );
  return {
    postId: String(postId),
    likeCount: Number(rows[0].like_count),
    liked,
  };
}

export async function listBirthdayPostComments(postId) {
  const [rows] = await pool.execute(
    `SELECT id, post_id, user_id, member_name, body, created_at
     FROM birthday_post_comments
     WHERE post_id = ?
     ORDER BY created_at DESC, id DESC`,
    [postId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    postId: String(row.post_id),
    memberId: String(row.user_id),
    memberName: row.member_name,
    body: row.body,
    createdAt: row.created_at,
  }));
}

export async function createBirthdayPostComment(comment) {
  const [result] = await pool.execute(
    `INSERT INTO birthday_post_comments
       (post_id, user_id, member_name, body)
     VALUES (?, ?, ?, ?)`,
    [comment.postId, comment.userId, comment.memberName, comment.body],
  );
  const [rows] = await pool.execute(
    `SELECT id, post_id, user_id, member_name, body, created_at
     FROM birthday_post_comments WHERE id = ?`,
    [result.insertId],
  );
  const row = rows[0];
  return {
    id: String(row.id),
    postId: String(row.post_id),
    memberId: String(row.user_id),
    memberName: row.member_name,
    body: row.body,
    createdAt: row.created_at,
  };
}

export async function enqueueBirthdayPush(job) {
  await pool.execute(
    `INSERT IGNORE INTO birthday_push_jobs
       (event_key, recipient_user_id, title, body, target_url)
     VALUES (?, ?, ?, ?, ?)`,
    [job.eventKey, job.recipientUserId, job.title, job.body, job.targetUrl],
  );
}

export async function listPendingBirthdayPushJobs(limit = 100) {
  const [rows] = await pool.execute(
    `SELECT id, event_key, recipient_user_id, title, body, target_url, attempts
     FROM birthday_push_jobs
     WHERE status = 'pending' AND next_attempt_at <= CURRENT_TIMESTAMP
     ORDER BY id ASC
     LIMIT ?`,
    [limit],
  );
  return rows.map((row) => ({
    id: String(row.id),
    eventKey: row.event_key,
    recipientUserId:
      row.recipient_user_id === null ? null : String(row.recipient_user_id),
    title: row.title,
    body: row.body,
    targetUrl: row.target_url,
    attempts: Number(row.attempts),
  }));
}

export async function markBirthdayPushJobSent(id) {
  await pool.execute(
    `UPDATE birthday_push_jobs
     SET status = 'sent', sent_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'pending'`,
    [id],
  );
}

export async function deferBirthdayPushJob(id, attempts) {
  const delayMinutes = Math.min(60, 2 ** Math.min(attempts, 6));
  await pool.execute(
    `UPDATE birthday_push_jobs
     SET attempts = attempts + 1,
         next_attempt_at = DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? MINUTE)
     WHERE id = ? AND status = 'pending'`,
    [delayMinutes, id],
  );
}
