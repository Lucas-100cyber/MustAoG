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
      .send({ email, password, role: "member", rememberMe: false });

    assert.equal(response.status, 200);
    assert.equal(response.body.data.role, "secretary");
    assert.equal("ministry" in response.body.data, false);
    assert.equal(response.body.data.profilePhoto, null);
    assert.equal("passwordHash" in response.body.data, false);
    assert.equal(typeof response.body.data.token, "string");
    assert.match(response.headers["set-cookie"][0], /HttpOnly/i);
    assert.doesNotMatch(response.headers["set-cookie"][0], /(?:Max-Age|Expires)=/i);

    const currentUser = await agent.get("/api/v1/auth/me");
    assert.equal(currentUser.status, 200);
    assert.equal(currentUser.body.data.role, "secretary");
    assert.equal("ministry" in currentUser.body.data, false);

    const tokenCurrentUser = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${response.body.data.token}`);
    assert.equal(tokenCurrentUser.status, 200);
    assert.equal(tokenCurrentUser.body.data.role, "secretary");

    const updatedProfile = await agent.patch("/api/v1/auth/me").send({
      phone: "0999123456",
      studentId: `UPDATED-${suffix}`.slice(0, 64),
      department: "Media Team",
      programme: "Computer Science",
      yearOfStudy: "Fourth Year",
      cellGroup: "",
    });
    assert.equal(updatedProfile.status, 200);
    assert.equal(updatedProfile.body.data.phone, "0999123456");
    assert.equal(updatedProfile.body.data.studentId, `UPDATED-${suffix}`.slice(0, 64));
    assert.equal(updatedProfile.body.data.cellGroup, null);

    const clearedOptionalProfileField = await agent
      .patch("/api/v1/auth/me")
      .send({ studentId: "" });
    assert.equal(clearedOptionalProfileField.status, 200);
    assert.equal(clearedOptionalProfileField.body.data.studentId, null);

    const savedProfilePhoto = await agent
      .patch("/api/v1/auth/me")
      .send({ profilePhoto: "avatar:ocean" });
    assert.equal(savedProfilePhoto.status, 200);
    assert.equal(savedProfilePhoto.body.data.profilePhoto, "avatar:ocean");
    const reloadedProfile = await agent.get("/api/v1/auth/me");
    assert.equal(reloadedProfile.body.data.profilePhoto, "avatar:ocean");

    const savedUploadedPhoto = await agent
      .patch("/api/v1/auth/me")
      .send({ profilePhoto: "data:image/jpeg;base64,SGVsbG8=" });
    assert.equal(savedUploadedPhoto.status, 200);
    const reloadedUploadedPhoto = await agent.get("/api/v1/auth/me");
    assert.equal(
      reloadedUploadedPhoto.body.data.profilePhoto,
      "data:image/jpeg;base64,SGVsbG8=",
    );

    const invalidProfilePhoto = await agent
      .patch("/api/v1/auth/me")
      .send({ profilePhoto: "https://example.test/photo.png" });
    assert.equal(invalidProfilePhoto.status, 400);

    const removedProfilePhoto = await agent
      .patch("/api/v1/auth/me")
      .send({ profilePhoto: "" });
    assert.equal(removedProfilePhoto.status, 200);
    assert.equal(removedProfilePhoto.body.data.profilePhoto, null);

    const updatedBirthday = await agent
      .patch("/api/v1/auth/me")
      .send({ dateOfBirth: "2001-09-10" });
    assert.equal(updatedBirthday.status, 200);
    assert.equal(updatedBirthday.body.data.dateOfBirth, "2001-09-10");

    const remembered = await agent
      .post("/api/v1/auth/login")
      .set("X-App-Platform", "android")
      .send({ email, password, rememberMe: true });
    assert.equal(remembered.status, 200);
    assert.equal(typeof remembered.body.data.token, "string");
    assert.equal(remembered.headers["set-cookie"], undefined);

    const rememberedWebsite = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password, rememberMe: true });
    assert.equal(rememberedWebsite.status, 200);
    assert.match(
      rememberedWebsite.headers["set-cookie"][0],
      /(?:Max-Age)=31536000/i,
    );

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

test("profile updates reject a student ID already in use", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `profile-duplicate-${suffix}@example.test`;
  const conflictingStudentId = `TAKEN-${suffix}`.slice(0, 64);
  const password = "TestProfilePassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [user] = await pool.execute(
    `INSERT INTO users (
      full_name, email, password_hash, role
    ) VALUES (?, ?, ?, 'member')`,
    ["Profile Update Test", email, passwordHash],
  );
  const [conflict] = await pool.execute(
    `INSERT INTO users (
      full_name, email, student_id, password_hash, role
    ) VALUES (?, ?, ?, ?, 'member')`,
    ["Conflicting Student", `conflict-${suffix}@example.test`, conflictingStudentId, passwordHash],
  );

  try {
    const agent = request.agent(app);
    const login = await agent.post("/api/v1/auth/login").send({ email, password });
    assert.equal(login.status, 200);

    const response = await agent
      .patch("/api/v1/auth/me")
      .send({ studentId: conflictingStudentId });
    assert.equal(response.status, 409);
    assert.match(response.body.error, /student ID is already associated/i);
  } finally {
    await pool.execute("DELETE FROM users WHERE id IN (?, ?)", [user.insertId, conflict.insertId]);
  }
});

test("profile updates save zero, one, or many departments", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `departments-${suffix}@example.test`;
  const password = "DepartmentPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [user] = await pool.execute(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES (?, ?, ?, 'member')`,
    ["Department Test", email, passwordHash],
  );
  const userId = String(user.insertId);

  try {
    const agent = request.agent(app);
    assert.equal(
      (await agent.post("/api/v1/auth/login").send({ email, password })).status,
      200,
    );

    const saved = await agent.patch("/api/v1/auth/me").send({
      departments: ["Ushering", "Media Team"],
    });
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body.data.departments, ["Media Team", "Ushering"]);
    assert.equal(saved.body.data.department, "Media Team");

    const [memberships] = await pool.execute(
      `SELECT department FROM user_departments
       WHERE user_id = ? ORDER BY department ASC`,
      [userId],
    );
    assert.deepEqual(
      memberships.map((row) => row.department),
      ["Media Team", "Ushering"],
    );

    const legacyUpdate = await agent
      .patch("/api/v1/auth/me")
      .send({ department: "Evangelism" });
    assert.equal(legacyUpdate.status, 200);
    assert.deepEqual(legacyUpdate.body.data.departments, ["Evangelism"]);
    assert.equal(legacyUpdate.body.data.department, "Evangelism");

    const cleared = await agent.patch("/api/v1/auth/me").send({
      departments: [],
    });
    assert.equal(cleared.status, 200);
    assert.deepEqual(cleared.body.data.departments, []);
    assert.equal(cleared.body.data.department, null);

    const [clearedRows] = await pool.execute(
      "SELECT COUNT(*) AS total FROM user_departments WHERE user_id = ?",
      [userId],
    );
    assert.equal(Number(clearedRows[0].total), 0);
    const [legacyColumn] = await pool.execute(
      "SELECT department FROM users WHERE id = ?",
      [userId],
    );
    assert.equal(legacyColumn[0].department, null);

    assert.equal(
      (await agent.patch("/api/v1/auth/me").send({ departments: "Media Team" }))
        .status,
      400,
    );
    assert.equal(
      (await agent.patch("/api/v1/auth/me").send({
        departments: Array.from({ length: 21 }, (_, index) => `Team ${index}`),
      })).status,
      400,
    );
    assert.equal(
      (await agent.patch("/api/v1/auth/me").send({
        departments: ["x".repeat(101)],
      })).status,
      400,
    );
  } finally {
    await pool.execute("DELETE FROM users WHERE id = ?", [userId]);
  }
});

