import pool from "../db/pool.js";
import { insertAuditLog } from "./adminRepository.js";
import { listDepartmentsForUser } from "./userDepartmentRepository.js";

function mapLeader(row) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    role: row.role,
  };
}

async function listLeadersByDepartment(departmentIds) {
  const map = new Map();
  if (departmentIds.length === 0) return map;
  const placeholders = departmentIds.map(() => "?").join(", ");
  const [rows] = await pool.execute(
    `SELECT dl.department_id, u.id, u.full_name, u.email, u.role
     FROM department_leaders dl
     JOIN users u ON u.id = dl.user_id
     WHERE dl.department_id IN (${placeholders}) AND u.status = 'active'
     ORDER BY u.full_name ASC`,
    departmentIds,
  );
  for (const row of rows) {
    const key = String(row.department_id);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(mapLeader(row));
  }
  return map;
}

async function listOfficesByDepartment(departmentIds) {
  const map = new Map();
  if (departmentIds.length === 0) return map;
  const placeholders = departmentIds.map(() => "?").join(", ");
  const [rows] = await pool.execute(
    `SELECT doff.department_id, doff.position, u.id, u.full_name, u.email, u.role
     FROM department_offices doff
     JOIN users u ON u.id = doff.user_id
     WHERE doff.department_id IN (${placeholders}) AND u.status = 'active'
     ORDER BY FIELD(doff.position, 'chair', 'secretary', 'treasurer') ASC`,
    departmentIds,
  );
  for (const row of rows) {
    const key = String(row.department_id);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({
      ...mapLeader(row),
      position: row.position,
    });
  }
  return map;
}

export async function listDepartmentsForOverview(userId) {
  const [rows] = await pool.execute(
    `SELECT d.id, d.name, d.description, d.created_at,
            (SELECT COUNT(DISTINCT u.id)
             FROM users u
             WHERE u.status = 'active'
               AND (
                 EXISTS (
                   SELECT 1 FROM user_departments ud
                   WHERE ud.user_id = u.id AND ud.department = d.name
                 )
                 OR (
                   u.department IS NOT NULL AND TRIM(u.department) = d.name
                   AND NOT EXISTS (
                     SELECT 1 FROM user_departments ud
                     WHERE ud.user_id = u.id
                   )
                 )
               )) AS member_count,
            (SELECT COUNT(*) FROM department_announcements da
             WHERE da.department_id = d.id) AS announcement_count
     FROM departments d
     ORDER BY d.name ASC`,
  );
  const departmentIds = rows.map((row) => row.id);
  const leadersByDept = await listLeadersByDepartment(departmentIds);
  const officesByDept = await listOfficesByDepartment(departmentIds);
  const userDepartments = await listDepartmentsForUser(userId);
  const normalizedUserDepartments = new Set(
    userDepartments.map((name) => name.toLowerCase()),
  );
  return rows.map((row) => {
    const leaders = leadersByDept.get(String(row.id)) || [];
    const offices = officesByDept.get(String(row.id)) || [];
    return {
      id: String(row.id),
      name: row.name,
      description: row.description || "",
      memberCount: Number(row.member_count),
      announcementCount: Number(row.announcement_count),
      leaders,
      offices,
      isMember: normalizedUserDepartments.has(row.name.toLowerCase()),
      isLeader: leaders.some((leader) => leader.id === String(userId)),
      isOfficeHolder: offices.some((office) => office.id === String(userId)),
      createdAt: row.created_at,
    };
  });
}

