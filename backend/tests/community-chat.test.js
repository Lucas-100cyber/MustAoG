import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

after(async () => {
  await pool.end();
});

test("community chat is authenticated and scoped to fellowship, cell, and department membership", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const cellName = `Chat cell ${suffix}`;
  const department = `Chat department ${suffix}`;
  const password = "CommunityChatPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const users = [];

  async function addUser(role, name, userDepartment, cellGroup) {
    const email = `chat-${suffix}-${users.length}@example.test`;
    const [result] = await pool.execute(
      `INSERT INTO users (
        full_name, email, department, cell_group, password_hash, role
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [name, email, userDepartment, cellGroup, passwordHash, role],
    );
    const user = { id: String(result.insertId), email };
    users.push(user);
    return user;
  }

  const member = await addUser("member", "Chat Member", department, cellName);
  const secondDepartment = `Second ${department}`;
  await pool.execute(
    `INSERT INTO user_departments (user_id, department) VALUES (?, ?), (?, ?)`,
    [member.id, department, member.id, secondDepartment],
  );
  const departmentPeer = await addUser("member", "Department Peer", department, null);
  const outsider = await addUser("member", "Chat Outsider", `Other ${department}`, null);
  const cellAdmin = await addUser("cell-admin", "Chat Cell Admin", null, null);

  async function login(user) {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/v1/auth/login")
      .send({ email: user.email, password });
    assert.equal(response.status, 200);
    return agent;
  }

  try {
    const memberAgent = await login(member);
    const peerAgent = await login(departmentPeer);
    const outsiderAgent = await login(outsider);
    const adminAgent = await login(cellAdmin);
    const unauthenticatedGroups = await request(app).get("/api/v1/community-chat/groups");
    assert.equal(unauthenticatedGroups.status, 401);

    const groupResponse = await memberAgent.get("/api/v1/community-chat/groups");
    assert.equal(groupResponse.status, 200);
    assert.deepEqual(
      groupResponse.body.data.map((group) => group.scopeType).sort(),
      ["cell", "department", "department", "fellowship"],
    );
    assert.deepEqual(
      groupResponse.body.data
        .filter((group) => group.scopeType === "department")
        .map((group) => group.scopeValue)
        .sort(),
      [department, secondDepartment].sort(),
    );

    const departmentPath =
      `/api/v1/community-chat/groups/department/${encodeURIComponent(department)}/messages`;
    const sent = await memberAgent.post(departmentPath).send({ body: "Hello department." });
    assert.equal(sent.status, 201);
    assert.equal(sent.body.data.body, "Hello department.");
    assert.equal(sent.body.data.authorId, member.id);

    const peerMessages = await peerAgent.get(departmentPath);
    assert.equal(peerMessages.status, 200);
    assert.equal(peerMessages.body.data.at(-1).body, "Hello department.");
    const outsiderMessages = await outsiderAgent.get(departmentPath);
    assert.equal(outsiderMessages.status, 403);
    const outsiderPost = await outsiderAgent.post(departmentPath).send({ body: "Not allowed." });
    assert.equal(outsiderPost.status, 403);

    const secondDepartmentPath =
      `/api/v1/community-chat/groups/department/${encodeURIComponent(secondDepartment)}/messages`;
    const secondDepartmentMessage = await memberAgent
      .post(secondDepartmentPath)
      .send({ body: "Hello second department." });
    assert.equal(secondDepartmentMessage.status, 201);
    assert.equal(
      (await memberAgent.get(secondDepartmentPath)).status,
      200,
    );
    assert.equal((await peerAgent.get(secondDepartmentPath)).status, 403);

    const invalidMessage = await memberAgent.post(departmentPath).send({ body: " " });
    assert.equal(invalidMessage.status, 400);
    const tooLongMessage = await memberAgent
      .post(departmentPath)
      .send({ body: "x".repeat(2001) });
    assert.equal(tooLongMessage.status, 400);

    const fellowshipPath = "/api/v1/community-chat/groups/fellowship/mustag/messages";
    const fellowshipMessage = await memberAgent
      .post(fellowshipPath)
      .send({ body: "A message for the fellowship." });
    assert.equal(fellowshipMessage.status, 201);
    assert.equal((await outsiderAgent.get(fellowshipPath)).status, 200);

    const cellPath =
      `/api/v1/community-chat/groups/cell/${encodeURIComponent(cellName)}/messages`;
    assert.equal((await outsiderAgent.get(cellPath)).status, 403);
    assert.equal((await adminAgent.get(cellPath)).status, 403);

    const adminGroups = await adminAgent.get("/api/v1/community-chat/groups");
    assert.deepEqual(adminGroups.body.data.map((group) => group.scopeType), ["fellowship"]);
  } finally {
    const userIds = users.map((user) => user.id);
    if (userIds.length) {
      const placeholders = userIds.map(() => "?").join(", ");
      await pool.execute(
        `DELETE FROM community_chat_messages WHERE author_id IN (${placeholders})`,
        userIds,
      );
      await pool.execute(`DELETE FROM users WHERE id IN (${placeholders})`, userIds);
    }
    await pool.execute("DELETE FROM cells WHERE name = ?", [cellName]);
  }
});
