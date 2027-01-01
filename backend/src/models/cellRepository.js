import pool from "../db/pool.js";
import { cellLeadershipPositions } from "../constants/roles.js";
import { listDepartmentsByUserIds } from "./userDepartmentRepository.js";

const cellPositions = cellLeadershipPositions;

function toCellPost(row) {
  return {
    id: String(row.id),
    type: row.post_type,
    title: row.title,
    body: row.body,
    authorId: String(row.author_id),
    authorName: row.author_name,
    commentCount: Number(row.comment_count),
    createdAt: row.created_at,
  };
}

export async function ensureCellForUser(userId) {
  await pool.execute(
    `INSERT IGNORE INTO cells (name)
     SELECT TRIM(cell_group)
     FROM users
     WHERE id = ? AND cell_group IS NOT NULL AND TRIM(cell_group) <> ''`,
    [userId],
  );
  const [rows] = await pool.execute(
    `SELECT c.id, c.name
     FROM cells c
     JOIN users u ON TRIM(u.cell_group) = c.name
     WHERE u.id = ? AND u.status = 'active'
     LIMIT 1`,
    [userId],
  );
  return rows[0]
    ? { id: String(rows[0].id), name: rows[0].name }
    : null;
}

export async function listCellMembers(cellId) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name, u.phone, l.position
     FROM users u
     LEFT JOIN cell_leaders l ON l.user_id = u.id AND l.cell_id = ?
     JOIN cells c ON c.id = ?
     WHERE u.status = 'active' AND TRIM(u.cell_group) = c.name
     ORDER BY u.full_name ASC`,
    [cellId, cellId],
  );
  const departmentsByUser = await listDepartmentsByUserIds(
    rows.map((row) => row.id),
  );
  return rows.map((row) => {
    const departments = departmentsByUser.get(String(row.id)) || [];
    return {
      id: String(row.id),
      fullName: row.full_name,
      phone: row.phone || null,
      department: departments.join(", ") || null,
      departments,
      position: row.position || null,
    };
  });
}

export async function getCellPosition(cellId, userId) {
  const [rows] = await pool.execute(
    `SELECT position FROM cell_leaders WHERE cell_id = ? AND user_id = ? LIMIT 1`,
    [cellId, userId],
  );
  return rows[0]?.position || null;
}

export async function listCellPosts(cellId) {
  const [rows] = await pool.execute(
    `SELECT p.id, p.post_type, p.title, p.body, p.author_id,
            u.full_name AS author_name, p.created_at,
            COUNT(c.id) AS comment_count
     FROM cell_posts p
     JOIN users u ON u.id = p.author_id
     LEFT JOIN cell_post_comments c ON c.post_id = p.id
     WHERE p.cell_id = ?
     GROUP BY p.id, p.post_type, p.title, p.body, p.author_id,
              u.full_name, p.created_at
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT 100`,
    [cellId],
  );
  return rows.map(toCellPost);
}

export async function createCellPost({ cellId, authorId, type, title, body }) {
  const [result] = await pool.execute(
    `INSERT INTO cell_posts (cell_id, author_id, post_type, title, body)
     VALUES (?, ?, ?, ?, ?)`,
    [cellId, authorId, type, title, body],
  );
  const [rows] = await pool.execute(
    `SELECT p.id, p.post_type, p.title, p.body, p.author_id,
            u.full_name AS author_name, p.created_at, 0 AS comment_count
     FROM cell_posts p JOIN users u ON u.id = p.author_id
     WHERE p.id = ? LIMIT 1`,
    [result.insertId],
  );
  return toCellPost(rows[0]);
}

export async function findCellPost(cellId, postId) {
  const [rows] = await pool.execute(
    "SELECT id FROM cell_posts WHERE cell_id = ? AND id = ? LIMIT 1",
    [cellId, postId],
  );
  return rows.length > 0;
}

export async function listCellPostComments(postId) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.body, c.created_at, u.id AS author_id, u.full_name AS author_name
     FROM cell_post_comments c
     JOIN users u ON u.id = c.author_id
     WHERE c.post_id = ?
     ORDER BY c.created_at ASC, c.id ASC`,
    [postId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    body: row.body,
    createdAt: row.created_at,
    authorId: String(row.author_id),
    authorName: row.author_name,
  }));
}

