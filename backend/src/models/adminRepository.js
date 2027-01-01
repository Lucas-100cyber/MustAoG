import pool from "../db/pool.js";
import { roles } from "../constants/roles.js";
import { listDepartmentsByUserIds } from "./userDepartmentRepository.js";
import { anonymizeUserWithConnection } from "./userRepository.js";

export async function insertAuditLog(executor, {
  actorUserId = null,
  actorName = "System",
  action,
  targetType,
  targetId = null,
  details = null,
}) {
  await executor.execute(
    `INSERT INTO admin_audit_logs
       (actor_user_id, actor_name, action, target_type, target_id, details)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      actorUserId,
      actorName,
      action,
      targetType,
      targetId === null ? null : String(targetId),
      details === null ? null : JSON.stringify(details),
    ],
  );
}

function mapAdminUser(row, departments = []) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    studentId: row.student_id,
    programme: row.programme,
    yearOfStudy: row.year_of_study,
    cellGroup: row.cell_group,
    department: departments[0] || row.department || null,
    departments,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function listAdminUsers({ search = "", role = "", status = "" } = {}) {
  const clauses = ["1 = 1"];
  const values = [];
  const term = String(search).trim();
  if (term) {
    clauses.push("(LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))");
    values.push(`%${term}%`, `%${term}%`);
  }
  if (Object.values(roles).includes(role)) {
    clauses.push("role = ?");
    values.push(role);
  }
  if (["active", "disabled"].includes(status)) {
    clauses.push("status = ?");
    values.push(status);
  }
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, role, status, created_at
     FROM users
     WHERE ${clauses.join(" AND ")}
     ORDER BY status ASC, full_name ASC
     LIMIT 250`,
    values,
  );
  const departmentsByUser = await listDepartmentsByUserIds(rows.map((row) => row.id));
  return rows.map((row) =>
    mapAdminUser(row, departmentsByUser.get(String(row.id)) || []),
  );
}

async function lockActor(connection, actorUserId) {
  const [rows] = await connection.execute(
    `SELECT id, full_name, role, status
     FROM users WHERE id = ? LIMIT 1 FOR UPDATE`,
    [actorUserId],
  );
  return rows[0] || null;
}

