import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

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
  cellGroup = null,
}) {
  const passwordHash = await bcrypt.hash(password, 4);
  const [result] = await pool.execute(
    `INSERT INTO users (
      full_name, email, cell_group, password_hash, role
    ) VALUES (?, ?, ?, ?, ?)`,
    [name, email, cellGroup, passwordHash, role],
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
    `DELETE FROM feedback_reports WHERE user_id IN (${placeholders}) OR resolved_by IN (${placeholders})`,
    [...ids, ...ids],
  );
  await pool.execute(`DELETE FROM users WHERE id IN (${placeholders})`, ids);
}

test("members submit feedback and administrators manage it", async () => {
  const suffix = suffixValue();
  const member = await createUser({
    name: "Feedback Member",
    email: `feedback-member-${suffix}@example.test`,
  });
  const admin = await createUser({
    role: "church-admin",
    name: "Feedback Admin",
    email: `feedback-admin-${suffix}@example.test`,
  });
  try {
    const memberAgent = await loginAgent(member.email, member.password);
    const adminAgent = await loginAgent(admin.email, admin.password);

    const invalid = await memberAgent
      .post("/api/v1/feedback")
      .send({ category: "unknown", subject: "", message: "" });
    assert.equal(invalid.status, 400);

    const created = await memberAgent.post("/api/v1/feedback").send({
      category: "issue",
      subject: "Broken projector",
      message: "The projector in the main hall does not turn on.",
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.userId, member.id);
    assert.equal(created.body.data.status, "open");

    const mine = await memberAgent.get("/api/v1/feedback/mine");
    assert.equal(mine.status, 200);
    assert.ok(mine.body.data.some((item) => item.id === created.body.data.id));

    const forbiddenList = await memberAgent.get("/api/v1/feedback");
    assert.equal(forbiddenList.status, 403);

    const list = await adminAgent.get("/api/v1/feedback");
    assert.equal(list.status, 200);
    assert.ok(list.body.data.some((item) => item.id === created.body.data.id));

    const resolved = await adminAgent
      .patch(`/api/v1/feedback/${created.body.data.id}`)
      .send({ status: "resolved", adminReply: "Projector has been repaired." });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.data.status, "resolved");
    assert.equal(resolved.body.data.resolvedBy, admin.id);
    assert.equal(resolved.body.data.adminReply, "Projector has been repaired.");
  } finally {
    await cleanupUsers([member.id, admin.id]);
  }
});

test("superadmins delete members while retaining anonymized history", async () => {
  const suffix = suffixValue();
  const superadmin = await createUser({
    role: "superadmin",
    name: "Delete Superadmin",
    email: `delete-super-${suffix}@example.test`,
  });
  const target = await createUser({
    name: "Delete Target",
    email: `delete-target-${suffix}@example.test`,
  });
  let feedbackId = "";
  try {
    const superAgent = await loginAgent(superadmin.email, superadmin.password);
    const targetAgent = await loginAgent(target.email, target.password);
    const feedback = await targetAgent.post("/api/v1/feedback").send({
      category: "complaint",
      subject: "Test complaint",
      message: "This message should remain after account deletion.",
    });
    assert.equal(feedback.status, 201);
    feedbackId = feedback.body.data.id;

    const forbidden = await targetAgent.delete(
      `/api/v1/admin/users/${superadmin.id}`,
    );
    assert.equal(forbidden.status, 403);

    const deleted = await superAgent.delete(`/api/v1/admin/users/${target.id}`);
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.data.deleted, true);

    const session = await targetAgent.get("/api/v1/auth/me");
    assert.equal(session.status, 401);

    const [feedbackRows] = await pool.execute(
      "SELECT user_id, subject FROM feedback_reports WHERE id = ?",
      [feedbackId],
    );
    assert.equal(feedbackRows.length, 1);
    assert.equal(feedbackRows[0].user_id, null);
    assert.equal(feedbackRows[0].subject, "Test complaint");

    const [users] = await pool.execute(
      "SELECT status, full_name FROM users WHERE id = ?",
      [target.id],
    );
    assert.equal(users[0].status, "disabled");
    assert.equal(users[0].full_name, "Deleted member");
  } finally {
    if (feedbackId) {
      await pool.execute("DELETE FROM feedback_reports WHERE id = ?", [
        feedbackId,
      ]);
    }
    await cleanupUsers([superadmin.id, target.id]);
  }
});

