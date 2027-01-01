import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";
import { resolvePushTargetUrl } from "../src/services/pushDelivery.js";

after(async () => {
  await pool.end();
});

function suffixValue() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function createUser({
  role = "member",
  name = "Test User",
  email,
  password = "TestPassword123!",
  department = null,
  cellGroup = null,
}) {
  const passwordHash = await bcrypt.hash(password, 4);
  const [result] = await pool.execute(
    `INSERT INTO users (
      full_name, email, department, cell_group, password_hash, role
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [name, email, department, cellGroup, passwordHash, role],
  );
  return { id: String(result.insertId), email, password };
}

async function loginAgent(email, password) {
  const agent = request.agent(app);
  const response = await agent
    .post("/api/v1/auth/login")
    .send({ email, password });
  assert.equal(response.status, 200, response.text);
  return agent;
}

async function cleanupUsers(userIds) {
  const ids = userIds.filter(Boolean).map(String);
  if (ids.length === 0) return;
  const placeholders = ids.map(() => "?").join(", ");
  await pool.execute(
    `DELETE FROM admin_audit_logs
     WHERE actor_user_id IN (${placeholders}) OR target_id IN (${placeholders})`,
    [...ids, ...ids],
  );
  await pool.execute(
    `DELETE FROM community_chat_messages WHERE author_id IN (${placeholders})`,
    ids,
  );
  await pool.execute(`DELETE FROM users WHERE id IN (${placeholders})`, ids);
}

test("password reset issues a one-time token and replaces the password", async () => {
  const suffix = suffixValue();
  const user = await createUser({
    email: `reset-${suffix}@example.test`,
    name: "Reset Tester",
    password: "OldPassword123!",
  });
  try {
    const forgot = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: user.email.toUpperCase() });
    assert.equal(forgot.status, 200);
    assert.equal(forgot.body.data.sent, true);
    assert.equal(
      typeof forgot.body.data.emailDeliveryConfigured,
      "boolean",
    );
    assert.ok(forgot.body.data.devResetUrl);

    const resetUrl = new URL(forgot.body.data.devResetUrl);
    const token = resetUrl.searchParams.get("token");
    assert.ok(token);

    const weak = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ token, newPassword: "short" });
    assert.equal(weak.status, 400);

    const reset = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ token, newPassword: "NewPassword123!" });
    assert.equal(reset.status, 200);
    assert.equal(reset.body.data.reset, true);

    const reused = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ token, newPassword: "AnotherPassword123!" });
    assert.equal(reused.status, 400);

    const oldLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: user.email, password: "OldPassword123!" });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: user.email, password: "NewPassword123!" });
    assert.equal(newLogin.status, 200);

    const unknown = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: `missing-${suffix}@example.test` });
    assert.equal(unknown.status, 200);
    assert.equal(unknown.body.data.devResetUrl, undefined);
  } finally {
    await cleanupUsers([user.id]);
  }
});

test("superadmins manage roles, status, passwords, and audit logs", async () => {
  const suffix = suffixValue();
  const superadmin = await createUser({
    role: "superadmin",
    name: "Super Admin",
    email: `super-${suffix}@example.test`,
  });
  const target = await createUser({
    role: "member",
    name: "Target Member",
    email: `target-${suffix}@example.test`,
  });
  const churchAdmin = await createUser({
    role: "church-admin",
    name: "Wrong Admin",
    email: `church-admin-${suffix}@example.test`,
  });
  try {
    const superAgent = await loginAgent(superadmin.email, superadmin.password);
    const targetAgent = await loginAgent(target.email, target.password);
    const wrongAgent = await loginAgent(
      churchAdmin.email,
      churchAdmin.password,
    );

    const forbiddenList = await wrongAgent.get("/api/v1/admin/users");
    assert.equal(forbiddenList.status, 403);

    const list = await superAgent
      .get("/api/v1/admin/users")
      .query({ search: `target-${suffix}`, role: "member", status: "active" });
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].email, target.email);

    const roleChange = await superAgent
      .patch(`/api/v1/admin/users/${target.id}/role`)
      .send({ role: "secretary" });
    assert.equal(roleChange.status, 200);
    assert.equal(roleChange.body.data.changed, true);

    const selfChange = await superAgent
      .patch(`/api/v1/admin/users/${superadmin.id}/role`)
      .send({ role: "member" });
    assert.equal(selfChange.status, 400);

    const invalidRole = await superAgent
      .patch(`/api/v1/admin/users/${target.id}/role`)
      .send({ role: "owner" });
    assert.equal(invalidRole.status, 400);

    const disabled = await superAgent
      .patch(`/api/v1/admin/users/${target.id}/status`)
      .send({ status: "disabled" });
    assert.equal(disabled.status, 200);

    const disabledSession = await targetAgent.get("/api/v1/auth/me");
    assert.equal(disabledSession.status, 401);

    const reactivated = await superAgent
      .patch(`/api/v1/admin/users/${target.id}/status`)
      .send({ status: "active" });
    assert.equal(reactivated.status, 200);

    const passwordReset = await superAgent
      .post(`/api/v1/admin/users/${target.id}/reset-password`)
      .send({ newPassword: "ResetByAdmin123!" });
    assert.equal(passwordReset.status, 200);

    const loginWithResetPassword = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: target.email, password: "ResetByAdmin123!" });
    assert.equal(loginWithResetPassword.status, 200);

    const logs = await superAgent.get("/api/v1/admin/audit-logs").query({ limit: 50 });
    assert.equal(logs.status, 200);
    const actions = logs.body.data.map((entry) => entry.action);
    assert.ok(actions.includes("user.role_changed"));
    assert.ok(actions.includes("user.disabled"));
    assert.ok(actions.includes("user.reactivated"));
    assert.ok(actions.includes("user.password_reset"));
  } finally {
    await cleanupUsers([superadmin.id, target.id, churchAdmin.id]);
  }
});

test("church administrators manage departments, leaders, and announcements", async () => {
  const suffix = suffixValue();
  const admin = await createUser({
    role: "church-admin",
    name: "Department Admin",
    email: `dept-admin-${suffix}@example.test`,
  });
  const member = await createUser({
    role: "member",
    name: "Department Member",
    email: `dept-member-${suffix}@example.test`,
  });
  let departmentId = "";
  let secretary = null;
  try {
    const adminAgent = await loginAgent(admin.email, admin.password);
    const memberAgent = await loginAgent(member.email, member.password);
    const name = `Ministry ${suffix}`;
    const renamed = `Ministry Renamed ${suffix}`;

    const forbiddenCreate = await memberAgent
      .post("/api/v1/departments")
      .send({ name });
    assert.equal(forbiddenCreate.status, 403);

    const created = await adminAgent
      .post("/api/v1/departments")
      .send({ name, description: "Serving team" });
    assert.equal(created.status, 201);
    departmentId = created.body.data.id;

    const duplicate = await adminAgent
      .post("/api/v1/departments")
      .send({ name });
    assert.equal(duplicate.status, 409);

    const directoryBeforeMembership = await memberAgent.get(
      "/api/v1/departments",
    );
    assert.equal(directoryBeforeMembership.status, 200);
    const hiddenDepartment = directoryBeforeMembership.body.data.find(
      (department) => department.name === name,
    );
    assert.equal(hiddenDepartment, undefined);
    const restrictedDetail = await memberAgent.get(
      `/api/v1/departments/${departmentId}`,
    );
    assert.equal(restrictedDetail.status, 403);

    await pool.execute(
      "INSERT INTO user_departments (user_id, department) VALUES (?, ?)",
      [member.id, name],
    );

    const profileUpdated = await memberAgent
      .patch("/api/v1/auth/me")
      .send({ departments: [name] });
    assert.equal(profileUpdated.status, 200);
    assert.deepEqual(profileUpdated.body.data.departments, [name]);

    const leaders = await adminAgent
      .put(`/api/v1/departments/${departmentId}/leaders`)
      .send({ userIds: [member.id] });
    assert.equal(leaders.status, 200);

    const posted = await adminAgent
      .post(`/api/v1/departments/${departmentId}/announcements`)
      .send({ title: "Practice", body: "Rehearsal at 5pm." });
    assert.equal(posted.status, 201);

    const detail = await memberAgent.get(`/api/v1/departments/${departmentId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.department.name, name);
    assert.equal(detail.body.data.leaders.length, 1);
    assert.equal(detail.body.data.leaders[0].id, member.id);
    assert.equal(detail.body.data.isMember, true);
    assert.equal(detail.body.data.isLeader, true);
    assert.equal(detail.body.data.announcements.length, 1);

    secretary = await createUser({
      role: "secretary",
      name: "Department Secretary",
      email: `dept-secretary-${suffix}@example.test`,
    });
    const secretaryAgent = await loginAgent(secretary.email, secretary.password);
    const selfOffice = await secretaryAgent.put(
      `/api/v1/departments/${departmentId}/offices/secretary`,
    ).send({ userId: secretary.id });
    assert.equal(selfOffice.status, 403);

    const officeAssigned = await adminAgent
      .put(`/api/v1/departments/${departmentId}/offices/secretary`)
      .send({ userId: member.id });
    assert.equal(officeAssigned.status, 200);
    assert.equal(officeAssigned.body.data.changed, true);
    assert.equal(officeAssigned.body.data.user.id, member.id);
    const officeDuplicate = await adminAgent
      .put(`/api/v1/departments/${departmentId}/offices/chair`)
      .send({ userId: member.id });
    assert.equal(officeDuplicate.status, 409);
    const overviewWithOffice = await adminAgent.get("/api/v1/departments");
    const listed = overviewWithOffice.body.data.find(
      (department) => department.id === departmentId,
    );
    assert.equal(listed.offices.length, 1);
    assert.equal(listed.offices[0].position, "secretary");
    const leadership = await adminAgent.get("/api/v1/church-leadership");
    assert.ok(
      leadership.body.data.departmentLeaders.some(
        (item) =>
          item.id === member.id &&
          item.departmentId === departmentId &&
          item.role === "department-secretary",
      ),
    );
    const officeRemoved = await adminAgent
      .put(`/api/v1/departments/${departmentId}/offices/secretary`)
      .send({ userId: null });
    assert.equal(officeRemoved.status, 200);
    assert.equal(officeRemoved.body.data.changed, true);

    const updated = await adminAgent
      .patch(`/api/v1/departments/${departmentId}`)
      .send({ name: renamed, description: "Serving team updated" });
    assert.equal(updated.status, 200);
    const [memberships] = await pool.execute(
      "SELECT department FROM user_departments WHERE user_id = ?",
      [member.id],
    );
    assert.equal(memberships[0].department, renamed);

    const removedAnnouncement = await adminAgent.delete(
      `/api/v1/departments/${departmentId}/announcements/${posted.body.data.id}`,
    );
    assert.equal(removedAnnouncement.status, 200);

    const removed = await adminAgent.delete(`/api/v1/departments/${departmentId}`);
    assert.equal(removed.status, 200);
    departmentId = "";
  } finally {
    if (departmentId) {
      await pool.execute("DELETE FROM departments WHERE id = ?", [departmentId]);
    }
    await cleanupUsers([admin.id, member.id, secretary?.id]);
  }
});

