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
        `SELECT department AS name, COUNT(*) AS memberCount
         FROM users
         WHERE status = 'active' AND department IS NOT NULL AND department <> ''
         GROUP BY department
         ORDER BY memberCount DESC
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
