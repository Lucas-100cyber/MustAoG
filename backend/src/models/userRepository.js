import pool from "../db/pool.js";
import { getDateParts } from "../services/birthdayDate.js";
import {
  listDepartmentsByUserIds,
  listDepartmentsForUser,
  normalizeDepartmentList,
  replaceUserDepartments,
} from "./userDepartmentRepository.js";

function withDepartments(user, departments) {
  return {
    ...user,
    department: departments[0] || null,
    departments,
  };
}

async function attachDepartments(users) {
  if (users.length === 0) return users;
  const departmentsByUser = await listDepartmentsByUserIds(
    users.map((user) => user.id),
  );
  return users.map((user) =>
    withDepartments(user, departmentsByUser.get(String(user.id)) || []),
  );
}

export async function findActiveUserByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, date_of_birth, profile_photo, birthday_photo,
            birthday_caption, birthday_content_updated_at, password_hash, role
     FROM users
     WHERE email = ? AND status = 'active'
     LIMIT 1`,
    [email],
  );

  const row = rows[0];
  if (!row) return null;

  const departments = await listDepartmentsForUser(row.id);
  return withDepartments({
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    studentId: row.student_id,
    department: row.department,
    programme: row.programme,
    yearOfStudy: row.year_of_study,
    cellGroup: row.cell_group,
    dateOfBirth: row.date_of_birth,
    profilePhoto: row.profile_photo,
    birthdayPhoto: row.birthday_photo,
    birthdayCaption: row.birthday_caption,
    birthdayContentUpdatedAt: row.birthday_content_updated_at,
    passwordHash: row.password_hash,
    role: row.role,
  }, departments);
}

export async function findActiveUserById(id) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, date_of_birth, profile_photo, birthday_photo,
            birthday_caption, birthday_content_updated_at, role
     FROM users
     WHERE id = ? AND status = 'active'
     LIMIT 1`,
    [id],
  );

  const row = rows[0];
  if (!row) return null;

  const departments = await listDepartmentsForUser(row.id);
  return withDepartments({
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    studentId: row.student_id,
    department: row.department,
    programme: row.programme,
    yearOfStudy: row.year_of_study,
    cellGroup: row.cell_group,
    dateOfBirth: row.date_of_birth,
    profilePhoto: row.profile_photo,
    birthdayPhoto: row.birthday_photo,
    birthdayCaption: row.birthday_caption,
    birthdayContentUpdatedAt: row.birthday_content_updated_at,
    role: row.role,
  }, departments);
}

export async function listActiveUsers(search = "") {
  const term = search.trim();
  const [rows] = term
    ? await pool.execute(
        `SELECT id, full_name, email, phone, department, programme,
                year_of_study, cell_group, role
         FROM users
         WHERE status = 'active'
           AND (LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))
         ORDER BY full_name ASC
         LIMIT 100`,
        [`%${term}%`, `%${term}%`],
      )
    : await pool.execute(
        `SELECT id, full_name, email, phone, department, programme,
                year_of_study, cell_group, role
         FROM users
         WHERE status = 'active'
         ORDER BY full_name ASC
         LIMIT 100`,
      );
  return attachDepartments(
    rows.map((row) => ({
      id: String(row.id),
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      department: row.department,
      programme: row.programme,
      yearOfStudy: row.year_of_study,
      cellGroup: row.cell_group,
      role: row.role,
    })),
  );
}