test("login rejects an invalid password", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: "not-a-user@example.test", password: "wrong-password" });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { error: "Invalid email or password." });
});

test("account deletion anonymizes the account and retains church history", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `delete-${suffix}@example.test`;
  const password = "TestDeletePassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [user] = await pool.execute(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES (?, ?, ?, 'church-admin')`,
    ["Delete Account Test", email, passwordHash],
  );
  const userId = String(user.insertId);
  const serviceId = `delete-service-${suffix}`;
  const [history] = await pool.execute(
    `INSERT INTO church_leadership_history (
       user_id, member_name, member_email, changed_by_user_id,
       changed_by_name, previous_role, new_role, action
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 'removed')`,
    [userId, "Delete Account Test", email, userId, "Delete Account Test", "member", "church-admin"],
  );

  await pool.execute(
    `INSERT INTO member_activity_days (user_id, activity_date, active_seconds, last_active_at)
     VALUES (?, CURRENT_DATE, 600, NOW())`,
    [userId],
  );
  await pool.execute(
    `INSERT INTO member_service_attendance (user_id, service_id, service_title)
     VALUES (?, ?, 'Historic service')`,
    [userId, serviceId],
  );
  await pool.execute(
    `INSERT INTO service_comments (service_id, user_id, member_name, body)
     VALUES (?, ?, 'Delete Account Test', 'Historic community comment')`,
    [serviceId, userId],
  );

  try {
    const agent = request.agent(app);
    const login = await agent.post("/api/v1/auth/login").send({ email, password });
    assert.equal(login.status, 200);

    const invalidReason = await agent
      .delete("/api/v1/auth/me")
      .send({ reason: "other", otherReason: "  " });
    assert.equal(invalidReason.status, 400);

    const removed = await agent
      .delete("/api/v1/auth/me")
      .send({ reason: "privacy-concerns" });
    assert.equal(removed.status, 204);
    assert.equal((await agent.get("/api/v1/auth/me")).status, 401);

    const [[account]] = await pool.execute(
      `SELECT full_name, email, phone, student_id, department, profile_photo,
              role, status, date_of_birth
       FROM users WHERE id = ?`,
      [userId],
    );
    assert.equal(account.full_name, "Deleted member");
    assert.equal(account.email, `deleted+${userId}@deleted.mustag.invalid`);
    assert.equal(account.phone, null);
    assert.equal(account.student_id, null);
    assert.equal(account.department, null);
    assert.equal(account.profile_photo, null);
    assert.equal(account.date_of_birth, null);
    assert.equal(account.role, "member");
    assert.equal(account.status, "disabled");

    const [[activity]] = await pool.execute(
      "SELECT COUNT(*) AS count FROM member_activity_days WHERE user_id = ?",
      [userId],
    );
    const [[attendance]] = await pool.execute(
      "SELECT COUNT(*) AS count FROM member_service_attendance WHERE user_id = ?",
      [userId],
    );
    const [[savedHistory]] = await pool.execute(
      "SELECT member_name, member_email, changed_by_name FROM church_leadership_history WHERE id = ?",
      [history.insertId],
    );
    const [[savedComment]] = await pool.execute(
      "SELECT COUNT(*) AS count FROM service_comments WHERE service_id = ?",
      [serviceId],
    );
    assert.equal(Number(activity.count), 0);
    assert.equal(Number(attendance.count), 1);
    assert.equal(savedHistory.member_name, "Deleted member");
    assert.equal(savedHistory.member_email, `deleted+${userId}@deleted.mustag.invalid`);
    assert.equal(savedHistory.changed_by_name, "Deleted member");
    assert.equal(Number(savedComment.count), 0);
  } finally {
    await pool.execute("DELETE FROM member_service_attendance WHERE user_id = ?", [userId]);
    await pool.execute("DELETE FROM member_activity_days WHERE user_id = ?", [userId]);
    await pool.execute("DELETE FROM service_comments WHERE service_id = ?", [serviceId]);
    await pool.execute("DELETE FROM church_leadership_history WHERE id = ?", [history.insertId]);
    await pool.execute("DELETE FROM users WHERE id = ?", [userId]);
  }
});