test("personal profile records stay private while shared role records remain visible", async () => {
  const suffix = suffixValue();
  const secretaryOne = await createUser({
    role: "secretary",
    name: "Secretary One",
    email: `sec-one-${suffix}@example.test`,
  });
  const secretaryTwo = await createUser({
    role: "secretary",
    name: "Secretary Two",
    email: `sec-two-${suffix}@example.test`,
  });
  const createdRecordIds = [];
  try {
    const oneAgent = await loginAgent(secretaryOne.email, secretaryOne.password);
    const twoAgent = await loginAgent(secretaryTwo.email, secretaryTwo.password);

    const personal = await oneAgent.post("/api/v1/records/profile").send({
      payload: {
        category: "minutes",
        title: `Personal ${suffix}`,
        body: "Private notes",
        attendees: "Leader",
        actionItems: "Follow up",
      },
      scope: "personal",
    });
    assert.equal(personal.status, 201);
    assert.equal(personal.body.data.scope, "personal");
    createdRecordIds.push(personal.body.data.id);

    const shared = await oneAgent.post("/api/v1/records/profile").send({
      payload: {
        category: "minutes",
        title: `Shared ${suffix}`,
        body: "Shared notes",
      },
    });
    assert.equal(shared.status, 201);
    createdRecordIds.push(shared.body.data.id);

    const oneList = await oneAgent.get("/api/v1/records/profile");
    const twoList = await twoAgent.get("/api/v1/records/profile");
    const oneTitles = oneList.body.data.map((row) => row.title);
    const twoTitles = twoList.body.data.map((row) => row.title);
    assert.ok(oneTitles.includes(`Personal ${suffix}`));
    assert.ok(oneTitles.includes(`Shared ${suffix}`));
    assert.ok(!twoTitles.includes(`Personal ${suffix}`));
    assert.ok(twoTitles.includes(`Shared ${suffix}`));

    const personalUpdate = await twoAgent
      .patch(`/api/v1/records/profile/${personal.body.data.id}`)
      .send({ payload: { title: "Hijack", body: "No" } });
    assert.equal(personalUpdate.status, 404);

    const savedNotebook = await oneAgent
      .put("/api/v1/personal/notebook")
      .send({ data: { notes: [{ id: "n1", title: "Synced note" }] } });
    assert.equal(savedNotebook.status, 200);
    assert.equal(savedNotebook.body.data.data.notes[0].title, "Synced note");

    const otherNotebook = await twoAgent.get("/api/v1/personal/notebook");
    assert.equal(otherNotebook.status, 200);
    assert.equal(otherNotebook.body.data, null);

    const exported = await oneAgent.get("/api/v1/exports/me.json");
    assert.equal(exported.status, 200);
    assert.match(exported.headers["content-disposition"], /mustag-account-export\.json/);
    const exportedBody = JSON.parse(exported.text);
    assert.equal(exportedBody.profile.email, secretaryOne.email);
    assert.equal(
      exportedBody.personalRecords.notebook.data.notes[0].title,
      "Synced note",
    );

    const forbiddenCsv = await oneAgent.get("/api/v1/exports/members.csv");
    assert.equal(forbiddenCsv.status, 403);
    const allowedMinutes = await oneAgent.get("/api/v1/exports/minutes.csv");
    assert.equal(allowedMinutes.status, 200);

    const churchAdmin = await createUser({
      role: "church-admin",
      name: "Export Admin",
      email: `export-${suffix}@example.test`,
    });
    try {
      const adminAgent = await loginAgent(churchAdmin.email, churchAdmin.password);
      const csv = await adminAgent.get("/api/v1/exports/members.csv");
      assert.equal(csv.status, 200);
      assert.match(csv.headers["content-type"], /text\/csv/);
      assert.ok(csv.text.includes(secretaryOne.email));
      const minutes = await adminAgent.get("/api/v1/exports/minutes.csv");
      assert.equal(minutes.status, 200);
      assert.ok(minutes.text.includes(`Shared ${suffix}`));
      assert.ok(!minutes.text.includes(`Personal ${suffix}`));
    } finally {
      await cleanupUsers([churchAdmin.id]);
    }
  } finally {
    if (createdRecordIds.length > 0) {
      const placeholders = createdRecordIds.map(() => "?").join(", ");
      await pool.execute(
        `DELETE FROM role_records WHERE id IN (${placeholders})`,
        createdRecordIds,
      );
    }
    await cleanupUsers([secretaryOne.id, secretaryTwo.id]);
  }
});