export async function createCellPostComment(postId, authorId, body) {
  const [result] = await pool.execute(
    `INSERT INTO cell_post_comments (post_id, author_id, body)
     VALUES (?, ?, ?)`,
    [postId, authorId, body],
  );
  const [rows] = await pool.execute(
    `SELECT c.id, c.body, c.created_at, u.id AS author_id, u.full_name AS author_name
     FROM cell_post_comments c JOIN users u ON u.id = c.author_id
     WHERE c.id = ? LIMIT 1`,
    [result.insertId],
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

export async function listCellEvents(cellId) {
  const [rows] = await pool.execute(
    `SELECT e.id, e.title, e.details, e.location, e.semester, e.starts_at,
            e.created_by, u.full_name AS author_name
     FROM cell_events e JOIN users u ON u.id = e.created_by
     WHERE e.cell_id = ?
     ORDER BY e.starts_at ASC, e.id ASC`,
    [cellId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    title: row.title,
    details: row.details,
    location: row.location,
    semester: row.semester,
    startsAt: row.starts_at,
    createdBy: String(row.created_by),
    authorName: row.author_name,
  }));
}

export async function createCellEvent(event) {
  const [result] = await pool.execute(
    `INSERT INTO cell_events
       (cell_id, created_by, title, details, location, semester, starts_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      event.cellId,
      event.createdBy,
      event.title,
      event.details || null,
      event.location || null,
      event.semester,
      event.startsAt,
    ],
  );
  return { id: String(result.insertId), ...event };
}

export async function createCellContribution(contribution) {
  const [result] = await pool.execute(
    `INSERT INTO cell_contributions (cell_id, user_id, amount, note)
     VALUES (?, ?, ?, ?)`,
    [
      contribution.cellId,
      contribution.userId,
      contribution.amount,
      contribution.note || null,
    ],
  );
  return { id: String(result.insertId), ...contribution };
}

export async function listCellContributions(cellId, userId, includeCell = false) {
  const userFilter = includeCell ? "" : "AND c.user_id = ?";
  const values = includeCell ? [cellId] : [cellId, userId];
  const [rows] = await pool.execute(
    `SELECT c.id, c.amount, c.note, c.created_at, c.user_id, u.full_name
     FROM cell_contributions c JOIN users u ON u.id = c.user_id
     WHERE c.cell_id = ? ${userFilter}
     ORDER BY c.created_at DESC, c.id DESC
     LIMIT 100`,
    values,
  );
  return rows.map((row) => ({
    id: String(row.id),
    amount: Number(row.amount),
    note: row.note,
    createdAt: row.created_at,
    userId: String(row.user_id),
    memberName: row.full_name,
  }));
}

export async function listCellBroadcasts(cellId) {
  const [rows] = await pool.execute(
    `SELECT id, title, body, created_at
     FROM cell_broadcasts
     WHERE cell_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT 20`,
    [cellId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    title: row.title,
    body: row.body,
    createdAt: row.created_at,
  }));
}

export async function createCellBroadcast(cellId, sentBy, title, body) {
  const [result] = await pool.execute(
    `INSERT INTO cell_broadcasts (cell_id, sent_by, title, body)
     VALUES (?, ?, ?, ?)`,
    [cellId, sentBy, title, body],
  );
  return { id: String(result.insertId), cellId: String(cellId), title, body };
}

export async function listCellMemberIds(cellId) {
  const [rows] = await pool.execute(
    `SELECT u.id
     FROM users u JOIN cells c ON TRIM(u.cell_group) = c.name
     WHERE c.id = ? AND u.status = 'active'`,
    [cellId],
  );
  return rows.map((row) => String(row.id));
}

export async function listCellsForAdmin() {
  const [rows] = await pool.execute(
    `SELECT c.id, c.name, COUNT(DISTINCT u.id) AS member_count
     FROM cells c
     LEFT JOIN users u ON TRIM(u.cell_group) = c.name AND u.status = 'active'
     GROUP BY c.id, c.name
     ORDER BY c.name ASC`,
  );
  const cells = [];
  for (const row of rows) {
    const members = await listCellMembers(row.id);
    cells.push({
      id: String(row.id),
      name: row.name,
      memberCount: Number(row.member_count),
      members,
      leaders: Object.fromEntries(cellPositions.map((position) => [
        position,
        members.find((member) => member.position === position)?.id || "",
      ])),
    });
  }
  return cells;
}

export async function createCell(name) {
  try {
    const [result] = await pool.execute(
      "INSERT INTO cells (name) VALUES (?)",
      [name],
    );
    return { id: String(result.insertId), name };
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return { duplicate: true };
    throw error;
  }
}

export async function renameCell(cellId, name) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT id, name FROM cells WHERE id = ? LIMIT 1 FOR UPDATE",
      [cellId],
    );
    const cell = rows[0];
    if (!cell) {
      await connection.rollback();
      return { notFound: true };
    }
    if (cell.name !== name) {
      await connection.execute("UPDATE cells SET name = ? WHERE id = ?", [
        name,
        cellId,
      ]);
      await connection.execute(
        "UPDATE users SET cell_group = ? WHERE TRIM(cell_group) = ?",
        [name, cell.name],
      );
      await connection.execute(
        `UPDATE community_chat_messages SET scope_value = ?
         WHERE scope_type = 'cell' AND scope_value = ?`,
        [name, cell.name],
      );
      await connection.execute(
        `UPDATE community_chat_reads SET scope_value = ?
         WHERE scope_type = 'cell' AND scope_value = ?`,
        [name, cell.name],
      );
    }
    await connection.commit();
    return { id: String(cellId), name };
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return { duplicate: true };
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteCell(cellId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT id, name FROM cells WHERE id = ? LIMIT 1 FOR UPDATE",
      [cellId],
    );
    const cell = rows[0];
    if (!cell) {
      await connection.rollback();
      return { notFound: true };
    }
    const [memberRows] = await connection.execute(
      "SELECT COUNT(*) AS total FROM users WHERE status = 'active' AND TRIM(cell_group) = ?",
      [cell.name],
    );
    if (Number(memberRows[0]?.total || 0) > 0) {
      await connection.rollback();
      return { membersExist: true };
    }
    await connection.execute("DELETE FROM cells WHERE id = ?", [cellId]);
    await connection.commit();
    return { deleted: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function addCellMember(cellId, userId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [cells] = await connection.execute(
      "SELECT id, name FROM cells WHERE id = ? LIMIT 1 FOR UPDATE",
      [cellId],
    );
    const cell = cells[0];
    if (!cell) {
      await connection.rollback();
      return { notFound: true };
    }
    const [users] = await connection.execute(
      `SELECT id, role, cell_group FROM users
       WHERE id = ? AND status = 'active' LIMIT 1 FOR UPDATE`,
      [userId],
    );
    const user = users[0];
    if (!user) {
      await connection.rollback();
      return { userNotFound: true };
    }
    if (user.role === "cell-admin") {
      await connection.rollback();
      return { invalidRole: true };
    }
    if (String(user.cell_group || "").trim() !== cell.name) {
      await connection.execute("DELETE FROM cell_leaders WHERE user_id = ?", [
        userId,
      ]);
    }
    await connection.execute("UPDATE users SET cell_group = ? WHERE id = ?", [
      cell.name,
      userId,
    ]);
    await connection.commit();
    return { added: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function removeCellMember(cellId, userId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [cells] = await connection.execute(
      "SELECT id, name FROM cells WHERE id = ? LIMIT 1 FOR UPDATE",
      [cellId],
    );
    const cell = cells[0];
    if (!cell) {
      await connection.rollback();
      return { notFound: true };
    }
    const [users] = await connection.execute(
      `SELECT id FROM users
       WHERE id = ? AND status = 'active' AND TRIM(cell_group) = ?
       LIMIT 1 FOR UPDATE`,
      [userId, cell.name],
    );
    if (users.length === 0) {
      await connection.rollback();
      return { memberNotFound: true };
    }
    await connection.execute(
      "DELETE FROM cell_leaders WHERE cell_id = ? AND user_id = ?",
      [cellId, userId],
    );
    await connection.execute(
      "UPDATE users SET cell_group = NULL WHERE id = ?",
      [userId],
    );
    await connection.commit();
    return { removed: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listCellAssignmentCandidates() {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, cell_group, role
     FROM users
     WHERE status = 'active' AND role <> 'cell-admin'
     ORDER BY full_name ASC`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    cellGroup: row.cell_group,
    role: row.role,
  }));
}

