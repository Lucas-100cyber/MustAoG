import assert from "node:assert/strict";
import { after, test } from "node:test";
import pool from "../src/db/pool.js";
import {
  archiveRecordById,
  createRecord,
  listArchivedRecords,
  listRecords,
  listServiceSemesterLogs,
  purgeArchivedRecordById,
} from "../src/models/recordRepository.js";
import { addDays, dateKey, getDateParts } from "../src/services/birthdayDate.js";
import {
  isServiceCheckInOpen,
  shouldArchiveService,
} from "../src/services/recordLifecycle.js";

after(async () => {
  await pool.end();
});

test("service check-in opens on the event date and closes after five days", () => {
  const now = new Date("2026-07-14T12:00:00Z");
  const today = getDateParts(now);
  const eventDate = dateKey(today);
  const finalCheckInDate = addDays(today, 5);
  const afterWindowDate = addDays(today, 6);
  const beforeWindowDate = addDays(today, -6);
  const finalCheckInTime = new Date(
    Date.UTC(finalCheckInDate.year, finalCheckInDate.month - 1, finalCheckInDate.day, 12),
  );
  const afterWindowTime = new Date(
    Date.UTC(afterWindowDate.year, afterWindowDate.month - 1, afterWindowDate.day, 12),
  );

  assert.equal(isServiceCheckInOpen(eventDate, now), true);
  assert.equal(isServiceCheckInOpen(eventDate, finalCheckInTime), true);
  assert.equal(isServiceCheckInOpen(eventDate, afterWindowTime), false);
  assert.equal(
    isServiceCheckInOpen(dateKey(addDays(today, -1)), now),
    true,
  );
  assert.equal(
    isServiceCheckInOpen(dateKey(beforeWindowDate), now),
    false,
  );
  assert.equal(shouldArchiveService(eventDate, now), false);
  assert.equal(
    shouldArchiveService(dateKey(addDays(today, -1)), now),
    true,
  );
});

test("expired services and announcements move to archive while semester logs persist", async () => {
  const now = new Date();
  const today = getDateParts(now);
  const todayDate = dateKey(today);
  const yesterdayDate = dateKey(addDays(today, -1));
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const semester = `Archive Test ${suffix}`.slice(0, 80);
  const todayService = await createRecord("services", "church-admin", {
    title: "Not archived yet",
    date: todayDate,
    semester,
  });
  const pastService = await createRecord("services", "church-admin", {
    title: "Archived service",
    date: yesterdayDate,
    semester,
  });
  const announcement = await createRecord("announcements", "secretary", {
    title: "Archived update",
    body: "This update is older than a day.",
  });

  try {
    await pool.execute(
      `UPDATE role_records
       SET created_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY)
       WHERE id = ? AND section = 'announcements'`,
      [announcement.id],
    );

    assert.equal(await archiveRecordById("services", todayService.id, now), false);
    assert.equal(await archiveRecordById("services", pastService.id, now), true);
    assert.equal(await archiveRecordById("announcements", announcement.id, now), true);

    const activeServices = await listRecords("services", "member");
    assert.equal(activeServices.some(({ id }) => id === pastService.id), false);
    const archivedServices = await listArchivedRecords("services");
    const archivedService = archivedServices.find(({ id }) => id === pastService.id);
    assert.equal(archivedService.title, "Archived service");
    assert.equal(archivedService.semester, semester);

    const logs = await listServiceSemesterLogs(semester);
    const serviceLog = logs.find(({ id }) => id === pastService.id);
    assert.equal(serviceLog.status, "archived");
    assert.equal(serviceLog.title, "Archived service");

    const [archiveRows] = await pool.execute(
      `SELECT id, purge_at = DATE_ADD(archived_at, INTERVAL 1 MONTH) AS monthly_purge
       FROM record_archive_items
       WHERE section = 'services' AND record_id = ?`,
      [pastService.id],
    );
    assert.equal(Number(archiveRows[0].monthly_purge), 1);
    await pool.execute(
      `UPDATE record_archive_items
       SET purge_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 SECOND)
       WHERE id = ?`,
      [archiveRows[0].id],
    );
    assert.equal(await purgeArchivedRecordById(archiveRows[0].id), true);

    const remainingLogs = await listServiceSemesterLogs(semester);
    assert.equal(
      remainingLogs.find(({ id }) => id === pastService.id).status,
      "expired",
    );
  } finally {
    await pool.execute(
      "DELETE FROM record_archive_items WHERE record_id IN (?, ?) AND section IN ('services', 'announcements')",
      [todayService.id, pastService.id],
    );
    await pool.execute(
      "DELETE FROM record_archive_items WHERE record_id = ? AND section = 'announcements'",
      [announcement.id],
    );
    await pool.execute(
      "DELETE FROM service_semester_logs WHERE service_id IN (?, ?)",
      [todayService.id, pastService.id],
    );
    await pool.execute(
      "DELETE FROM role_records WHERE id IN (?, ?, ?)",
      [todayService.id, pastService.id, announcement.id],
    );
  }
});
