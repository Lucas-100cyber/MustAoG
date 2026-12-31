import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

after(async () => {
  await pool.end();
});

test("church admins assign and remove leadership roles with an audit trail", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const password = "LeadershipTestPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const users = [];

  async function addUser(role, name, cellGroup = "Philadelphia") {
    const email = `${role}-${suffix}-${users.length}@example.test`;
    const [result] = await pool.execute(
      `INSERT INTO users (
        full_name, email, phone, student_id, department, programme,
        year_of_study, cell_group, password_hash, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        email,
        "0999000000",
        `${role}-${suffix}-${users.length}`.slice(0, 64),
        "Media Team",
        "Computer Science",
        "Third Year",
        cellGroup,
        passwordHash,
        role,
      ],
    );
    const user = { id: String(result.insertId), email };
    users.push(user);
    return user;
  }

  const admin = await addUser("church-admin", "Leadership Test Admin");
  const cellName = `Leadership Test Cell ${suffix}`;
  const candidate = await addUser("member", "Leadership Test Candidate", cellName);
  const outsideCandidate = await addUser(
    "member",
    "Leadership Test Outside Candidate",
    `Outside ${suffix}`,
  );
  const superAdmin = await addUser("superadmin", "Leadership Test Superadmin");
  let cellId;

  async function login(user) {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/v1/auth/login")
      .send({ email: user.email, password });
    assert.equal(response.status, 200);
    return agent;
  }

  try {
    const [cellResult] = await pool.execute(
      "INSERT INTO cells (name) VALUES (?)",
      [cellName],
    );
    cellId = String(cellResult.insertId);
    const adminAgent = await login(admin);
    const candidateAgent = await login(candidate);
    const superAdminAgent = await login(superAdmin);

    const forbiddenOverview = await candidateAgent.get(
      "/api/v1/church-leadership",
    );
    assert.equal(forbiddenOverview.status, 403);

    const overview = await adminAgent.get("/api/v1/church-leadership");
    assert.equal(overview.status, 200);
    assert.ok(overview.body.data.candidates.some((item) => item.id === candidate.id));
    assert.ok(overview.body.data.leaders.some((item) => item.id === admin.id));
    assert.ok(!overview.body.data.candidates.some((item) => item.id === superAdmin.id));
    assert.ok(overview.body.data.cells.some((item) => item.id === cellId));

    const cellOfficeIsNotAccountRole = await adminAgent
      .put(`/api/v1/church-leadership/${outsideCandidate.id}`)
      .send({ role: "cell-chair" });
    assert.equal(cellOfficeIsNotAccountRole.status, 400);

    const invalidCellMember = await adminAgent
      .put(`/api/v1/church-leadership/cell-offices/${cellId}/chair`)
      .send({ userId: outsideCandidate.id });
    assert.equal(invalidCellMember.status, 400);

    const cellChairAssigned = await adminAgent
      .put(`/api/v1/church-leadership/cell-offices/${cellId}/chair`)
      .send({ userId: candidate.id });
    assert.equal(cellChairAssigned.status, 200);
    assert.equal(cellChairAssigned.body.data.changed, true);
    assert.equal(cellChairAssigned.body.data.user.role, "member");

    const duplicateCellOffice = await adminAgent
      .put(`/api/v1/church-leadership/cell-offices/${cellId}/secretary`)
      .send({ userId: candidate.id });
    assert.equal(duplicateCellOffice.status, 409);

    const cellLeadershipOverview = await adminAgent.get(
      "/api/v1/church-leadership",
    );
    assert.ok(
      cellLeadershipOverview.body.data.cellLeaders.some(
        (leader) =>
          leader.id === candidate.id &&
          leader.role === "cell-chair" &&
          leader.cellId === cellId,
      ),
    );

    const removedCellChair = await adminAgent
      .put(`/api/v1/church-leadership/cell-offices/${cellId}/chair`)
      .send({ userId: null });
    assert.equal(removedCellChair.status, 200);
    assert.equal(removedCellChair.body.data.changed, true);

    const assigned = await adminAgent
      .put(`/api/v1/church-leadership/${candidate.id}`)
      .send({ role: "secretary" });
    assert.equal(assigned.status, 200);
    assert.equal(assigned.body.data.user.role, "secretary");
    assert.equal(assigned.body.data.changed, true);
    const unauthorizedCellOffice = await candidateAgent
      .put(`/api/v1/church-leadership/cell-offices/${cellId}/treasurer`)
      .send({ userId: outsideCandidate.id });
    assert.equal(unauthorizedCellOffice.status, 403);

    const existingCandidateSession = await candidateAgent.get("/api/v1/auth/users");
    assert.equal(existingCandidateSession.status, 200);

    const restoredCellChair = await adminAgent
      .put(`/api/v1/church-leadership/cell-offices/${cellId}/chair`)
      .send({ userId: candidate.id });
    assert.equal(restoredCellChair.status, 200);
    const promotedCellAdmin = await adminAgent
      .put(`/api/v1/church-leadership/${candidate.id}`)
      .send({ role: "cell-admin" });
    assert.equal(promotedCellAdmin.status, 200);
    assert.equal(promotedCellAdmin.body.data.user.role, "cell-admin");
    assert.equal(promotedCellAdmin.body.data.user.cellGroup, null);
    const [cellAdminMembership] = await pool.execute(
      "SELECT cell_group FROM users WHERE id = ?",
      [candidate.id],
    );
    assert.equal(cellAdminMembership[0].cell_group, null);
    const [remainingCellLeadership] = await pool.execute(
      "SELECT user_id FROM cell_leaders WHERE user_id = ?",
      [candidate.id],
    );
    assert.equal(remainingCellLeadership.length, 0);
    const promotedCellAdminAgent = await login(candidate);
    assert.equal(
      (await promotedCellAdminAgent.get("/api/v1/cells/mine")).status,
      403,
    );
    assert.equal(
      (await promotedCellAdminAgent.get("/api/v1/cells/admin")).status,
      200,
    );

    const selfChange = await adminAgent
      .put(`/api/v1/church-leadership/${admin.id}`)
      .send({ role: "secretary" });
    assert.equal(selfChange.status, 400);

    const protectedRole = await adminAgent
      .put(`/api/v1/church-leadership/${superAdmin.id}`)
      .send({ role: "secretary" });
    assert.equal(protectedRole.status, 403);
    const superAdminOverview = await superAdminAgent.get(
      "/api/v1/church-leadership",
    );
    assert.equal(superAdminOverview.status, 200);
    const superAdminAssigned = await superAdminAgent
      .put(`/api/v1/church-leadership/${outsideCandidate.id}`)
      .send({ role: "secretary" });
    assert.equal(superAdminAssigned.status, 200);
    const superAdminRemoved = await superAdminAgent.delete(
      `/api/v1/church-leadership/${outsideCandidate.id}`,
    );
    assert.equal(superAdminRemoved.status, 200);

    const removed = await adminAgent.delete(
      `/api/v1/church-leadership/${candidate.id}`,
    );
    assert.equal(removed.status, 200);
    assert.equal(removed.body.data.user.role, "member");

    const oldSessionAfterRemoval = await candidateAgent.get("/api/v1/auth/users");
    assert.equal(oldSessionAfterRemoval.status, 403);

    const finalOverview = await adminAgent.get("/api/v1/church-leadership");
    assert.equal(finalOverview.status, 200);
    assert.deepEqual(
      finalOverview.body.data.history
        .filter((entry) => entry.userId === candidate.id && entry.cellId === null)
        .map((entry) => entry.action)
        .sort(),
      ["assigned", "reassigned", "removed"],
    );
    assert.deepEqual(
      finalOverview.body.data.history
        .filter((entry) => entry.userId === candidate.id && entry.cellId === cellId)
        .map((entry) => entry.action)
        .sort(),
      ["assigned", "assigned", "removed", "removed"],
    );
  } finally {
    const placeholders = users.map(() => "?").join(", ");
    await pool.execute(
      `DELETE FROM church_leadership_history WHERE member_email IN (${placeholders})`,
      users.map((user) => user.email),
    );
    if (cellId) {
      await pool.execute("DELETE FROM cells WHERE id = ?", [cellId]);
    }
    await pool.execute(
      `DELETE FROM users WHERE id IN (${placeholders})`,
      users.map((user) => user.id),
    );
  }
});
