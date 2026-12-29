import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";

after(async () => {
  await pool.end();
});

test("members can persist service likes, comments, and showcase registrations", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `service-engagement-${suffix}@example.test`;
  const password = "ServiceEngagementPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [userInsert] = await pool.execute(
    `INSERT INTO users (
      full_name, email, phone, student_id, department, programme,
      year_of_study, cell_group, password_hash, role
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "Engagement Test",
      email,
      "0999000000",
      `ENGAGEMENT-${suffix}`.slice(0, 64),
      "Media Team",
      "Computer Science",
      "Third Year",
      "Philadelphia",
      passwordHash,
      "member",
    ],
  );

  let serviceId;
  try {
    const [serviceInsert] = await pool.execute(
      `INSERT INTO role_records (section, created_by_role, payload)
       VALUES ('services', 'secretary', ?)`,
      [
        JSON.stringify({
          title: `Engagement test service ${suffix}`,
          convenerId: String(userInsert.insertId),
          convenerName: "Test Convener",
        }),
      ],
    );
    serviceId = String(serviceInsert.insertId);

    const agent = request.agent(app);
    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email, password });
    assert.equal(login.status, 200);

    const unauthenticated = await request(app).get(
      `/api/v1/service-engagement?serviceIds=${serviceId}`,
    );
    assert.equal(unauthenticated.status, 401);

    const initial = await agent.get(
      `/api/v1/service-engagement?serviceIds=${serviceId}`,
    );
    assert.equal(initial.status, 200);
    assert.deepEqual(initial.body.data[0], {
      serviceId,
      likeCount: 0,
      liked: false,
      commentCount: 0,
    });

    const liked = await agent.put(
      `/api/v1/service-engagement/${serviceId}/like`,
    );
    assert.equal(liked.status, 200);
    assert.equal(liked.body.data.likeCount, 1);
    assert.equal(liked.body.data.liked, true);

    const repeatedLike = await agent.put(
      `/api/v1/service-engagement/${serviceId}/like`,
    );
    assert.equal(repeatedLike.body.data.likeCount, 1);

    const comment = await agent
      .post(`/api/v1/service-engagement/${serviceId}/comments`)
      .send({ body: "  Looking forward to the service!  " });
    assert.equal(comment.status, 201);
    assert.equal(comment.body.data.body, "Looking forward to the service!");
    assert.equal(comment.body.data.memberName, "Engagement Test");

    const emptyComment = await agent
      .post(`/api/v1/service-engagement/${serviceId}/comments`)
      .send({ body: "   " });
    assert.equal(emptyComment.status, 400);

    const comments = await agent.get(
      `/api/v1/service-engagement/${serviceId}/comments`,
    );
    assert.equal(comments.status, 200);
    assert.equal(comments.body.data.length, 1);

    const registration = await agent
      .post("/api/v1/activity-registrations")
      .send({
        serviceId,
        memberName: "Showcase Name",
        activityName: "Spoken word performance",
        convenerId: String(userInsert.insertId),
        convenerName: "Test Convener",
      });
    assert.equal(registration.status, 201);

    const [registrationRows] = await pool.execute(
      `SELECT member_name, activity_name
       FROM service_registrations
       WHERE service_id = ? AND member_id = ?`,
      [serviceId, String(userInsert.insertId)],
    );
    assert.equal(registrationRows[0].member_name, "Showcase Name");
    assert.equal(registrationRows[0].activity_name, "Spoken word performance");

    const unliked = await agent.delete(
      `/api/v1/service-engagement/${serviceId}/like`,
    );
    assert.equal(unliked.status, 200);
    assert.equal(unliked.body.data.likeCount, 0);
    assert.equal(unliked.body.data.liked, false);
  } finally {
    if (serviceId) {
      await pool.execute("DELETE FROM service_comments WHERE service_id = ?", [
        serviceId,
      ]);
      await pool.execute("DELETE FROM service_likes WHERE service_id = ?", [
        serviceId,
      ]);
      await pool.execute("DELETE FROM service_registrations WHERE service_id = ?", [
        serviceId,
      ]);
      await pool.execute("DELETE FROM role_records WHERE id = ?", [serviceId]);
    }
    await pool.execute("DELETE FROM users WHERE id = ?", [userInsert.insertId]);
  }
});