test("chat read receipts, deletion, and reporting work for group members", async () => {
  const suffix = suffixValue();
  const first = await createUser({
    name: "Chat One",
    email: `read-one-${suffix}@example.test`,
  });
  const second = await createUser({
    name: "Chat Two",
    email: `read-two-${suffix}@example.test`,
  });
  const moderator = await createUser({
    role: "secretary",
    name: "Chat Moderator",
    email: `read-mod-${suffix}@example.test`,
  });
  const fellowshipPath =
    "/api/v1/community-chat/groups/fellowship/mustag/messages";
  try {
    const oneAgent = await loginAgent(first.email, first.password);
    const twoAgent = await loginAgent(second.email, second.password);
    const modAgent = await loginAgent(moderator.email, moderator.password);

    const sent = await oneAgent
      .post(fellowshipPath)
      .send({ body: `Hello ${suffix}` });
    assert.equal(sent.status, 201);
    const messageId = sent.body.data.id;

    const groupsBefore = await twoAgent.get("/api/v1/community-chat/groups");
    const fellowshipBefore = groupsBefore.body.data.find(
      (group) => group.id === "fellowship:mustag",
    );
    assert.ok(fellowshipBefore.unreadCount >= 1);

    const read = await twoAgent
      .post("/api/v1/community-chat/groups/fellowship/mustag/read")
      .send({ lastReadId: messageId });
    assert.equal(read.status, 200);

    const groupsAfter = await twoAgent.get("/api/v1/community-chat/groups");
    const fellowshipAfter = groupsAfter.body.data.find(
      (group) => group.id === "fellowship:mustag",
    );
    assert.equal(fellowshipAfter.unreadCount, 0);

    const reported = await twoAgent
      .post(`/api/v1/community-chat/messages/${messageId}/report`)
      .send({ reason: "Spam" });
    assert.equal(reported.status, 201);

    const reports = await modAgent.get("/api/v1/community-chat/reports");
    assert.equal(reports.status, 200);
    const report = reports.body.data.find((item) => item.messageId === messageId);
    assert.ok(report);
    const resolved = await modAgent.patch(
      `/api/v1/community-chat/reports/${report.id}/resolve`,
    );
    assert.equal(resolved.status, 200);

    const unauthorizedDelete = await twoAgent.delete(
      `/api/v1/community-chat/groups/fellowship/mustag/messages/${messageId}`,
    );
    assert.equal(unauthorizedDelete.status, 403);

    const deleted = await oneAgent.delete(
      `/api/v1/community-chat/groups/fellowship/mustag/messages/${messageId}`,
    );
    assert.equal(deleted.status, 200);

    const messagesAfter = await twoAgent.get(fellowshipPath);
    assert.ok(
      !messagesAfter.body.data.some((message) => message.id === messageId),
    );
  } finally {
    await cleanupUsers([first.id, second.id, moderator.id]);
  }
});