async function countOtherActiveSuperadmins(connection, excludedUserId) {
  const [rows] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM users
     WHERE role = ? AND status = 'active' AND id <> ?`,
    [roles.SUPERADMIN, excludedUserId],
  );
  return Number(rows[0]?.total || 0);
}

export async function changeUserRole(adminUserId, targetUserId, newRole) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const actor = await lockActor(connection, adminUserId);
    if (!actor || actor.status !== "active" || actor.role !== roles.SUPERADMIN) {
      await connection.rollback();
      return { forbidden: true };
    }
    if (String(adminUserId) === String(targetUserId)) {
      await connection.rollback();
      return { selfChange: true };
    }
    const [targets] = await connection.execute(
      `SELECT id, full_name, email, role, status, cell_group
       FROM users WHERE id = ? LIMIT 1 FOR UPDATE`,
      [targetUserId],
    );
    const target = targets[0];
    if (!target) {
      await connection.rollback();
      return { notFound: true };
    }
    if (target.role === newRole) {
      await connection.commit();
      return { changed: false, role: newRole };
    }
    if (target.role === roles.SUPERADMIN && newRole !== roles.SUPERADMIN) {
      const remaining = await countOtherActiveSuperadmins(connection, targetUserId);
      if (remaining === 0) {
        await connection.rollback();
        return { lastSuperadmin: true };
      }
    }
    if (newRole === roles.CELL_ADMIN) {
      await connection.execute("DELETE FROM cell_leaders WHERE user_id = ?", [
        targetUserId,
      ]);
      await connection.execute(
        "UPDATE users SET role = ?, cell_group = NULL WHERE id = ?",
        [newRole, targetUserId],
      );
    } else {
      await connection.execute("UPDATE users SET role = ? WHERE id = ?", [
        newRole,
        targetUserId,
      ]);
    }
    await insertAuditLog(connection, {
      actorUserId: adminUserId,
      actorName: actor.full_name,
      action: "user.role_changed",
      targetType: "user",
      targetId: targetUserId,
      details: {
        email: target.email,
        previousRole: target.role,
        newRole,
      },
    });
    await connection.commit();
    return { changed: true, role: newRole };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function changeUserStatus(adminUserId, targetUserId, status) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const actor = await lockActor(connection, adminUserId);
    if (!actor || actor.status !== "active" || actor.role !== roles.SUPERADMIN) {
      await connection.rollback();
      return { forbidden: true };
    }
    if (String(adminUserId) === String(targetUserId)) {
      await connection.rollback();
      return { selfChange: true };
    }
    const [targets] = await connection.execute(
      `SELECT id, full_name, email, role, status FROM users WHERE id = ? LIMIT 1 FOR UPDATE`,
      [targetUserId],
    );
    const target = targets[0];
    if (!target) {
      await connection.rollback();
      return { notFound: true };
    }
    if (target.status === status) {
      await connection.commit();
      return { changed: false, status };
    }
    if (
      target.role === roles.SUPERADMIN &&
      target.status === "active" &&
      status === "disabled"
    ) {
      const remaining = await countOtherActiveSuperadmins(connection, targetUserId);
      if (remaining === 0) {
        await connection.rollback();
        return { lastSuperadmin: true };
      }
    }
    await connection.execute("UPDATE users SET status = ? WHERE id = ?", [
      status,
      targetUserId,
    ]);
    if (status === "disabled") {
      await connection.execute("DELETE FROM password_reset_tokens WHERE user_id = ?", [
        targetUserId,
      ]);
    }
    await insertAuditLog(connection, {
      actorUserId: adminUserId,
      actorName: actor.full_name,
      action: status === "disabled" ? "user.disabled" : "user.reactivated",
      targetType: "user",
      targetId: targetUserId,
      details: { email: target.email, previousStatus: target.status, status },
    });
    await connection.commit();
    return { changed: true, status };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function resetUserPasswordByAdmin(adminUserId, targetUserId, passwordHash) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const actor = await lockActor(connection, adminUserId);
    if (!actor || actor.status !== "active" || actor.role !== roles.SUPERADMIN) {
      await connection.rollback();
      return { forbidden: true };
    }
    const [targets] = await connection.execute(
      `SELECT id, email FROM users WHERE id = ? AND status = 'active' LIMIT 1 FOR UPDATE`,
      [targetUserId],
    );
    const target = targets[0];
    if (!target) {
      await connection.rollback();
      return { notFound: true };
    }
    await connection.execute("UPDATE users SET password_hash = ? WHERE id = ?", [
      passwordHash,
      targetUserId,
    ]);
    await connection.execute(
      `UPDATE password_reset_tokens
       SET used_at = UTC_TIMESTAMP()
       WHERE user_id = ? AND used_at IS NULL`,
      [targetUserId],
    );
    await insertAuditLog(connection, {
      actorUserId: adminUserId,
      actorName: actor.full_name,
      action: "user.password_reset",
      targetType: "user",
      targetId: targetUserId,
      details: { email: target.email },
    });
    await connection.commit();
    return { changed: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteUserByAdmin(adminUserId, targetUserId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const actor = await lockActor(connection, adminUserId);
    if (!actor || actor.status !== "active" || actor.role !== roles.SUPERADMIN) {
      await connection.rollback();
      return { forbidden: true };
    }
    if (String(adminUserId) === String(targetUserId)) {
      await connection.rollback();
      return { selfChange: true };
    }
    const [targets] = await connection.execute(
      `SELECT id, full_name, email, role, status
       FROM users WHERE id = ? LIMIT 1 FOR UPDATE`,
      [targetUserId],
    );
    const target = targets[0];
    if (!target || target.status !== "active") {
      await connection.rollback();
      return { notFound: true };
    }
    if (target.role === roles.SUPERADMIN) {
      const remaining = await countOtherActiveSuperadmins(
        connection,
        targetUserId,
      );
      if (remaining === 0) {
        await connection.rollback();
        return { lastSuperadmin: true };
      }
    }
    const deleted = await anonymizeUserWithConnection(connection, targetUserId);
    if (!deleted) {
      await connection.rollback();
      return { notFound: true };
    }
    await insertAuditLog(connection, {
      actorUserId: adminUserId,
      actorName: actor.full_name,
      action: "user.deleted",
      targetType: "user",
      targetId: targetUserId,
      details: {
        email: target.email,
        fullName: target.full_name,
        role: target.role,
      },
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

export async function listAuditLogs(limit = 100) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 250);
  const [rows] = await pool.execute(
    `SELECT id, actor_user_id, actor_name, action, target_type, target_id,
            details, created_at
     FROM admin_audit_logs
     ORDER BY created_at DESC, id DESC
     LIMIT ${safeLimit}`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    actorUserId: row.actor_user_id === null ? null : String(row.actor_user_id),
    actorName: row.actor_name,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    details: typeof row.details === "string" ? JSON.parse(row.details) : row.details,
    createdAt: row.created_at,
  }));
}
