import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";
import { dateKey, getDateParts } from "../src/services/birthdayDate.js";
import { getBirthdayPostContent } from "../src/services/birthdayContent.js";

after(async () => {
  await pool.end();
});

test("birthday scheduling uses Africa/Blantyre calendar dates across midnight", () => {
  const beforeBlantyreMidnight = new Date("2026-12-28T21:59:59.000Z");
  const afterBlantyreMidnight = new Date("2026-12-28T22:00:00.000Z");

  assert.equal(dateKey(getDateParts(beforeBlantyreMidnight)), "2026-12-28");
  assert.equal(dateKey(getDateParts(afterBlantyreMidnight)), "2026-12-29");
});

test("birthday auto-post uses content saved within seven days before the birthday", () => {
  const birthdayDate = "2026-12-29";
  const member = {
    fullName: "Birthday Test",
    birthdayPhoto: "data:image/jpeg;base64,photo",
    birthdayCaption: "A saved birthday caption.",
    birthdayContentUpdatedAt: new Date("2025-12-27T22:00:00.000Z"),
  };

  assert.deepEqual(getBirthdayPostContent(member, birthdayDate), {
    photo: null,
    caption:
      "Today we celebrate Birthday Test! Wishing you a joyful birthday and a blessed year ahead.",
  });
  assert.deepEqual(
    getBirthdayPostContent(
      { ...member, birthdayContentUpdatedAt: new Date("2026-12-28T21:59:00.000Z") },
      birthdayDate,
    ),
    {
      photo: member.birthdayPhoto,
      caption: member.birthdayCaption,
    },
  );
  // Seven days before the birthday in Blantyre (2026-12-22 00:00 = 2026-12-21 22:00 UTC).
  assert.deepEqual(
    getBirthdayPostContent(
      { ...member, birthdayContentUpdatedAt: new Date("2026-12-21T22:00:00.000Z") },
      birthdayDate,
    ),
    {
      photo: member.birthdayPhoto,
      caption: member.birthdayCaption,
    },
  );
  assert.deepEqual(
    getBirthdayPostContent(
      { ...member, birthdayContentUpdatedAt: new Date("2026-12-21T21:59:59.000Z") },
      birthdayDate,
    ),
    {
      photo: null,
      caption:
        "Today we celebrate Birthday Test! Wishing you a joyful birthday and a blessed year ahead.",
    },
  );
});

test("members can view active birthdays and react to birthday posts", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `birthday-${suffix}@example.test`;
  const password = "BirthdayTestPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const [userInsert] = await pool.execute(
    `INSERT INTO users (
      full_name, email, phone, student_id, department, programme,
      year_of_study, cell_group, password_hash, role
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "Birthday Test",
      email,
      "0999000000",
      `BDAY-${suffix}`.slice(0, 64),
      "Media Team",
      "Computer Science",
      "Third Year",
      "Philadelphia",
      passwordHash,
      "member",
    ],
  );
  const birthdayDate = dateKey(getDateParts());
  let postId;

  try {
    const [postInsert] = await pool.execute(
      `INSERT INTO birthday_posts
         (user_id, birthday_date, member_name, photo, caption)
       VALUES (?, ?, ?, ?, ?)`,
      [
        String(userInsert.insertId),
        birthdayDate,
        "Birthday Test",
        null,
        "Celebrating today!",
      ],
    );
    postId = String(postInsert.insertId);

    const agent = request.agent(app);
    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email, password });
    assert.equal(login.status, 200);

    const unauthorized = await request(app).get("/api/v1/birthdays/active");
    assert.equal(unauthorized.status, 401);

    const active = await agent.get("/api/v1/birthdays/active");
    assert.equal(active.status, 200);
    const birthday = active.body.data.find((post) => post.id === postId);
    assert.equal(birthday.memberName, "Birthday Test");
    assert.equal(birthday.caption, "Celebrating today!");
    assert.equal(birthday.likeCount, 0);
    assert.equal(birthday.commentCount, 0);

    const like = await agent.put(`/api/v1/birthdays/${postId}/like`);
    assert.equal(like.status, 200);
    assert.equal(like.body.data.likeCount, 1);
    assert.equal(like.body.data.liked, true);

    const comment = await agent
      .post(`/api/v1/birthdays/${postId}/comments`)
      .send({ body: "  Happy birthday!  " });
    assert.equal(comment.status, 201);
    assert.equal(comment.body.data.body, "Happy birthday!");
    assert.equal(comment.body.data.memberName, "Birthday Test");

    const comments = await agent.get(
      `/api/v1/birthdays/${postId}/comments`,
    );
    assert.equal(comments.status, 200);
    assert.equal(comments.body.data.length, 1);

    const invalidComment = await agent
      .post(`/api/v1/birthdays/${postId}/comments`)
      .send({ body: "  " });
    assert.equal(invalidComment.status, 400);

    const subscription = await agent
      .post("/api/v1/push/subscriptions")
      .send({
        platform: "web",
        subscription: {
          endpoint: "https://push.example.test/device",
          keys: { p256dh: "sample-p256dh", auth: "sample-auth" },
        },
      });
    assert.equal(subscription.status, 201);

    const deletedSubscription = await agent
      .delete("/api/v1/push/subscriptions")
      .send({
        platform: "web",
        subscription: {
          endpoint: "https://push.example.test/device",
          keys: { p256dh: "sample-p256dh", auth: "sample-auth" },
        },
      });
    assert.equal(deletedSubscription.status, 200);
    assert.equal(deletedSubscription.body.data.removed, true);
  } finally {
    if (postId) {
      await pool.execute(
        "DELETE FROM birthday_post_comments WHERE post_id = ?",
        [postId],
      );
      await pool.execute("DELETE FROM birthday_post_likes WHERE post_id = ?", [
        postId,
      ]);
      await pool.execute("DELETE FROM birthday_posts WHERE id = ?", [postId]);
    }
    await pool.execute("DELETE FROM users WHERE id = ?", [userInsert.insertId]);
  }
});