test("push links are rewritten to the recipient's role workspace", () => {
  assert.equal(
    resolvePushTargetUrl("/member/home?birthday=7", "secretary"),
    "/secretary?birthday=7",
  );
  assert.equal(
    resolvePushTargetUrl("/member/home?birthday=7", "church-admin"),
    "/church-admin?birthday=7",
  );
  assert.equal(
    resolvePushTargetUrl("/cell", "cell-admin"),
    "/cell-admin/cells",
  );
  assert.equal(resolvePushTargetUrl("/cell", "secretary"), "/secretary/cell");
  assert.equal(resolvePushTargetUrl("/cell", "member"), "/cell");
  assert.equal(
    resolvePushTargetUrl("/member/home?birthday-reminder=1", "member"),
    "/member/home?birthday-reminder=1",
  );
});

test("origin checks allow the deployed frontend and native shells but reject unknown origins", async () => {
  const suffix = suffixValue();
  const email = `origin-missing-${suffix}@example.test`;

  const deployed = await request(app)
    .post("/api/v1/auth/forgot-password")
    .set("Origin", "https://must-aog-frontend.onrender.com")
    .send({ email });
  assert.equal(deployed.status, 200, deployed.text);

  const mobile = await request(app)
    .post("/api/v1/auth/forgot-password")
    .set("Origin", "capacitor://localhost")
    .send({ email });
  assert.equal(mobile.status, 200, mobile.text);

  for (const loopbackOrigin of [
    "http://localhost:5174",
    "http://127.0.0.1:4173",
    "http://[::1]:5173",
  ]) {
    const loopback = await request(app)
      .post("/api/v1/auth/forgot-password")
      .set("Origin", loopbackOrigin)
      .send({ email });
    assert.equal(loopback.status, 200, `${loopbackOrigin}: ${loopback.text}`);
  }

  const rejected = await request(app)
    .post("/api/v1/auth/forgot-password")
    .set("Origin", "https://evil.example")
    .send({ email });
  assert.equal(rejected.status, 403);
  assert.equal(rejected.body.error, "Request origin is not allowed.");
});