test("game rooms support invites, scores, cell scope, and prayer partners", async () => {
  const suffix = suffixValue();
  const cellName = `Game Cell ${suffix}`;
  const otherCellName = `Other Game Cell ${suffix}`;
  const memberOne = await createUser({
    name: "Game Member One",
    email: `game-one-${suffix}@example.test`,
    cellGroup: cellName,
  });
  const memberTwo = await createUser({
    name: "Game Member Two",
    email: `game-two-${suffix}@example.test`,
    cellGroup: cellName,
  });
  const director = await createUser({
    role: "cell-director",
    name: "Game Cell Director",
    email: `game-director-${suffix}@example.test`,
    cellGroup: cellName,
  });
  const outsider = await createUser({
    name: "Game Outsider",
    email: `game-outsider-${suffix}@example.test`,
    cellGroup: otherCellName,
  });
  const createdRoomIds = [];
  let cellId = "";
  try {
    const [cellResult] = await pool.execute(
      "INSERT INTO cells (name) VALUES (?)",
      [cellName],
    );
    cellId = String(cellResult.insertId);
    const oneAgent = await loginAgent(memberOne.email, memberOne.password);
    const twoAgent = await loginAgent(memberTwo.email, memberTwo.password);
    const directorAgent = await loginAgent(director.email, director.password);
    const outsiderAgent = await loginAgent(outsider.email, outsider.password);

    const created = await oneAgent.post("/api/v1/games/rooms").send({
      name: `Bible Challenge ${suffix}`,
      gameType: "bible-quiz",
      opponentId: memberTwo.id,
    });
    assert.equal(created.status, 201);
    createdRoomIds.push(created.body.data.id);
    assert.equal(created.body.data.participants.length, 2);
    const inviteCode = created.body.data.inviteCode;
    assert.match(inviteCode, /^[A-Z0-9]{8}$/);

    const listed = await twoAgent.get("/api/v1/games/rooms");
    assert.equal(listed.status, 200);
    assert.ok(listed.body.data.some((room) => room.id === created.body.data.id));

    const score = await twoAgent
      .post(`/api/v1/games/rooms/${created.body.data.id}/score`)
      .send({ score: 42 });
    assert.equal(score.status, 200);
    const scoredMember = score.body.data.participants.find(
      (participant) => participant.id === memberTwo.id,
    );
    assert.equal(scoredMember.score, 42);

    const directCreateCell = await twoAgent.post("/api/v1/games/rooms").send({
      name: "Forbidden cell room",
      scope: "cell",
      cellId,
    });
    assert.equal(directCreateCell.status, 403);

    const cellRoom = await directorAgent.post("/api/v1/games/rooms").send({
      name: `Cell Room ${suffix}`,
      gameType: "rapid-recognition",
      scope: "cell",
      cellId,
    });
    assert.equal(cellRoom.status, 201, cellRoom.text);
    createdRoomIds.push(cellRoom.body.data.id);
    assert.equal(cellRoom.body.data.scope, "cell");

    const outsiderJoin = await outsiderAgent.post(
      `/api/v1/games/rooms/${cellRoom.body.data.id}/join`,
    );
    assert.equal(outsiderJoin.status, 403);

    const cellMemberJoin = await oneAgent.post(
      `/api/v1/games/rooms/${cellRoom.body.data.id}/join`,
    );
    assert.equal(cellMemberJoin.status, 200);
    assert.ok(
      cellMemberJoin.body.data.participants.some(
        (participant) => participant.id === memberOne.id,
      ),
    );

    const otherCellDirector = await directorAgent.post("/api/v1/games/rooms").send({
      name: "Wrong cell",
      scope: "cell",
      cellId: "999999999",
    });
    assert.equal(otherCellDirector.status, 403);

    const joinRoom = await oneAgent.post("/api/v1/games/rooms").send({
      name: `Open Join ${suffix}`,
      gameType: "flashcards",
    });
    assert.equal(joinRoom.status, 201);
    createdRoomIds.push(joinRoom.body.data.id);
    const joinedByCode = await twoAgent.post("/api/v1/games/rooms/join").send({
      inviteCode: joinRoom.body.data.inviteCode,
    });
    assert.equal(joinedByCode.status, 200);
    assert.ok(
      joinedByCode.body.data.participants.some(
        (participant) => participant.id === memberTwo.id,
      ),
    );

    const closed = await oneAgent
      .patch(`/api/v1/games/rooms/${joinRoom.body.data.id}`)
      .send({ status: "closed" });
    assert.equal(closed.status, 200);
    const joinClosed = await twoAgent.post(
      `/api/v1/games/rooms/${joinRoom.body.data.id}/score`,
    ).send({ score: 1 });
    assert.equal(joinClosed.status, 409);
    assert.ok(inviteCode);

    const partner = await oneAgent.get("/api/v1/prayer/partner");
    assert.equal(partner.status, 200);
    assert.notEqual(partner.body.data.id, memberOne.id);

    const cellPartner = await oneAgent
      .get("/api/v1/prayer/partner")
      .query({ cellOnly: "1" });
    assert.equal(cellPartner.status, 200);
    assert.equal(cellPartner.body.data.cellGroup, cellName);
  } finally {
    if (createdRoomIds.length > 0) {
      const placeholders = createdRoomIds.map(() => "?").join(", ");
      await pool.execute(
        `DELETE FROM game_rooms WHERE id IN (${placeholders})`,
        createdRoomIds,
      );
    }
    if (cellId) {
      await pool.execute("DELETE FROM cells WHERE id = ?", [cellId]);
    }
    await cleanupUsers([memberOne.id, memberTwo.id, director.id, outsider.id]);
  }
});

