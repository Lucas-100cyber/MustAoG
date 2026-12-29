import pool from "../db/pool.js";
import { getDateParts } from "../services/birthdayDate.js";

export async function findActiveUserByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, ministry, date_of_birth, birthday_photo,
            birthday_caption, birthday_content_updated_at, password_hash, role
     FROM users
     WHERE email = ? AND status = 'active'
     LIMIT 1`,
    [email],
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    studentId: row.student_id,
    department: row.department,
    programme: row.programme,
    yearOfStudy: row.year_of_study,
    cellGroup: row.cell_group,
    ministry: row.ministry,
    dateOfBirth: row.date_of_birth,
    birthdayPhoto: row.birthday_photo,
    birthdayCaption: row.birthday_caption,
    birthdayContentUpdatedAt: row.birthday_content_updated_at,
    passwordHash: row.password_hash,
    role: row.role,
  };
}

export async function findActiveUserById(id) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, ministry, date_of_birth, birthday_photo,
            birthday_caption, birthday_content_updated_at, role
     FROM users
     WHERE id = ? AND status = 'active'
     LIMIT 1`,
    [id],
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    studentId: row.student_id,
    department: row.department,
    programme: row.programme,
    yearOfStudy: row.year_of_study,
    cellGroup: row.cell_group,
    ministry: row.ministry,
    dateOfBirth: row.date_of_birth,
    birthdayPhoto: row.birthday_photo,
    birthdayCaption: row.birthday_caption,
    birthdayContentUpdatedAt: row.birthday_content_updated_at,
    role: row.role,
  };
}

export async function listActiveUsers(search = "") {
  const term = search.trim();
  const [rows] = term
    ? await pool.execute(
        `SELECT id, full_name, email, phone, department, programme,
                year_of_study, cell_group, ministry, role
         FROM users
         WHERE status = 'active'
           AND (LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))
         ORDER BY full_name ASC
         LIMIT 100`,
        [`%${term}%`, `%${term}%`],
      )
    : await pool.execute(
        `SELECT id, full_name, email, phone, department, programme,
                year_of_study, cell_group, ministry, role
         FROM users
         WHERE status = 'active'
         ORDER BY full_name ASC
         LIMIT 100`,
      );
  return rows.map((row) => ({
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    department: row.department,
    programme: row.programme,
    yearOfStudy: row.year_of_study,
    cellGroup: row.cell_group,
    ministry: row.ministry,
    role: row.role,
  }));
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

  return rows.map((row) => ({
    id: String(row.id),
    fullName: row.full_name,
    email: row.email,
    department: row.department,
    cellGroup: row.cell_group,
    dateOfBirth: row.date_of_birth,
    birthdayPhoto: row.birthday_photo,
    birthdayCaption: row.birthday_caption,
  }));
}

export async function createUser(user) {
  const [result] = await pool.execute(
    `INSERT INTO users (
      full_name,
      email,
      phone,
      student_id,
      department,
      programme,
      year_of_study,
      cell_group,
      ministry,
      date_of_birth,
      birthday_photo,
      birthday_caption,
      password_hash,
      role
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'member')`,
    [
      user.fullName,
      user.email,
      user.phone,
      user.studentId,
      user.department,
      user.programme,
      user.yearOfStudy,
      user.cellGroup,
      user.ministry || null,
      user.dateOfBirth || null,
      user.birthdayPhoto || null,
      user.birthdayCaption || null,
      user.passwordHash,
    ],
  );

  return {
    id: String(result.insertId),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    studentId: user.studentId,
    department: user.department,
    programme: user.programme,
    yearOfStudy: user.yearOfStudy,
    cellGroup: user.cellGroup,
    ministry: user.ministry || null,
    dateOfBirth: user.dateOfBirth || null,
    birthdayPhoto: user.birthdayPhoto || null,
    birthdayCaption: user.birthdayCaption || null,
    role: "member",
  };
}

export async function updateActiveUser(id, updates) {
  const allowedFields = {
    fullName: ["full_name", "fullName"],
    email: ["email", "email"],
    phone: ["phone", "phone"],
    department: ["department", "department"],
    programme: ["programme", "programme"],
    yearOfStudy: ["year_of_study", "yearOfStudy"],
    cellGroup: ["cell_group", "cellGroup"],
    ministry: ["ministry", "ministry"],
    dateOfBirth: ["date_of_birth", "dateOfBirth"],
    birthdayPhoto: ["birthday_photo", "birthdayPhoto"],
    birthdayCaption: ["birthday_caption", "birthdayCaption"],
  };

  const assignments = [];
  const values = [];
  for (const [key, [column, outputKey]] of Object.entries(allowedFields)) {
    if (typeof updates[key] === "string") {
      assignments.push(`${column} = ?`);
      values.push(updates[key].trim() || null);
    }
  }
  if (assignments.length === 0) return findActiveUserById(id);
  if (
    typeof updates.birthdayPhoto === "string" ||
    typeof updates.birthdayCaption === "string"
  ) {
    assignments.push("birthday_content_updated_at = CURRENT_TIMESTAMP");
  }

  values.push(id);
  await pool.execute(
    `UPDATE users SET ${assignments.join(", ")} WHERE id = ? AND status = 'active'`,
    values,
  );
  return findActiveUserById(id);
}
