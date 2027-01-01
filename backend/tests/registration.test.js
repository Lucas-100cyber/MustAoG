import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

after(async () => {
  await pool.end();
});

test("registration validates required information before writing", async () => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({ fullName: "Test User" });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, "Please correct the registration details.");
  assert.ok(response.body.fields.email);
});

test("registration creates a member with only the minimum account details", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `registration-${suffix}@example.test`;
  const password = "SafeTestPassword123!";

  try {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        fullName: "Registration Test",
        email,
        password,
        role: "superadmin",
      });

    assert.equal(response.status, 201);
    assert.equal(typeof response.body.data.token, "string");
    assert.ok(response.body.data.token.length > 20);
    assert.match(String(response.headers["set-cookie"]), /must_aog_session=/);
    assert.equal(response.body.data.email, email);
    assert.equal(response.body.data.role, "member");
    assert.equal(response.body.data.phone, null);
    assert.equal(response.body.data.studentId, null);
    assert.equal(response.body.data.cellGroup, null);
    assert.equal("ministry" in response.body.data, false);
    assert.equal("password" in response.body.data, false);
    assert.equal("passwordHash" in response.body.data, false);

    const [rows] = await pool.execute(
      "SELECT password_hash, role, phone, student_id FROM users WHERE email = ?",
      [email],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].role, "member");
    assert.equal(rows[0].phone, null);
    assert.equal(rows[0].student_id, null);
    assert.notEqual(rows[0].password_hash, password);
    assert.equal(await bcrypt.compare(password, rows[0].password_hash), true);
  } finally {
    await pool.execute("DELETE FROM users WHERE email = ?", [email]);
  }
});

test("registration rejects duplicate email addresses", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `registration-duplicate-${suffix}@example.test`;
  const user = {
    fullName: "Registration Duplicate Test",
    email,
    password: "SafeTestPassword123!",
  };

  try {
    const first = await request(app).post("/api/v1/auth/register").send(user);
    assert.equal(first.status, 201);

    const duplicate = await request(app)
      .post("/api/v1/auth/register")
      .send(user);
    assert.equal(duplicate.status, 409);
  } finally {
    await pool.execute("DELETE FROM users WHERE email = ?", [email]);
  }
});
