import pool from "../db/pool.js";

export async function listAcademicSemesters() {
  const [rows] = await pool.execute(
    `SELECT id, name, starts_at, ends_at, academic_year, is_active,
            created_at, updated_at
     FROM academic_semesters
     WHERE is_active = TRUE
     ORDER BY starts_at DESC, id DESC
     LIMIT 1`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    academicYear: row.academic_year,
    isActive: Number(row.is_active) > 0,
  }));
}

export async function getActiveAcademicSemester() {
  const [rows] = await pool.execute(
    `SELECT id, name, starts_at, ends_at, academic_year
     FROM academic_semesters
     WHERE is_active = TRUE
     ORDER BY starts_at DESC, id DESC
     LIMIT 1`,
  );
  const row = rows[0];
  return row
    ? {
        id: String(row.id),
        name: row.name,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        academicYear: row.academic_year,
        isActive: true,
      }
    : null;
}

export async function createAcademicSemester(semester) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("DELETE FROM academic_semesters");
    const [result] = await connection.execute(
      `INSERT INTO academic_semesters
         (name, starts_at, ends_at, academic_year, is_active)
       VALUES (?, ?, ?, ?, TRUE)`,
      [
        semester.name,
        semester.startsAt,
        semester.endsAt,
        semester.academicYear,
      ],
    );
    await connection.commit();
    return {
      id: String(result.insertId),
      ...semester,
      isActive: true,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getCommunityOverview() {
  const [memberResult, departmentResult, cellResult, serviceResult] =
    await Promise.all([
      pool.execute(
        `SELECT COUNT(*) AS memberCount
         FROM users
         WHERE status = 'active'`,
      ),
      pool.execute(
        `SELECT names.name AS name,
                COUNT(DISTINCT members.user_id) AS memberCount
         FROM (
           SELECT name FROM departments
           UNION
           SELECT TRIM(ud.department) AS name
           FROM user_departments ud
           JOIN users u ON u.id = ud.user_id
           WHERE u.status = 'active' AND TRIM(ud.department) <> ''
           UNION
           SELECT TRIM(u.department) AS name
           FROM users u
           WHERE u.status = 'active'
             AND u.department IS NOT NULL
             AND TRIM(u.department) <> ''
         ) names
         LEFT JOIN (
           SELECT ud.user_id, TRIM(ud.department) AS name
           FROM user_departments ud
           JOIN users u ON u.id = ud.user_id
           WHERE u.status = 'active' AND TRIM(ud.department) <> ''
           UNION
           SELECT u.id AS user_id, TRIM(u.department) AS name
           FROM users u
           WHERE u.status = 'active'
             AND u.department IS NOT NULL
             AND TRIM(u.department) <> ''
             AND NOT EXISTS (
               SELECT 1
               FROM user_departments ud
               WHERE ud.user_id = u.id
                 AND ud.department = TRIM(u.department)
             )
         ) members ON members.name = names.name
         GROUP BY names.name
         ORDER BY memberCount DESC, names.name ASC`,
      ),
      pool.execute(
        `SELECT cell_group AS name, COUNT(*) AS memberCount
         FROM users
         WHERE status = 'active' AND cell_group IS NOT NULL AND cell_group <> ''
         GROUP BY cell_group
         ORDER BY memberCount DESC
         LIMIT 12`,
      ),
      pool.execute(
        `SELECT COUNT(*) AS serviceCount
         FROM role_records
         WHERE section = 'services'`,
      ),
    ]);
  const memberStats = memberResult[0];
  const departments = departmentResult[0];
  const cells = cellResult[0];
  const recentServices = serviceResult[0];

  return {
    memberCount: Number(memberStats[0]?.memberCount || 0),
    serviceCount: Number(recentServices[0]?.serviceCount || 0),
    departments: departments.map((item) => ({
      name: item.name,
      memberCount: Number(item.memberCount),
    })),
    cells: cells.map((item) => ({
      name: item.name,
      memberCount: Number(item.memberCount),
    })),
  };
}
