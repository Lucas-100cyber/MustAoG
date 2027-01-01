import pool from "../db/pool.js";
import {
  cellLeadershipPositions,
  churchLeadershipRoles,
  roles,
} from "../constants/roles.js";
import {
  listDepartmentsByUserIds,
  listDepartmentsForUser,
} from "./userDepartmentRepository.js";

const rolePlaceholders = churchLeadershipRoles.map(() => "?").join(", ");

function mapUser(row, departments = []) {
  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    department: departments.join(", ") || row.department || null,
    departments,
    cellGroup: row.cell_group,
    role: row.role,
  };
}

export async function getChurchLeadershipOverview() {
  const [leaders] = await pool.execute(
    `SELECT id, full_name, email, department, cell_group, role
     FROM users
     WHERE status = 'active' AND role IN (${rolePlaceholders})
     ORDER BY role ASC, full_name ASC`,
    churchLeadershipRoles,
  );
  const [candidates] = await pool.execute(
    `SELECT u.id, u.full_name, u.email, u.department, u.cell_group, u.role,
            c.id AS cell_id
     FROM users u
     LEFT JOIN cells c ON TRIM(u.cell_group) = c.name
     WHERE u.status = 'active' AND u.role <> ?
     ORDER BY u.full_name ASC`,
    [roles.SUPERADMIN],
  );
  const [cells] = await pool.execute(
    "SELECT id, name FROM cells ORDER BY name ASC",
  );
  const [cellLeaders] = await pool.execute(
    `SELECT u.id, u.full_name, u.email, u.department, u.cell_group,
            u.role AS account_role, cl.cell_id, cl.position, c.name AS cell_name
     FROM cell_leaders cl
     JOIN cells c ON c.id = cl.cell_id
     JOIN users u ON u.id = cl.user_id
     WHERE u.status = 'active'
     ORDER BY c.name ASC, FIELD(cl.position, 'chair', 'secretary', 'treasurer') ASC,
              u.full_name ASC`,
  );
  const [departmentOffices] = await pool.execute(
    `SELECT u.id, u.full_name, u.email, u.department, u.cell_group,
            u.role AS account_role, d.id AS department_id,
            d.name AS department_name, doff.position
     FROM department_offices doff
     JOIN departments d ON d.id = doff.department_id
     JOIN users u ON u.id = doff.user_id
     WHERE u.status = 'active'
     ORDER BY d.name ASC,
              FIELD(doff.position, 'chair', 'secretary', 'treasurer') ASC`,
  );
  const [history] = await pool.execute(
    `SELECT id, user_id, member_name, member_email, changed_by_user_id,
            changed_by_name, previous_role, new_role, action, cell_id, cell_name,
            created_at
     FROM church_leadership_history
     ORDER BY created_at DESC, id DESC
     LIMIT 100`,
  );
  const departmentsByUser = await listDepartmentsByUserIds([
    ...leaders.map((leader) => leader.id),
    ...candidates.map((candidate) => candidate.id),
    ...cellLeaders.map((leader) => leader.id),
    ...departmentOffices.map((office) => office.id),
  ]);
  const mapWithDepartments = (row) =>
    mapUser(row, departmentsByUser.get(String(row.id)) || []);

  return {
    leaders: leaders.map(mapWithDepartments),
    candidates: candidates.map((candidate) => ({
      ...mapWithDepartments(candidate),
      cellId: candidate.cell_id === null ? null : String(candidate.cell_id),
    })),
    cells: cells.map((cell) => ({
      id: String(cell.id),
      name: cell.name,
    })),
    cellLeaders: cellLeaders.map((leader) => ({
      ...mapWithDepartments({ ...leader, role: leader.account_role }),
      role: `cell-${leader.position}`,
      cellId: String(leader.cell_id),
      cellName: leader.cell_name,
    })),
    departmentLeaders: departmentOffices.map((office) => ({
      ...mapWithDepartments({ ...office, role: office.account_role }),
      role: `department-${office.position}`,
      departmentId: String(office.department_id),
      departmentName: office.department_name,
    })),
    history: history.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      memberName: row.member_name,
      memberEmail: row.member_email,
      changedByUserId: String(row.changed_by_user_id),
      changedByName: row.changed_by_name,
      previousRole: row.previous_role,
      newRole: row.new_role,
      action: row.action,
      cellId: row.cell_id === null ? null : String(row.cell_id),
      cellName: row.cell_name,
      createdAt: row.created_at,
    })),
  };
}

