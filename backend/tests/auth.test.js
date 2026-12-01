import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

after(async () => {
  await pool.end();
});

test("login fetches the stored account role and establishes an HTTP-only session", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `login-${suffix}@example.test`;
  const password = "TestLoginPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [insert] = await pool.execute(
    `INSERT INTO users (
      full_name, email, phone, student_id, department, programme,
      year_of_study, cell_group, password_hash, role
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "Login Test",
      email,
      "0999000000",
      `LOGIN-${suffix}`.slice(0, 64),
      "Media Team",
      "Computer Science",
      "Third Year",
      "Philadelphia",
      passwordHash,
      "secretary",
    ],
  );

  let createdRecordId;
  try {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/v1/auth/login")
      .send({ email, password, role: "member" });

    assert.equal(response.status, 200);
    assert.equal(response.body.data.role, "secretary");
    assert.equal("passwordHash" in response.body.data, false);
    assert.match(response.headers["set-cookie"][0], /HttpOnly/i);

    const currentUser = await agent.get("/api/v1/auth/me");
    assert.equal(currentUser.status, 200);
    assert.equal(currentUser.body.data.role, "secretary");

    const deniedRolePageData = await agent
      .post("/api/v1/records/announcements")
      .send({ payload: { title: "Trusted role", body: "Role from session" } });
    assert.equal(deniedRolePageData.status, 201);
    assert.equal(deniedRolePageData.body.data.submittedBy, "secretary");
    createdRecordId = deniedRolePageData.body.data.id;

    const loggedOut = await agent.post("/api/v1/auth/logout");
    assert.equal(loggedOut.status, 204);
    const afterLogout = await agent.get("/api/v1/auth/me");
    assert.equal(afterLogout.status, 401);
  } finally {
    if (createdRecordId) {
      await pool.execute("DELETE FROM role_records WHERE id = ?", [createdRecordId]);
    }
    await pool.execute("DELETE FROM users WHERE id = ?", [insert.insertId]);
  }
});

test("login rejects an invalid password", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: "not-a-user@example.test", password: "wrong-password" });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { error: "Invalid email or password." });
});
