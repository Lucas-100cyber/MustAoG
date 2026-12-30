import pool from "../db/pool.js";

export async function getCommunityOverview() {
  const [memberResult, departmentResult, cellResult, serviceResult] =
    await Promise.all([
      pool.execute(
        `SELECT COUNT(*) AS memberCount
         FROM users
         WHERE status = 'active'`,
      ),
      pool.execute(
        `SELECT departments.name AS name,
                COUNT(DISTINCT departments.user_id) AS memberCount
         FROM (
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
         ) departments
         GROUP BY departments.name
         ORDER BY memberCount DESC, departments.name ASC
         LIMIT 12`,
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
