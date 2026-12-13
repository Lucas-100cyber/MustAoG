import pool from "../db/pool.js";

export async function findActiveUserByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, ministry, password_hash, role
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
    passwordHash: row.password_hash,
    role: row.role,
  };
}

export async function findActiveUserById(id) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, phone, student_id, department, programme,
            year_of_study, cell_group, ministry, role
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
    role: row.role,
  };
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
      password_hash,
      role
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'member')`,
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

  values.push(id);
  await pool.execute(
    `UPDATE users SET ${assignments.join(", ")} WHERE id = ? AND status = 'active'`,
    values,
  );
  return findActiveUserById(id);
}
