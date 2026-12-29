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

test("registration stores a member with a password hash and returns no secrets", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `registration-${suffix}@example.test`;
  const studentId = `TEST-${suffix}`.slice(0, 64);
  const password = "SafeTestPassword123!";

  try {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        fullName: "Registration Test",
        email,
        phone: "+265 999 111 222",
        studentId,
        department: "Media Team",
        programme: "Computer Science",
        yearOfStudy: "Third Year",
        cellGroup: "Philadelphia",
        ministry: "Media",
        dateOfBirth: "2002-06-15",
        password,
        confirmPassword: password,
        role: "superadmin",
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.data.email, email);
    assert.equal(response.body.data.role, "member");
    assert.equal(response.body.data.dateOfBirth, "2002-06-15");
    assert.equal("password" in response.body.data, false);
    assert.equal("passwordHash" in response.body.data, false);

    const [rows] = await pool.execute(
      "SELECT password_hash, role, date_of_birth FROM users WHERE email = ?",
      [email],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].role, "member");
    assert.equal(rows[0].date_of_birth, "2002-06-15");
    assert.notEqual(rows[0].password_hash, password);
    assert.equal(await bcrypt.compare(password, rows[0].password_hash), true);
  } finally {
    await pool.execute("DELETE FROM users WHERE email = ?", [email]);
  }
});

test("registration rejects duplicate email or student ID", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `registration-duplicate-${suffix}@example.test`;
  const studentId = `DUP-${suffix}`.slice(0, 64);
  const user = {
    fullName: "Registration Duplicate Test",
    email,
    phone: "0999111222",
    studentId,
    department: "Media Team",
    programme: "Computer Science",
    yearOfStudy: "Third Year",
    cellGroup: "Philadelphia",
    ministry: "",
    dateOfBirth: "2001-04-20",
    password: "SafeTestPassword123!",
    confirmPassword: "SafeTestPassword123!",
  };

  try {
    const first = await request(app).post("/api/v1/auth/register").send(user);
    assert.equal(first.status, 201);

    const duplicate = await request(app)
      .post("/api/v1/auth/register")
      .send(user);
    assert.equal(duplicate.status, 409);
  } finally {
    await pool.execute(
      "DELETE FROM users WHERE email = ? OR student_id = ?",
      [email, studentId],
    );
  }
});