async function insertCellOfficeHistory(
  connection,
  member,
  admin,
  cellId,
  cellName,
  previousRole,
  newRole,
  action,
) {
  await connection.execute(
    `INSERT INTO church_leadership_history
       (user_id, member_name, member_email, changed_by_user_id, changed_by_name,
        previous_role, new_role, action, cell_id, cell_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      member.id,
      member.full_name,
      member.email,
      admin.id,
      admin.full_name,
      previousRole,
      newRole,
      action,
      cellId,
      cellName,
    ],
  );
}

export async function changeCellLeadershipPosition({
  cellId,
  userId,
  position,
  adminUserId,
}) {
  if (!cellLeadershipPositions.includes(position)) {
    return { invalidPosition: true };
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [adminRows] = await connection.execute(
      `SELECT id, full_name, role, status
       FROM users
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [adminUserId],
    );
    if (
      adminRows.length === 0 ||
      adminRows[0].status !== "active" ||
      ![roles.CHURCH_ADMIN, roles.SUPERADMIN].includes(adminRows[0].role)
    ) {
      await connection.rollback();
      return { forbidden: true };
    }

    const [cellRows] = await connection.execute(
      "SELECT id, name FROM cells WHERE id = ? LIMIT 1 FOR UPDATE",
      [cellId],
    );
    if (cellRows.length === 0) {
      await connection.rollback();
      return { cellNotFound: true };
    }
    const cell = cellRows[0];

    let selectedMember = null;
    if (userId) {
      const [memberRows] = await connection.execute(
        `SELECT id, full_name, email, department, cell_group, role, status
         FROM users
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [userId],
      );
      if (
        memberRows.length === 0 ||
        memberRows[0].status !== "active" ||
        String(memberRows[0].cell_group || "").trim() !== cell.name
      ) {
        await connection.rollback();
        return { invalidMember: true };
      }
      selectedMember = memberRows[0];
      if (String(selectedMember.id) === String(adminRows[0].id)) {
        await connection.rollback();
        return { selfAssignment: true };
      }
      if (selectedMember.role === roles.SUPERADMIN) {
        await connection.rollback();
        return { protectedRole: true };
      }

      const [otherOfficeRows] = await connection.execute(
        `SELECT position
         FROM cell_leaders
         WHERE cell_id = ? AND user_id = ? AND position <> ?
         LIMIT 1
         FOR UPDATE`,
        [cellId, userId, position],
      );
      if (otherOfficeRows.length > 0) {
        await connection.rollback();
        return { duplicateLeader: true };
      }
    }

    const [currentRows] = await connection.execute(
      `SELECT u.id, u.full_name, u.email, u.department, u.cell_group, u.role, u.status
       FROM cell_leaders cl
       JOIN users u ON u.id = cl.user_id
       WHERE cl.cell_id = ? AND cl.position = ?
       LIMIT 1
       FOR UPDATE`,
      [cellId, position],
    );
    const currentLeader = currentRows[0] || null;
    if (
      currentLeader &&
      String(currentLeader.id) === String(adminRows[0].id) &&
      (!selectedMember || String(selectedMember.id) !== String(currentLeader.id))
    ) {
      await connection.rollback();
      return { selfAssignment: true };
    }
    if (
      (selectedMember && currentLeader && String(selectedMember.id) === String(currentLeader.id)) ||
      (!selectedMember && !currentLeader)
    ) {
      const unchangedUser = selectedMember || currentLeader;
      const departments = unchangedUser
        ? await listDepartmentsForUser(unchangedUser.id, connection)
        : [];
      await connection.commit();
      return {
        changed: false,
        user: unchangedUser ? mapUser(unchangedUser, departments) : null,
      };
    }

    if (currentLeader) {
      await connection.execute(
        "DELETE FROM cell_leaders WHERE cell_id = ? AND position = ?",
        [cellId, position],
      );
      await insertCellOfficeHistory(
        connection,
        currentLeader,
        adminRows[0],
        cell.id,
        cell.name,
        `cell-${position}`,
        "none",
        "removed",
      );
    }

    if (selectedMember) {
      await connection.execute(
        `INSERT INTO cell_leaders (cell_id, user_id, position)
         VALUES (?, ?, ?)`,
        [cellId, selectedMember.id, position],
      );
      await insertCellOfficeHistory(
        connection,
        selectedMember,
        adminRows[0],
        cell.id,
        cell.name,
        "none",
        `cell-${position}`,
        currentLeader ? "reassigned" : "assigned",
      );
    }

    const changedUser = selectedMember || currentLeader;
    const departments = changedUser
      ? await listDepartmentsForUser(changedUser.id, connection)
      : [];
    await connection.commit();
    return {
      changed: true,
      user: changedUser ? mapUser(changedUser, departments) : null,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function changeLeadershipRole(targetUserId, adminUserId, newRole) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [adminRows] = await connection.execute(
      `SELECT id, full_name, role, status
       FROM users
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [adminUserId],
    );
    if (
      adminRows.length === 0 ||
      adminRows[0].status !== "active" ||
      ![roles.CHURCH_ADMIN, roles.SUPERADMIN].includes(adminRows[0].role)
    ) {
      await connection.rollback();
      return { forbidden: true };
    }

    if (String(targetUserId) === String(adminUserId)) {
      await connection.rollback();
      return { selfAssignment: true };
    }

    const [userRows] = await connection.execute(
      `SELECT id, full_name, email, department, cell_group, role, status
       FROM users
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [targetUserId],
    );
    if (userRows.length === 0 || userRows[0].status !== "active") {
      await connection.rollback();
      return { notFound: true };
    }

    const user = userRows[0];
    if (user.role === roles.SUPERADMIN) {
      await connection.rollback();
      return { protectedRole: true };
    }
    if (newRole === roles.MEMBER && !churchLeadershipRoles.includes(user.role)) {
      await connection.rollback();
      return { notLeader: true };
    }
    if (user.role === newRole) {
      const departments = await listDepartmentsForUser(user.id, connection);
      await connection.commit();
      return { changed: false, user: mapUser(user, departments) };
    }

    if (newRole === roles.CELL_ADMIN) {
      const [cellOfficeRows] = await connection.execute(
        `SELECT cl.cell_id, cl.position, c.name AS cell_name
         FROM cell_leaders cl
         JOIN cells c ON c.id = cl.cell_id
         WHERE cl.user_id = ?
         FOR UPDATE`,
        [targetUserId],
      );
      for (const cellOffice of cellOfficeRows) {
        await insertCellOfficeHistory(
          connection,
          user,
          adminRows[0],
          cellOffice.cell_id,
          cellOffice.cell_name,
          `cell-${cellOffice.position}`,
          "none",
          "removed",
        );
      }
      await connection.execute(
        "DELETE FROM cell_leaders WHERE user_id = ?",
        [targetUserId],
      );
      await connection.execute(
        "UPDATE users SET role = ?, cell_group = NULL WHERE id = ? AND status = 'active'",
        [newRole, targetUserId],
      );
    } else {
      await connection.execute(
        "UPDATE users SET role = ? WHERE id = ? AND status = 'active'",
        [newRole, targetUserId],
      );
    }
    const action =
      newRole === roles.MEMBER
        ? "removed"
        : churchLeadershipRoles.includes(user.role)
          ? "reassigned"
          : "assigned";
    await connection.execute(
      `INSERT INTO church_leadership_history
         (user_id, member_name, member_email, changed_by_user_id, changed_by_name,
          previous_role, new_role, action)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        user.full_name,
        user.email,
        adminRows[0].id,
        adminRows[0].full_name,
        user.role,
        newRole,
        action,
      ],
    );
    const departments = await listDepartmentsForUser(user.id, connection);
    await connection.commit();
    return {
      changed: true,
      user: {
        ...mapUser(user, departments),
        role: newRole,
        cellGroup: newRole === roles.CELL_ADMIN ? null : user.cell_group,
      },
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