export async function getCellContributionSummary(cellId) {
  const [rows] = await pool.execute(
    `SELECT c.user_id, u.full_name, COUNT(*) AS entries,
            COALESCE(SUM(c.amount), 0) AS total
     FROM cell_contributions c
     JOIN users u ON u.id = c.user_id
     WHERE c.cell_id = ?
     GROUP BY c.user_id, u.full_name
     ORDER BY total DESC, u.full_name ASC`,
    [cellId],
  );
  const byMember = rows.map((row) => ({
    userId: String(row.user_id),
    memberName: row.full_name,
    entries: Number(row.entries),
    total: Number(row.total),
  }));
  return {
    total: byMember.reduce((sum, item) => sum + item.total, 0),
    entries: byMember.reduce((sum, item) => sum + item.entries, 0),
    byMember,
  };
}

export async function updateCellPost(cellId, postId, authorId, updates) {
  const fields = [];
  const values = [];
  if (typeof updates.title === "string") {
    fields.push("title = ?");
    values.push(updates.title);
  }
  if (typeof updates.body === "string") {
    fields.push("body = ?");
    values.push(updates.body);
  }
  if (fields.length === 0) return { unchanged: true };
  values.push(postId, cellId, authorId);
  const [result] = await pool.execute(
    `UPDATE cell_posts SET ${fields.join(", ")}
     WHERE id = ? AND cell_id = ? AND author_id = ?`,
    values,
  );
  if (result.affectedRows === 0) return { notFound: true };
  return { updated: true };
}