test("vice-secretary shares secretary capabilities and new leadership roles are assignable", async () => {
  const suffix = suffixValue();
  const admin = await createUser({
    role: "church-admin",
    name: "Leadership Admin",
    email: `lead-admin-${suffix}@example.test`,
  });
  const target = await createUser({
    name: "Treasurer Target",
    email: `treasurer-target-${suffix}@example.test`,
  });
  const viceSecretary = await createUser({
    role: "vice-secretary",
    name: "Vice Secretary",
    email: `vice-secretary-${suffix}@example.test`,
  });
  try {
    const adminAgent = await loginAgent(admin.email, admin.password);
    const viceAgent = await loginAgent(viceSecretary.email, viceSecretary.password);

    const assigned = await adminAgent
      .put(`/api/v1/church-leadership/${target.id}`)
      .send({ role: "treasurer" });
    assert.equal(assigned.status, 200);
    assert.equal(assigned.body.data.user.role, "treasurer");

    const users = await viceAgent.get("/api/v1/auth/users");
    assert.equal(users.status, 200);
    assert.ok(users.body.data.some((user) => user.id === target.id));

    const viceSecretaryRole = await adminAgent
      .put(`/api/v1/church-leadership/${viceSecretary.id}`)
      .send({ role: "vice-chair" });
    assert.equal(viceSecretaryRole.status, 200);
    assert.equal(viceSecretaryRole.body.data.user.role, "vice-chair");
  } finally {
    await pool.execute(
      "DELETE FROM church_leadership_history WHERE user_id IN (?, ?)",
      [target.id, viceSecretary.id],
    );
    await cleanupUsers([admin.id, target.id, viceSecretary.id]);
  }
});