export async function findDepartmentById(id) {
  const [rows] = await pool.execute(
    `SELECT id, name, description, created_at, updated_at
     FROM departments WHERE id = ? LIMIT 1`,
    [id],
  );
  const row = rows[0];
  return row
    ? {
        id: String(row.id),
        name: row.name,
        description: row.description || "",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    : null;
}

export async function getDepartmentDetail(id) {
  const department = await findDepartmentById(id);
  if (!department) return null;
  const [memberRows] = await pool.execute(
    `SELECT DISTINCT u.id, u.full_name, u.email, u.cell_group, u.role
     FROM users u
     WHERE u.status = 'active'
       AND (
         EXISTS (
           SELECT 1 FROM user_departments ud
           WHERE ud.user_id = u.id AND ud.department = ?
         )
         OR (
           u.department IS NOT NULL AND TRIM(u.department) = ?
           AND NOT EXISTS (
             SELECT 1 FROM user_departments ud WHERE ud.user_id = u.id
           )
         )
       )
     ORDER BY u.full_name ASC`,
    [department.name, department.name],
  );
  const leadersByDept = await listLeadersByDepartment([id]);
  const officesByDept = await listOfficesByDepartment([id]);
  const [announcementRows] = await pool.execute(
    `SELECT da.id, da.title, da.body, da.created_at, da.author_id,
            u.full_name AS author_name
     FROM department_announcements da
     JOIN users u ON u.id = da.author_id
     WHERE da.department_id = ?
     ORDER BY da.created_at DESC, da.id DESC
     LIMIT 100`,
    [id],
  );
  return {
    department,
    members: memberRows.map((row) => ({
      id: String(row.id),
      fullName: row.full_name,
      email: row.email,
      cellGroup: row.cell_group,
      role: row.role,
    })),
    leaders: leadersByDept.get(String(id)) || [],
    offices: officesByDept.get(String(id)) || [],
    announcements: announcementRows.map((row) => ({
      id: String(row.id),
      title: row.title,
      body: row.body,
      authorId: String(row.author_id),
      authorName: row.author_name,
      createdAt: row.created_at,
    })),
  };
}

export async function createDepartment({ name, description, actorUserId, actorName }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      "INSERT INTO departments (name, description) VALUES (?, ?)",
      [name, description || null],
    );
    await insertAuditLog(connection, {
      actorUserId,
      actorName,
      action: "department.created",
      targetType: "department",
      targetId: result.insertId,
      details: { name, description: description || "" },
    });
    await connection.commit();
    return { id: String(result.insertId), name, description: description || "" };
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return { duplicate: true };
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateDepartment(id, { name, description, actorUserId, actorName }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT id, name, description FROM departments WHERE id = ? LIMIT 1 FOR UPDATE",
      [id],
    );
    const current = rows[0];
    if (!current) {
      await connection.rollback();
      return { notFound: true };
    }
    await connection.execute(
      "UPDATE departments SET name = ?, description = ? WHERE id = ?",
      [name, description || null, id],
    );
    if (current.name !== name) {
      await connection.execute(
        "UPDATE user_departments SET department = ? WHERE department = ?",
        [name, current.name],
      );
      await connection.execute(
        "UPDATE users SET department = ? WHERE TRIM(department) = ?",
        [name, current.name],
      );
      await connection.execute(
        `UPDATE community_chat_messages SET scope_value = ?
         WHERE scope_type = 'department' AND scope_value = ?`,
        [name, current.name],
      );
      await connection.execute(
        `UPDATE community_chat_reads SET scope_value = ?
         WHERE scope_type = 'department' AND scope_value = ?`,
        [name, current.name],
      );
    }
    await insertAuditLog(connection, {
      actorUserId,
      actorName,
      action: "department.updated",
      targetType: "department",
      targetId: id,
      details: { previousName: current.name, name, description: description || "" },
    });
    await connection.commit();
    return { id: String(id), name, description: description || "" };
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return { duplicate: true };
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteDepartment(id, { actorUserId, actorName }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT id, name FROM departments WHERE id = ? LIMIT 1 FOR UPDATE",
      [id],
    );
    const current = rows[0];
    if (!current) {
      await connection.rollback();
      return { notFound: true };
    }
    await connection.execute(
      "DELETE FROM user_departments WHERE department = ?",
      [current.name],
    );
    await connection.execute(
      "UPDATE users SET department = NULL WHERE TRIM(department) = ?",
      [current.name],
    );
    await connection.execute(
      "DELETE FROM department_announcements WHERE department_id = ?",
      [id],
    );
    await connection.execute(
      "DELETE FROM department_leaders WHERE department_id = ?",
      [id],
    );
    await connection.execute("DELETE FROM departments WHERE id = ?", [id]);
    await insertAuditLog(connection, {
      actorUserId,
      actorName,
      action: "department.deleted",
      targetType: "department",
      targetId: id,
      details: { name: current.name },
    });
    await connection.commit();
    return { deleted: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function replaceDepartmentLeaders(id, userIds, { actorUserId, actorName }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [departments] = await connection.execute(
      "SELECT id, name FROM departments WHERE id = ? LIMIT 1 FOR UPDATE",
      [id],
    );
    const department = departments[0];
    if (!department) {
      await connection.rollback();
      return { notFound: true };
    }
    for (const userId of userIds) {
      const [rows] = await connection.execute(
        `SELECT u.id
         FROM users u
         WHERE u.id = ? AND u.status = 'active'
           AND (
             EXISTS (
               SELECT 1 FROM user_departments ud
               WHERE ud.user_id = u.id AND ud.department = ?
             )
             OR (
               u.department IS NOT NULL AND TRIM(u.department) = ?
               AND NOT EXISTS (
                 SELECT 1 FROM user_departments ud WHERE ud.user_id = u.id
               )
             )
           )
         LIMIT 1`,
        [userId, department.name, department.name],
      );
      if (rows.length === 0) {
        await connection.rollback();
        return { invalidMember: true };
      }
    }
    await connection.execute("DELETE FROM department_leaders WHERE department_id = ?", [
      id,
    ]);
    for (const userId of userIds) {
      await connection.execute(
        "INSERT INTO department_leaders (department_id, user_id) VALUES (?, ?)",
        [id, userId],
      );
    }
    await insertAuditLog(connection, {
      actorUserId,
      actorName,
      action: "department.leaders_updated",
      targetType: "department",
      targetId: id,
      details: { userIds },
    });
    await connection.commit();
    return { updated: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function createDepartmentAnnouncement(id, authorId, title, body) {
  const [result] = await pool.execute(
    `INSERT INTO department_announcements (department_id, author_id, title, body)
     VALUES (?, ?, ?, ?)`,
    [id, authorId, title, body],
  );
  return { id: String(result.insertId), title, body, authorId: String(authorId) };
}

export async function findDepartmentAnnouncement(id, announcementId) {
  const [rows] = await pool.execute(
    `SELECT id, department_id, author_id
     FROM department_announcements
     WHERE department_id = ? AND id = ? LIMIT 1`,
    [id, announcementId],
  );
  return rows[0] || null;
}

export async function deleteDepartmentAnnouncement(id, announcementId) {
  const [result] = await pool.execute(
    `DELETE FROM department_announcements WHERE department_id = ? AND id = ?`,
    [id, announcementId],
  );
  return result.affectedRows > 0;
}

export async function setDepartmentOffice({
  departmentId,
  position,
  userId,
  actorUserId,
  actorName,
}) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [departmentRows] = await connection.execute(
      "SELECT id, name FROM departments WHERE id = ? LIMIT 1 FOR UPDATE",
      [departmentId],
    );
    const department = departmentRows[0];
    if (!department) {
      await connection.rollback();
      return { notFound: true };
    }

    let selectedMember = null;
    if (userId) {
      const [memberRows] = await connection.execute(
        `SELECT u.id, u.full_name, u.email, u.role, u.status
         FROM users u
         WHERE u.id = ? AND u.status = 'active'
           AND (
             EXISTS (
               SELECT 1 FROM user_departments ud
               WHERE ud.user_id = u.id AND ud.department = ?
             )
             OR (
               u.department IS NOT NULL AND TRIM(u.department) = ?
               AND NOT EXISTS (
                 SELECT 1 FROM user_departments ud WHERE ud.user_id = u.id
               )
             )
           )
         LIMIT 1
         FOR UPDATE`,
        [userId, department.name, department.name],
      );
      if (memberRows.length === 0) {
        await connection.rollback();
        return { invalidMember: true };
      }
      selectedMember = memberRows[0];
      if (String(selectedMember.id) === String(actorUserId)) {
        await connection.rollback();
        return { selfAssignment: true };
      }
      if (selectedMember.role === "superadmin") {
        await connection.rollback();
        return { protectedRole: true };
      }
      const [otherOfficeRows] = await connection.execute(
        `SELECT position FROM department_offices
         WHERE department_id = ? AND user_id = ? AND position <> ?
         LIMIT 1 FOR UPDATE`,
        [departmentId, userId, position],
      );
      if (otherOfficeRows.length > 0) {
        await connection.rollback();
        return { duplicateLeader: true };
      }
    }

    const [currentRows] = await connection.execute(
      `SELECT u.id, u.full_name, u.email, u.role, u.status
       FROM department_offices doff
       JOIN users u ON u.id = doff.user_id
       WHERE doff.department_id = ? AND doff.position = ?
       LIMIT 1 FOR UPDATE`,
      [departmentId, position],
    );
    const current = currentRows[0] || null;
    const unchanged =
      (selectedMember && current && String(selectedMember.id) === String(current.id)) ||
      (!selectedMember && !current);
    if (unchanged) {
      await connection.commit();
      return {
        changed: false,
        user: selectedMember
          ? mapLeader(selectedMember)
          : current
            ? mapLeader(current)
            : null,
      };
    }

    if (current && String(current.id) === String(actorUserId)) {
      await connection.rollback();
      return { selfAssignment: true };
    }

    if (current) {
      await connection.execute(
        "DELETE FROM department_offices WHERE department_id = ? AND position = ?",
        [departmentId, position],
      );
      await connection.execute(
        `INSERT INTO church_leadership_history
           (user_id, member_name, member_email, changed_by_user_id, changed_by_name,
            previous_role, new_role, action, cell_id, cell_name)
         VALUES (?, ?, ?, ?, ?, ?, 'none', 'removed', NULL, ?)`,
        [
          current.id,
          current.full_name,
          current.email,
          actorUserId,
          actorName,
          `department-${position}`,
          department.name,
        ],
      );
    }

    if (selectedMember) {
      await connection.execute(
        `INSERT INTO department_offices
           (department_id, position, user_id, assigned_by)
         VALUES (?, ?, ?, ?)`,
        [departmentId, position, selectedMember.id, actorUserId],
      );
      await connection.execute(
        `INSERT INTO church_leadership_history
           (user_id, member_name, member_email, changed_by_user_id, changed_by_name,
            previous_role, new_role, action, cell_id, cell_name)
         VALUES (?, ?, ?, ?, ?, 'none', ?, ?, NULL, ?)`,
        [
          selectedMember.id,
          selectedMember.full_name,
          selectedMember.email,
          actorUserId,
          actorName,
          `department-${position}`,
          current ? "reassigned" : "assigned",
          department.name,
        ],
      );
    }

    const changedUser = selectedMember || current;
    await connection.commit();
    return {
      changed: true,
      user: changedUser ? mapLeader(changedUser) : null,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
