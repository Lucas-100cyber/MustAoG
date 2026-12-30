import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";
import { dateKey, getDateParts } from "../src/services/birthdayDate.js";

after(async () => {
  await pool.end();
});

test("activity metrics accrue active days, streak, attendance, and XP", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `activity-${suffix}@example.test`;
  const password = "TestActivityPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [user] = await pool.execute(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES (?, ?, ?, 'member')`,
    ["Activity Test", email, passwordHash],
  );
  const [service] = await pool.execute(
    `INSERT INTO role_records (section, created_by_role, payload)
     VALUES ('services', 'church-admin', ?)`,
    [
      JSON.stringify({
        title: "Activity Test Service",
        date: dateKey(getDateParts()),
        semester: "Activity Test Semester",
      }),
    ],
  );

  try {
    const agent = request.agent(app);
    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email, password });
    assert.equal(login.status, 200);

    const heartbeat = await agent
      .post("/api/v1/member-activity/heartbeat")
      .send({});
    assert.equal(heartbeat.status, 200);
    assert.equal(heartbeat.body.data.activeDays, 1);
    assert.equal(heartbeat.body.data.streak, 1);
    assert.equal(heartbeat.body.data.xp, 10);

    const checkIn = await agent.post(
      `/api/v1/member-activity/attendance/${service.insertId}`,
    );
    assert.equal(checkIn.status, 201);
    assert.equal(checkIn.body.data.stats.xp, 15);

    const duplicateCheckIn = await agent.post(
      `/api/v1/member-activity/attendance/${service.insertId}`,
    );
    assert.equal(duplicateCheckIn.status, 200);
    assert.equal(duplicateCheckIn.body.data.stats.xp, 15);

    const attendanceList = await agent.get(
      `/api/v1/member-activity/attendance?serviceIds=${service.insertId}`,
    );
    assert.deepEqual(attendanceList.body.data, [String(service.insertId)]);

    await pool.execute(
      `INSERT INTO service_comments (service_id, user_id, member_name, body)
       VALUES (?, ?, ?, ?)`,
      [String(service.insertId), String(user.insertId), "Activity Test", "Good service."],
    );
    const updatedStats = await agent.get("/api/v1/member-activity/stats");
    assert.equal(updatedStats.body.data.xp, 17);
  } finally {
    await pool.execute(
      "DELETE FROM service_comments WHERE service_id = ? AND user_id = ?",
      [String(service.insertId), String(user.insertId)],
    );
    await pool.execute("DELETE FROM users WHERE id = ?", [user.insertId]);
    await pool.execute("DELETE FROM role_records WHERE id = ?", [service.insertId]);
  }
});