export async function listTodaysBirthdays() {
  const { month, day } = getDateParts();
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, department, cell_group, date_of_birth,
            birthday_photo, birthday_caption
     FROM users
     WHERE status = 'active'
       AND date_of_birth IS NOT NULL
       AND MONTH(date_of_birth) = ?
       AND DAY(date_of_birth) = ?
     ORDER BY full_name ASC`,
    [month, day],
  );

  return attachDepartments(
    rows.map((row) => ({
      id: String(row.id),
      fullName: row.full_name,
      email: row.email,
      department: row.department,
      cellGroup: row.cell_group,
      dateOfBirth: row.date_of_birth,
      birthdayPhoto: row.birthday_photo,
      birthdayCaption: row.birthday_caption,
    })),
  );
}

export async function createUser(user) {
  const [result] = await pool.execute(
    `INSERT INTO users (
      full_name,
      email,
      password_hash,
      role
    ) VALUES (?, ?, ?, 'member')`,
    [user.fullName, user.email, user.passwordHash],
  );

  return {
    id: String(result.insertId),
    fullName: user.fullName,
    email: user.email,
    phone: null,
    studentId: null,
    department: null,
    departments: [],
    programme: null,
    yearOfStudy: null,
    cellGroup: null,
    dateOfBirth: null,
    profilePhoto: null,
    birthdayPhoto: null,
    birthdayCaption: null,
    role: "member",
  };
}

export async function findActiveUserCredentialsById(id) {
  const [rows] = await pool.execute(
    `SELECT id, password_hash
     FROM users
     WHERE id = ? AND status = 'active'
     LIMIT 1`,
    [id],
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    passwordHash: row.password_hash,
  };
}

export async function updateActiveUserPassword(id, passwordHash) {
  const [result] = await pool.execute(
    `UPDATE users
     SET password_hash = ?
     WHERE id = ? AND status = 'active'`,
    [passwordHash, id],
  );

  return result.affectedRows > 0;
}

export async function updateActiveUser(id, updates) {
  const allowedFields = {
    fullName: ["full_name", "fullName"],
    email: ["email", "email"],
    phone: ["phone", "phone"],
    studentId: ["student_id", "studentId"],
    programme: ["programme", "programme"],
    yearOfStudy: ["year_of_study", "yearOfStudy"],
    cellGroup: ["cell_group", "cellGroup"],
    dateOfBirth: ["date_of_birth", "dateOfBirth"],
    profilePhoto: ["profile_photo", "profilePhoto"],
    birthdayPhoto: ["birthday_photo", "birthdayPhoto"],
    birthdayCaption: ["birthday_caption", "birthdayCaption"],
  };

  const assignments = [];
  const values = [];
  for (const [key, [column]] of Object.entries(allowedFields)) {
    if (typeof updates[key] === "string") {
      assignments.push(`${column} = ?`);
      values.push(updates[key].trim() || null);
    }
  }
  const departments = Array.isArray(updates.departments)
    ? normalizeDepartmentList(updates.departments)
    : typeof updates.department === "string"
      ? normalizeDepartmentList([updates.department])
      : undefined;

  if (assignments.length === 0 && departments === undefined) {
    return findActiveUserById(id);
  }
  if (
    typeof updates.birthdayPhoto === "string" ||
    typeof updates.birthdayCaption === "string"
  ) {
    assignments.push("birthday_content_updated_at = CURRENT_TIMESTAMP");
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (assignments.length > 0) {
      values.push(id);
      await connection.execute(
        `UPDATE users SET ${assignments.join(", ")} WHERE id = ? AND status = 'active'`,
        values,
      );
    }
    if (departments !== undefined) {
      const [users] = await connection.execute(
        "SELECT id FROM users WHERE id = ? AND status = 'active' LIMIT 1",
        [id],
      );
      if (users.length > 0) {
        await replaceUserDepartments(connection, id, departments);
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return findActiveUserById(id);
}

export async function anonymizeUserWithConnection(connection, id) {
  const [users] = await connection.execute(
    "SELECT id FROM users WHERE id = ? AND status = 'active' FOR UPDATE",
    [id],
  );
  if (users.length === 0) return false;

  const deletedUserId = `deleted-${id}`;
  await connection.execute("DELETE FROM cell_leaders WHERE user_id = ?", [id]);
  await connection.execute("DELETE FROM department_leaders WHERE user_id = ?", [id]);
  await connection.execute("DELETE FROM department_offices WHERE user_id = ?", [id]);
  await connection.execute(
    "UPDATE department_offices SET assigned_by = NULL WHERE assigned_by = ?",
    [id],
  );
  await connection.execute(
    "UPDATE feedback_reports SET user_id = NULL WHERE user_id = ?",
    [id],
  );
  await connection.execute(
    `UPDATE feedback_reports
     SET resolved_by = NULL, resolved_at = NULL
     WHERE resolved_by = ?`,
    [id],
  );
  await connection.execute("DELETE FROM game_room_members WHERE user_id = ?", [id]);
  await connection.execute(
    "UPDATE game_rooms SET created_by = NULL WHERE created_by = ?",
    [id],
  );
  await connection.execute(
    "DELETE FROM password_reset_tokens WHERE user_id = ?",
    [id],
  );
  await connection.execute(
    "DELETE FROM community_chat_reads WHERE user_id = ?",
    [id],
  );
  await connection.execute(
    "DELETE FROM community_chat_reports WHERE reporter_id = ?",
    [id],
  );
  await connection.execute(
    "DELETE FROM member_personal_records WHERE user_id = ?",
    [id],
  );
  await connection.execute("DELETE FROM role_records WHERE user_id = ?", [id]);
  await connection.execute("DELETE FROM push_subscriptions WHERE user_id = ?", [id]);
  await connection.execute("DELETE FROM member_activity_days WHERE user_id = ?", [id]);
  await connection.execute(
    "DELETE FROM community_chat_messages WHERE author_id = ?",
    [id],
  );
  await connection.execute("DELETE FROM user_departments WHERE user_id = ?", [id]);
  await connection.execute("DELETE FROM service_likes WHERE user_id = ?", [String(id)]);
  await connection.execute(
    "DELETE FROM birthday_record_likes WHERE user_id = ?",
    [String(id)],
  );
  await connection.execute("DELETE FROM birthday_post_likes WHERE user_id = ?", [id]);
  await connection.execute(
    "DELETE FROM service_registrations WHERE member_id = ?",
    [String(id)],
  );
  await connection.execute(
    `UPDATE service_registrations
     SET convener_id = ?, convener_name = 'Deleted member'
     WHERE convener_id = ?`,
    [deletedUserId, String(id)],
  );
  await connection.execute("DELETE FROM service_comments WHERE user_id = ?", [String(id)]);
  await connection.execute(
    "DELETE FROM birthday_record_comments WHERE user_id = ?",
    [String(id)],
  );
  await connection.execute("DELETE FROM birthday_post_comments WHERE user_id = ?", [id]);
  await connection.execute("DELETE FROM cell_post_comments WHERE author_id = ?", [id]);
  await connection.execute(
    `DELETE comments
     FROM birthday_post_comments comments
     JOIN birthday_posts posts ON posts.id = comments.post_id
     WHERE posts.user_id = ?`,
    [id],
  );
  await connection.execute(
    `DELETE likes
     FROM birthday_post_likes likes
     JOIN birthday_posts posts ON posts.id = likes.post_id
     WHERE posts.user_id = ?`,
    [id],
  );
  await connection.execute(
    `DELETE FROM birthday_push_jobs
     WHERE recipient_user_id = ?
        OR event_key IN (
          SELECT CONCAT('birthday-post:', id)
          FROM birthday_posts
          WHERE user_id = ?
        )`,
    [id, id],
  );
  await connection.execute("DELETE FROM birthday_posts WHERE user_id = ?", [id]);
  await connection.execute(
    `DELETE FROM role_records
     WHERE section = 'birthdays'
       AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.memberId')) = ?`,
    [String(id)],
  );
  await connection.execute(
    `UPDATE church_leadership_history
     SET member_name = 'Deleted member',
         member_email = CONCAT('deleted+', ?, '@deleted.mustag.invalid')
     WHERE user_id = ?`,
    [String(id), id],
  );
  await connection.execute(
    `UPDATE church_leadership_history
     SET changed_by_name = 'Deleted member'
     WHERE changed_by_user_id = ?`,
    [id],
  );
  await connection.execute(
    `UPDATE users
     SET full_name = 'Deleted member',
         email = CONCAT('deleted+', id, '@deleted.mustag.invalid'),
         phone = NULL,
         student_id = NULL,
         department = NULL,
         programme = NULL,
         year_of_study = NULL,
         cell_group = NULL,
         date_of_birth = NULL,
         profile_photo = NULL,
         birthday_photo = NULL,
         birthday_caption = NULL,
         birthday_content_updated_at = NULL,
         password_hash = '!account-deleted!',
         role = 'member',
         status = 'disabled'
     WHERE id = ? AND status = 'active'`,
    [id],
  );
  return true;
}

export async function anonymizeActiveUser(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const anonymized = await anonymizeUserWithConnection(connection, id);
    if (!anonymized) {
      await connection.rollback();
      return false;
    }
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
