import pool from "../db/pool.js";

export async function upsertLiveServiceAudit(liveService) {
  const [participantStats] = await pool.execute(
    `SELECT
       COUNT(*) AS participant_count,
       COUNT(DISTINCT user_id) AS unique_participant_count
     FROM live_service_participants
     WHERE live_service_id = ?`,
    [liveService.id],
  );
  const [participants] = await pool.execute(
    `SELECT u.id, u.full_name, p.joined_at, p.left_at
     FROM live_service_participants p
     JOIN users u ON u.id = p.user_id
     WHERE p.live_service_id = ?
     ORDER BY p.joined_at ASC`,
    [liveService.id],
  );
  const payload = {
    facilitator: {
      id: liveService.facilitatorId,
      name: liveService.facilitatorName,
    },
    participants: participants.map((participant) => ({
      id: String(participant.id),
      name: participant.full_name,
      joinedAt: participant.joined_at,
      leftAt: participant.left_at,
    })),
    schedule: {
      scheduledFor: liveService.scheduledFor,
      startedAt: liveService.startedAt,
      endedAt: liveService.endedAt,
    },
  };
  await pool.execute(
    `INSERT INTO live_service_audit (
       live_service_id, service_record_id, title, facilitator_id,
       facilitator_name, scheduled_for, started_at, ended_at, status,
       participant_count, unique_participant_count, audit_payload
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       service_record_id = VALUES(service_record_id),
       title = VALUES(title),
       facilitator_id = VALUES(facilitator_id),
       facilitator_name = VALUES(facilitator_name),
       scheduled_for = VALUES(scheduled_for),
       started_at = VALUES(started_at),
       ended_at = VALUES(ended_at),
       status = VALUES(status),
       participant_count = VALUES(participant_count),
       unique_participant_count = VALUES(unique_participant_count),
       audit_payload = VALUES(audit_payload)`,
    [
      liveService.id,
      liveService.serviceRecordId,
      liveService.title,
      liveService.facilitatorId,
      liveService.facilitatorName,
      liveService.scheduledFor,
      liveService.startedAt,
      liveService.endedAt,
      liveService.status,
      Number(participantStats[0]?.participant_count || 0),
      Number(participantStats[0]?.unique_participant_count || 0),
      JSON.stringify(payload),
    ],
  );
}

export async function listLiveServiceAudits(limit = 100) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const [rows] = await pool.query(
    `SELECT id, live_service_id, service_record_id, title,
            facilitator_id, facilitator_name, scheduled_for, started_at,
            ended_at, status, participant_count,
            unique_participant_count, audit_payload, created_at, updated_at
     FROM live_service_audit
     ORDER BY COALESCE(ended_at, scheduled_for, created_at) DESC
     LIMIT ${safeLimit}`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    liveServiceId: row.live_service_id ? String(row.live_service_id) : null,
    serviceRecordId: row.service_record_id ? String(row.service_record_id) : null,
    title: row.title,
    facilitatorId: row.facilitator_id ? String(row.facilitator_id) : null,
    facilitatorName: row.facilitator_name,
    scheduledFor: row.scheduled_for,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    status: row.status,
    participantCount: Number(row.participant_count),
    uniqueParticipantCount: Number(row.unique_participant_count),
    payload:
      typeof row.audit_payload === "string"
        ? JSON.parse(row.audit_payload)
        : row.audit_payload,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
