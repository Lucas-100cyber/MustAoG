import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

after(async () => {
  await pool.end();
});

test("cell members interact, cell officers manage activities, and cell admins oversee all cells", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const cellName = `Cell test ${suffix}`.slice(0, 100);
  const password = "CellCommunityPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const users = [];

  async function addUser(role, name, cellGroup) {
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

  const member = await addUser("member", "Cell Member One", cellName);
  const secretary = await addUser("member", "Cell Member Two", cellName);
  const treasurer = await addUser("member", "Cell Member Three", cellName);
  const outsider = await addUser("member", "Other Cell Member", `Other ${cellName}`);
  const cellAdmin = await addUser("cell-admin", "Cell Administrator", null);
  const cellAgents = new Map();

  async function agentFor(user) {
    if (cellAgents.has(user.email)) return cellAgents.get(user.email);
    const agent = request.agent(app);
    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email: user.email, password });
    assert.equal(login.status, 200);
    cellAgents.set(user.email, agent);
    return agent;
  }

  try {
    const memberAgent = await agentFor(member);
    const secretaryAgent = await agentFor(secretary);
    const treasurerAgent = await agentFor(treasurer);
    const outsiderAgent = await agentFor(outsider);
    const cellAdminAgent = await agentFor(cellAdmin);

    const initial = await memberAgent.get("/api/v1/cells/mine");
    assert.equal(initial.status, 200);
    assert.equal(initial.body.data.cell.name, cellName);
    assert.equal(initial.body.data.members.length, 3);

    const cellAdminCellDenied = await cellAdminAgent.get("/api/v1/cells/mine");
    assert.equal(cellAdminCellDenied.status, 403);
    const cellAdminOverview = await cellAdminAgent.get("/api/v1/cells/admin");
    assert.equal(cellAdminOverview.status, 200);
    assert.ok(cellAdminOverview.body.data.some((item) => item.name === cellName));
    const memberAdminRouteDenied = await memberAgent.get("/api/v1/cells/admin");
    assert.equal(memberAdminRouteDenied.status, 403);

    const deniedAnnouncement = await memberAgent
      .post("/api/v1/cells/mine/posts")
      .send({ type: "announcement", title: "Not allowed", body: "Member post" });
    assert.equal(deniedAnnouncement.status, 403);

    const deniedEvent = await memberAgent
      .post("/api/v1/cells/mine/events")
      .send({
        title: "Not allowed",
        semester: "Semester 1",
        startsAt: "2026-03-20T14:30",
      });
    assert.equal(deniedEvent.status, 403);

    const story = await memberAgent
      .post("/api/v1/cells/mine/posts")
      .send({ type: "story", title: "A cell story", body: "Glad to be together." });
    assert.equal(story.status, 201);

    const comment = await secretaryAgent
      .post(`/api/v1/cells/posts/${story.body.data.id}/comments`)
      .send({ body: "Thanks for sharing." });
    assert.equal(comment.status, 201);
    const outsideComment = await outsiderAgent.get(
      `/api/v1/cells/posts/${story.body.data.id}/comments`,
    );
    assert.equal(outsideComment.status, 404);

    const contribution = await memberAgent
      .post("/api/v1/cells/mine/contributions")
      .send({ amount: 25.5, note: "Semester offering" });
    assert.equal(contribution.status, 201);
    assert.match(contribution.body.data.notice, /no payment was processed/);
    const memberContributionView = await memberAgent.get("/api/v1/cells/mine");
    assert.equal(memberContributionView.body.data.contributionView, "mine");
    assert.equal(
      memberContributionView.body.data.contributions[0].userId,
      member.id,
    );

    const directory = await cellAdminAgent.get("/api/v1/cells/admin");
    assert.equal(directory.status, 200);
    const cell = directory.body.data.find((item) => item.name === cellName);
    assert.ok(cell);

    const assigned = await cellAdminAgent
      .put(`/api/v1/cells/admin/cells/${cell.id}/leaders`)
      .send({
        leaders: {
          chair: member.id,
          secretary: secretary.id,
          treasurer: treasurer.id,
        },
      });
    assert.equal(assigned.status, 200);

    const duplicateLeader = await cellAdminAgent
      .put(`/api/v1/cells/admin/cells/${cell.id}/leaders`)
      .send({
        leaders: {
          chair: member.id,
          secretary: member.id,
          treasurer: treasurer.id,
        },
      });
    assert.equal(duplicateLeader.status, 400);
    const outsiderLeader = await cellAdminAgent
      .put(`/api/v1/cells/admin/cells/${cell.id}/leaders`)
      .send({
        leaders: {
          chair: outsider.id,
          secretary: secretary.id,
          treasurer: treasurer.id,
        },
      });
    assert.equal(outsiderLeader.status, 400);

    const announcement = await secretaryAgent
      .post("/api/v1/cells/mine/posts")
      .send({ type: "announcement", title: "Cell update", body: "Meet Friday." });
    assert.equal(announcement.status, 201);

    const event = await memberAgent
      .post("/api/v1/cells/mine/events")
      .send({
        title: "Cell gathering",
        semester: "Semester 1 2026",
        startsAt: "2026-03-20T14:30",
      });
    assert.equal(event.status, 201);

    const treasurerView = await treasurerAgent.get("/api/v1/cells/mine");
    assert.equal(treasurerView.body.data.contributionView, "cell");
    assert.equal(treasurerView.body.data.contributions.length, 1);
    assert.equal(treasurerView.body.data.events.length, 1);

    const cellAdminActivityDenied = await cellAdminAgent
      .post("/api/v1/cells/mine/posts")
      .send({ type: "story", title: "No activity access", body: "Denied." });
    assert.equal(cellAdminActivityDenied.status, 403);
    const cellAdminEventDenied = await cellAdminAgent
      .post("/api/v1/cells/mine/events")
      .send({
        title: "No activity access",
        semester: "Semester 1 2026",
        startsAt: "2026-03-20T14:30",
      });
    assert.equal(cellAdminEventDenied.status, 403);

    const broadcast = await cellAdminAgent
      .post(`/api/v1/cells/admin/cells/${cell.id}/notifications`)
      .send({ title: "Cell update", body: "Please check your cell calendar." });
    assert.equal(broadcast.status, 201);
    assert.equal(broadcast.body.data.broadcast.title, "Cell update");

    const memberAfterBroadcast = await memberAgent.get("/api/v1/cells/mine");
    assert.equal(memberAfterBroadcast.body.data.broadcasts.length, 1);

    const memberAdminStillDenied = await memberAgent.get("/api/v1/cells/admin");
    assert.equal(memberAdminStillDenied.status, 403);
  } finally {
    const userPlaceholders = users.map(() => "?").join(", ");
    await pool.execute(
      `DELETE FROM users WHERE id IN (${userPlaceholders})`,
      users.map((user) => user.id),
    );
    await pool.execute("DELETE FROM cells WHERE name IN (?, ?)", [
      cellName,
      `Other ${cellName}`,
    ]);
  }
});
