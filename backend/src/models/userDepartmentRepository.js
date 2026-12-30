import pool from "../db/pool.js";

export function normalizeDepartmentList(values) {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const departments = [];
  for (const value of values) {
    const name = typeof value === "string" ? value.trim() : "";
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    departments.push(name);
  }
  return departments;
}

export async function listDepartmentsByUserIds(userIds, executor = pool) {
  const ids = [
    ...new Set(
      (Array.isArray(userIds) ? userIds : [])
        .map((id) => String(id ?? "").trim())
        .filter(Boolean),
    ),
  ];
  const departmentsByUser = new Map();
  if (ids.length === 0) return departmentsByUser;

  const placeholders = ids.map(() => "?").join(", ");
  const [rows] = await executor.execute(
    `SELECT user_id, department, 0 AS legacy
     FROM user_departments
     WHERE user_id IN (${placeholders})
     UNION ALL
     SELECT id AS user_id, TRIM(department) AS department, 1 AS legacy
     FROM users
     WHERE id IN (${placeholders})
       AND department IS NOT NULL
       AND TRIM(department) <> ''
       AND NOT EXISTS (
         SELECT 1
         FROM user_departments ud
         WHERE ud.user_id = users.id
           AND ud.department = TRIM(users.department)
       )
     ORDER BY legacy ASC, department ASC`,
    [...ids, ...ids],
  );

  for (const row of rows) {
    const userId = String(row.user_id);
    const name = typeof row.department === "string" ? row.department.trim() : "";
    if (!name) continue;
    if (!departmentsByUser.has(userId)) departmentsByUser.set(userId, []);
    const list = departmentsByUser.get(userId);
    if (!list.some((item) => item.toLowerCase() === name.toLowerCase())) {
      list.push(name);
    }
  }
  return departmentsByUser;
}

export async function listDepartmentsForUser(userId, executor = pool) {
  const departmentsByUser = await listDepartmentsByUserIds([userId], executor);
  return departmentsByUser.get(String(userId)) || [];
}

export async function replaceUserDepartments(
  connection,
  userId,
  departments,
) {
  const normalized = normalizeDepartmentList(departments);
  await connection.execute(
    "DELETE FROM user_departments WHERE user_id = ?",
    [userId],
  );
  for (const department of normalized) {
    await connection.execute(
      `INSERT INTO user_departments (user_id, department)
       VALUES (?, ?)`,
      [userId, department],
    );
  }
  await connection.execute(
    "UPDATE users SET department = ? WHERE id = ? AND status = 'active'",
    [normalized[0] || null, userId],
  );
  return normalized;
}
