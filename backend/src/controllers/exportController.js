import pool from "../db/pool.js";
import { roles } from "../constants/roles.js";

const managerRoles = new Set([
  roles.SECRETARY,
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
]);

const adminRoles = new Set([
  roles.CHURCH_ADMIN,
  roles.SUPERADMIN,
]);

function csvCell(value) {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(headers.map((header) => csvCell(row[header])).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

function sendCsv(response, filename, headers, rows) {
  response.setHeader("Content-Type", "text/csv; charset=utf-8");
  response.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return response.status(200).send(toCsv(headers, rows));
}

function requireRoles(request, response, allowed) {
  if (allowed.has(request.user.role)) return true;
  response.status(403).json({ error: "Administrative export access required." });
  return false;
}

function requireManager(request, response) {
  return requireRoles(request, response, managerRoles);
}

function requireAdmin(request, response) {
  return requireRoles(request, response, adminRoles);
}

export async function exportMembersCsv(request, response) {
  if (!requireAdmin(request, response)) return;
  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name AS fullName, u.email, u.phone, u.department,
            u.programme, u.year_of_study AS yearOfStudy, u.cell_group AS cellGroup,
            u.role, u.date_of_birth AS dateOfBirth, u.created_at AS createdAt,
            GROUP_CONCAT(DISTINCT ud.department ORDER BY ud.department SEPARATOR '; ') AS departments
     FROM users u
     LEFT JOIN user_departments ud ON ud.user_id = u.id
     WHERE u.status = 'active'
     GROUP BY u.id
     ORDER BY u.full_name ASC`,
  );
  return sendCsv(
    response,
    "mustag-members.csv",
    [
      "id",
      "fullName",
      "email",
      "phone",
      "departments",
      "department",
      "programme",
      "yearOfStudy",
      "cellGroup",
      "role",
      "dateOfBirth",
      "createdAt",
    ],
    rows,
  );
}

export async function exportServicesCsv(request, response) {
  if (!requireManager(request, response)) return;
  const [rows] = await pool.execute(
    `SELECT l.service_id AS serviceId, l.semester, l.title,
            DATE_FORMAT(l.service_date, '%Y-%m-%d') AS serviceDate,
            l.service_time AS serviceTime, l.location, l.status,
            (SELECT COUNT(*) FROM member_service_attendance a
             WHERE CAST(a.service_id AS UNSIGNED) = l.service_id) AS attendanceCount
     FROM service_semester_logs l
     ORDER BY l.semester DESC, l.service_date DESC, l.service_id DESC`,
  );
  return sendCsv(
    response,
    "mustag-services.csv",
    [
      "serviceId",
      "semester",
      "title",
      "serviceDate",
      "serviceTime",
      "location",
      "status",
      "attendanceCount",
    ],
    rows,
  );
}

export async function exportAttendanceCsv(request, response) {
  if (!requireManager(request, response)) return;
  const [rows] = await pool.execute(
    `SELECT a.id, a.service_id AS serviceId, l.title AS serviceTitle,
            l.semester, DATE_FORMAT(l.service_date, '%Y-%m-%d') AS serviceDate,
            u.full_name AS memberName, u.email, a.checked_in_at AS checkedInAt
     FROM member_service_attendance a
     JOIN users u ON u.id = a.user_id
     LEFT JOIN service_semester_logs l
       ON l.service_id = CAST(a.service_id AS UNSIGNED)
     ORDER BY a.checked_in_at DESC, a.id DESC`,
  );
  return sendCsv(
    response,
    "mustag-attendance.csv",
    [
      "id",
      "serviceId",
      "serviceTitle",
      "semester",
      "serviceDate",
      "memberName",
      "email",
      "checkedInAt",
    ],
    rows,
  );
}

export async function exportRegistrationsCsv(request, response) {
  if (!requireAdmin(request, response)) return;
  const [rows] = await pool.execute(
    `SELECT r.service_id AS serviceId, l.title AS serviceTitle,
            r.activity_name AS activityName, r.convener_name AS convenerName,
            r.member_name AS memberName, r.member_email AS memberEmail,
            r.created_at AS registeredAt
     FROM service_registrations r
     LEFT JOIN service_semester_logs l
       ON l.service_id = CAST(r.service_id AS UNSIGNED)
     ORDER BY r.created_at DESC, r.id DESC`,
  );
  return sendCsv(
    response,
    "mustag-activity-registrations.csv",
    [
      "serviceId",
      "serviceTitle",
      "activityName",
      "convenerName",
      "memberName",
      "memberEmail",
      "registeredAt",
    ],
    rows,
  );
}

export async function exportContributionsCsv(request, response) {
  if (
    ![
      roles.CELL_ADMIN,
      roles.CHURCH_ADMIN,
      roles.SUPERADMIN,
    ].includes(request.user.role)
  ) {
    return response.status(403).json({ error: "Contribution export access required." });
  }
  const [rows] = await pool.execute(
    `SELECT c.id, c.cell_id AS cellId, cell.name AS cellName,
            c.user_id AS userId, u.full_name AS memberName,
            c.amount, c.note, c.created_at AS createdAt
     FROM cell_contributions c
     JOIN cells cell ON cell.id = c.cell_id
     JOIN users u ON u.id = c.user_id
     ORDER BY c.created_at DESC, c.id DESC`,
  );
  return sendCsv(
    response,
    "mustag-cell-contributions.csv",
    ["id", "cellId", "cellName", "userId", "memberName", "amount", "note", "createdAt"],
    rows,
  );
}

export async function exportMinutesCsv(request, response) {
  if (!requireManager(request, response)) return;
  const [rows] = await pool.execute(
    `SELECT id, created_by_role AS createdByRole,
            JSON_UNQUOTE(JSON_EXTRACT(payload, '$.category')) AS category,
            JSON_UNQUOTE(JSON_EXTRACT(payload, '$.title')) AS title,
            JSON_UNQUOTE(JSON_EXTRACT(payload, '$.date')) AS recordDate,
            JSON_UNQUOTE(JSON_EXTRACT(payload, '$.body')) AS body,
            JSON_UNQUOTE(JSON_EXTRACT(payload, '$.attendees')) AS attendees,
            JSON_UNQUOTE(JSON_EXTRACT(payload, '$.actionItems')) AS actionItems,
            created_at AS createdAt
     FROM role_records
     WHERE section = 'profile' AND scope = 'shared'
     ORDER BY created_at DESC, id DESC`,
  );
  return sendCsv(
    response,
    "mustag-secretary-records.csv",
    [
      "id",
      "createdByRole",
      "category",
      "title",
      "recordDate",
      "body",
      "attendees",
      "actionItems",
      "createdAt",
    ],
    rows,
  );
}

export async function exportActivityCsv(request, response) {
  if (!requireAdmin(request, response)) return;
  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name AS fullName, u.email, u.role,
            COALESCE(SUM(d.active_seconds), 0) AS activeSeconds,
            COUNT(DISTINCT d.activity_date) AS activeDays,
            COALESCE(s.xp, 0) AS learningXp,
            COALESCE(s.streak, 0) AS learningStreak
     FROM users u
     LEFT JOIN member_activity_days d ON d.user_id = u.id
     LEFT JOIN member_learning_stats s ON s.user_id = u.id
     WHERE u.status = 'active'
     GROUP BY u.id, s.xp, s.streak
     ORDER BY u.full_name ASC`,
  );
  return sendCsv(
    response,
    "mustag-member-activity.csv",
    [
      "id",
      "fullName",
      "email",
      "role",
      "activeSeconds",
      "activeDays",
      "learningXp",
      "learningStreak",
    ],
    rows,
  );
}

export async function exportLeadershipCsv(request, response) {
  if (![roles.CHURCH_ADMIN, roles.SUPERADMIN].includes(request.user.role)) {
    return response.status(403).json({ error: "Leadership export access required." });
  }
  const [rows] = await pool.execute(
    `SELECT h.id, h.member_name AS memberName, h.member_email AS memberEmail,
            h.changed_by_name AS changedByName, h.previous_role AS previousRole,
            h.new_role AS newRole, h.action, h.cell_name AS cellName,
            h.created_at AS createdAt
     FROM church_leadership_history h
     ORDER BY h.created_at DESC, h.id DESC`,
  );
  return sendCsv(
    response,
    "mustag-leadership-history.csv",
    [
      "id",
      "memberName",
      "memberEmail",
      "changedByName",
      "previousRole",
      "newRole",
      "action",
      "cellName",
      "createdAt",
    ],
    rows,
  );
}

export async function exportMyData(request, response) {
  const [users] = await pool.execute(
    `SELECT id, full_name AS fullName, email, phone, student_id AS studentId,
            department, programme, year_of_study AS yearOfStudy,
            cell_group AS cellGroup, date_of_birth AS dateOfBirth,
            role, created_at AS createdAt
     FROM users WHERE id = ? LIMIT 1`,
    [request.user.id],
  );
  const user = users[0];
  if (!user) return response.status(404).json({ error: "Account not found." });
  const [departments] = await pool.execute(
    "SELECT department FROM user_departments WHERE user_id = ? ORDER BY department",
    [request.user.id],
  );
  const [personal] = await pool.execute(
    "SELECT kind, data, updated_at AS updatedAt FROM member_personal_records WHERE user_id = ?",
    [request.user.id],
  );
  const [learning] = await pool.execute(
    "SELECT xp, streak, best_streak AS bestStreak, updated_at AS updatedAt FROM member_learning_stats WHERE user_id = ?",
    [request.user.id],
  );
  const [gameStats] = await pool.execute(
    `SELECT game_key AS gameKey, xp, streak, best_streak AS bestStreak, plays,
            updated_at AS updatedAt
     FROM member_learning_game_stats WHERE user_id = ? ORDER BY game_key`,
    [request.user.id],
  );
  const [attendance] = await pool.execute(
    `SELECT a.service_id AS serviceId, l.title AS serviceTitle,
            DATE_FORMAT(l.service_date, '%Y-%m-%d') AS serviceDate,
            a.checked_in_at AS checkedInAt
     FROM member_service_attendance a
     LEFT JOIN service_semester_logs l
       ON l.service_id = CAST(a.service_id AS UNSIGNED)
     WHERE a.user_id = ? ORDER BY a.checked_in_at DESC`,
    [request.user.id],
  );
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader(
    "Content-Disposition",
    'attachment; filename="mustag-account-export.json"',
  );
  return response.status(200).send(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile: {
          ...user,
          id: String(user.id),
          departments: departments.map((row) => row.department),
        },
        personalRecords: Object.fromEntries(
          personal.map((row) => [
            row.kind,
            {
              data: typeof row.data === "string" ? JSON.parse(row.data) : row.data,
              updatedAt: row.updatedAt,
            },
          ]),
        ),
        learning: learning[0] || null,
        learningGames: gameStats,
        attendance,
      },
      null,
      2,
    ),
  );
}
