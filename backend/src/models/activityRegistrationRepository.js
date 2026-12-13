import pool from "../db/pool.js";

export async function createActivityRegistration(registration) {
  await pool.execute(
    `INSERT INTO service_registrations (
      service_id, activity_name, convener_id, convener_name,
      member_id, member_name, member_email
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      registration.serviceId,
      registration.activityName,
      registration.convenerId,
      registration.convenerName,
      registration.memberId,
      registration.memberName,
      registration.memberEmail,
    ],
  );
  return listMemberActivityRegistrations(registration.memberId, registration.serviceId);
}

export async function deleteActivityRegistration(serviceId, memberId) {
  const [result] = await pool.execute(
    "DELETE FROM service_registrations WHERE service_id = ? AND member_id = ?",
    [serviceId, memberId],
  );
  return result.affectedRows > 0;
}

export async function listConvenerActivityRegistrations(convenerId) {
  const [rows] = await pool.execute(
    `SELECT id, service_id, activity_name, convener_id, convener_name,
            member_id, member_name, member_email, created_at
     FROM service_registrations
     WHERE convener_id = ?
     ORDER BY created_at ASC, id ASC`,
    [convenerId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    serviceId: row.service_id,
    activityName: row.activity_name,
    convenerId: row.convener_id,
    convenerName: row.convener_name,
    memberId: row.member_id,
    memberName: row.member_name,
    memberEmail: row.member_email,
    createdAt: row.created_at,
  }));
}

export async function listMemberActivityRegistrations(memberId, serviceId) {
  const [rows] = await pool.execute(
    `SELECT id, service_id, activity_name, convener_id, convener_name,
            member_id, member_name, member_email, created_at
     FROM service_registrations
     WHERE member_id = ? AND (? = '' OR service_id = ?)
     ORDER BY created_at ASC, id ASC`,
    [memberId, serviceId || "", serviceId || ""],
  );
  return rows.map((row) => ({
    id: String(row.id),
    serviceId: row.service_id,
    activityName: row.activity_name,
    convenerId: row.convener_id,
    convenerName: row.convener_name,
    memberId: row.member_id,
    memberName: row.member_name,
    memberEmail: row.member_email,
    createdAt: row.created_at,
  }));
}