export async function deleteCellPost(cellId, postId, options = {}) {
  const conditions = ["id = ?", "cell_id = ?"];
  const values = [postId, cellId];
  if (!options.moderator) {
    conditions.push("author_id = ?");
    values.push(options.authorId);
  }
  const [result] = await pool.execute(
    `DELETE FROM cell_posts WHERE ${conditions.join(" AND ")}`,
    values,
  );
  return result.affectedRows > 0;
}

export async function deleteCellPostComment(cellId, postId, commentId, options = {}) {
  const conditions = ["c.id = ?", "c.post_id = ?", "p.cell_id = ?"];
  const values = [commentId, postId, cellId];
  if (!options.moderator) {
    conditions.push("(c.author_id = ? OR p.author_id = ?)");
    values.push(options.userId, options.userId);
  }
  const [result] = await pool.execute(
    `DELETE c FROM cell_post_comments c
     JOIN cell_posts p ON p.id = c.post_id
     WHERE ${conditions.join(" AND ")}`,
    values,
  );
  return result.affectedRows > 0;
}

export async function updateCellEvent(cellId, eventId, updates) {
  const fields = [];
  const values = [];
  const allowed = {
    title: 150,
    details: 2000,
    location: 200,
    semester: 80,
    startsAt: 32,
  };
  for (const [key, maxLength] of Object.entries(allowed)) {
    if (typeof updates[key] === "string") {
      const trimmed = updates[key].trim().slice(0, maxLength);
      if (key === "startsAt") {
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return { invalidDate: true };
        fields.push("starts_at = ?");
        values.push(`${trimmed.replace("T", " ")}:00`);
      } else {
        fields.push(`${key === "startsAt" ? "starts_at" : key} = ?`);
        values.push(trimmed || null);
      }
    }
  }
  if (fields.length === 0) return { unchanged: true };
  values.push(eventId, cellId);
  const [result] = await pool.execute(
    `UPDATE cell_events SET ${fields.join(", ")}
     WHERE id = ? AND cell_id = ?`,
    values,
  );
  if (result.affectedRows === 0) return { notFound: true };
  return { updated: true };
}

export async function deleteCellEvent(cellId, eventId) {
  const [result] = await pool.execute(
    "DELETE FROM cell_events WHERE id = ? AND cell_id = ?",
    [eventId, cellId],
  );
  return result.affectedRows > 0;
}

export async function replaceCellLeaders(cellId, leaderIds) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [cellRows] = await connection.execute(
      "SELECT id FROM cells WHERE id = ? LIMIT 1",
      [cellId],
    );
    if (cellRows.length === 0) {
      await connection.rollback();
      return { found: false };
    }

    const selectedIds = cellPositions
      .map((position) => leaderIds[position])
      .filter(Boolean);
    if (new Set(selectedIds).size !== selectedIds.length) {
      await connection.rollback();
      return { duplicateLeader: true };
    }

    for (const userId of selectedIds) {
      const [memberRows] = await connection.execute(
        `SELECT id FROM users
        WHERE id = ? AND status = 'active' AND TRIM(cell_group) = (
           SELECT name FROM cells WHERE id = ?
         )
         LIMIT 1`,
        [userId, cellId],
      );
      if (memberRows.length === 0) {
        await connection.rollback();
        return { invalidMember: true };
      }
    }

    await connection.execute("DELETE FROM cell_leaders WHERE cell_id = ?", [
      cellId,
    ]);
    for (const position of cellPositions) {
      const userId = leaderIds[position];
      if (!userId) continue;
      await connection.execute(
        `INSERT INTO cell_leaders (cell_id, user_id, position)
         VALUES (?, ?, ?)`,
        [cellId, userId, position],
      );
    }
    await connection.commit();
    return { found: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