test("authenticated members can change their password after confirming the current one", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `password-${suffix}@example.test`;
  const currentPassword = "TestCurrentPassword123!";
  const newPassword = "TestNewPassword456!";
  const passwordHash = await bcrypt.hash(currentPassword, 4);
  const [user] = await pool.execute(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES (?, ?, ?, 'member')`,
    ["Password Change Test", email, passwordHash],
  );

  try {
    const agent = request.agent(app);
    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email, password: currentPassword });
    assert.equal(login.status, 200);

    const wrongCurrent = await agent
      .patch("/api/v1/auth/password")
      .send({ currentPassword: "WrongPassword123!", newPassword });
    assert.equal(wrongCurrent.status, 400);

    const shortPassword = await agent
      .patch("/api/v1/auth/password")
      .send({ currentPassword, newPassword: "short" });
    assert.equal(shortPassword.status, 400);

    const tooLongPassword = await agent
      .patch("/api/v1/auth/password")
      .send({ currentPassword, newPassword: "a".repeat(73) });
    assert.equal(tooLongPassword.status, 400);

    const changed = await agent
      .patch("/api/v1/auth/password")
      .send({ currentPassword, newPassword });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.data.updated, true);

    const oldPasswordLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: currentPassword });
    assert.equal(oldPasswordLogin.status, 401);

    const newPasswordLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: newPassword });
    assert.equal(newPasswordLogin.status, 200);
  } finally {
    await pool.execute("DELETE FROM users WHERE id = ?", [user.insertId]);
  }
});
