import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import pool from "../src/db/pool.js";
import { createBirthdayPost } from "../src/models/birthdayRepository.js";
import { dateKey, getDateParts } from "../src/services/birthdayDate.js";

after(async () => {
  await pool.end();
});

test("community managers can manage shared content while members cannot", async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const password = "CommunityContentPassword123!";
  const passwordHash = await bcrypt.hash(password, 4);
  const createAccount = async (role, studentPrefix) => {
    const [result] = await pool.execute(
      `INSERT INTO users (
        full_name, email, phone, student_id, department, programme,
        year_of_study, cell_group, password_hash, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `${role} ${suffix}`,
        `${studentPrefix}-${suffix}@example.test`,
        `099${role === "member" ? "2" : "1"}${String(Date.now()).slice(-6)}`,
        `${studentPrefix}-${suffix}`.slice(0, 64),
        "Community",
        "Community Studies",
        "Third Year",
        "Philadelphia",
        passwordHash,
        role,
      ],
    );
    return {
      id: String(result.insertId),
      fullName: `${role} ${suffix}`,
      email: `${studentPrefix}-${suffix}@example.test`,
    };
  };

  const manager = await createAccount("church-admin", "manager");
  const member = await createAccount("member", "member");
  let serviceId;
  let birthdayRecordId;
  let birthdayPostId;
  let semesterId;

  try {
    const today = dateKey(getDateParts());
    const [service] = await pool.execute(
      `INSERT INTO role_records (section, created_by_role, payload)
       VALUES ('services', 'secretary', ?)`,
      [
        JSON.stringify({
          title: "Original service",
          date: today,
          semester: "Community test semester",
        }),
      ],
    );
    serviceId = String(service.insertId);
    const [birthdayRecord] = await pool.execute(
      `INSERT INTO role_records (section, created_by_role, payload)
       VALUES ('birthdays', 'secretary', ?)`,
      [JSON.stringify({ title: "Birthday member", body: "Original message" })],
    );
    birthdayRecordId = String(birthdayRecord.insertId);

    const [semester] = await pool.execute(
      `INSERT INTO academic_semesters
         (name, starts_at, ends_at, academic_year, is_active)
       VALUES (?, ?, ?, ?, TRUE)
       ON DUPLICATE KEY UPDATE is_active = TRUE`,
      [`Community test ${suffix}`, today, today, "2026/2027"],
    );
    semesterId = String(semester.insertId);

    const [birthdayPost] = await pool.execute(
      `INSERT INTO birthday_posts
         (user_id, birthday_date, member_name, photo, caption)
       VALUES (?, ?, ?, NULL, ?)`,
      [member.id, today, member.fullName, "Original caption"],
    );
    birthdayPostId = String(birthdayPost.insertId);

    const managerSession = request.agent(app);
    const memberSession = request.agent(app);
    const managerLogin = await managerSession
      .post("/api/v1/auth/login")
      .send({ email: manager.email, password });
    const memberLogin = await memberSession
      .post("/api/v1/auth/login")
      .send({ email: member.email, password });
    assert.equal(managerLogin.status, 200);
    assert.equal(memberLogin.status, 200);

    const updatedService = await managerSession
      .patch(`/api/v1/records/services/${serviceId}`)
      .send({
        payload: {
          title: "Updated service",
          date: today,
          semester: "Community test semester",
          convenerId: manager.id,
          convenerName: manager.fullName,
        },
      });
    assert.equal(updatedService.status, 200);
    assert.equal(updatedService.body.data.title, "Updated service");

    const deniedServiceEdit = await memberSession
      .patch(`/api/v1/records/services/${serviceId}`)
      .send({ payload: { title: "Unauthorized edit" } });
    assert.equal(deniedServiceEdit.status, 403);

    const updatedBirthday = await managerSession
      .patch(`/api/v1/records/birthdays/${birthdayRecordId}`)
      .send({
        payload: { title: "Updated birthday member", body: "Updated message" },
      });
    assert.equal(updatedBirthday.status, 200);
    assert.equal(updatedBirthday.body.data.title, "Updated birthday member");

    const deniedBirthdayDelete = await memberSession.delete(
      `/api/v1/records/birthdays/${birthdayRecordId}`,
    );
    assert.equal(deniedBirthdayDelete.status, 403);

    const initialBirthdayEngagement = await memberSession.get(
      `/api/v1/birthdays/records/engagement?recordIds=${birthdayRecordId}`,
    );
    assert.equal(initialBirthdayEngagement.status, 200);
    assert.deepEqual(initialBirthdayEngagement.body.data[0], {
      recordId: birthdayRecordId,
      likeCount: 0,
      liked: false,
      commentCount: 0,
    });

    const birthdayLike = await memberSession.put(
      `/api/v1/birthdays/records/${birthdayRecordId}/like`,
    );
    assert.equal(birthdayLike.status, 200);
    assert.equal(birthdayLike.body.data.likeCount, 1);
    assert.equal(birthdayLike.body.data.liked, true);

    const birthdayComment = await memberSession
      .post(`/api/v1/birthdays/records/${birthdayRecordId}/comments`)
      .send({ body: "  Happy birthday!  " });
    assert.equal(birthdayComment.status, 201);
    assert.equal(birthdayComment.body.data.body, "Happy birthday!");

    const birthdayComments = await memberSession.get(
      `/api/v1/birthdays/records/${birthdayRecordId}/comments`,
    );
    assert.equal(birthdayComments.status, 200);
    assert.equal(birthdayComments.body.data.length, 1);
    assert.equal(birthdayComments.body.data[0].memberName, member.fullName);

    const unlikedBirthday = await memberSession.delete(
      `/api/v1/birthdays/records/${birthdayRecordId}/like`,
    );
    assert.equal(unlikedBirthday.status, 200);
    assert.equal(unlikedBirthday.body.data.likeCount, 0);

    const updatedPost = await managerSession
      .patch(`/api/v1/birthdays/${birthdayPostId}`)
      .send({ caption: "Updated caption", photo: null });
    assert.equal(updatedPost.status, 200);
    assert.equal(updatedPost.body.data.caption, "Updated caption");

    const memberEditedPost = await memberSession
      .patch(`/api/v1/birthdays/${birthdayPostId}`)
      .send({ caption: "My birthday update", photo: null });
    assert.equal(memberEditedPost.status, 200);
    assert.equal(memberEditedPost.body.data.caption, "My birthday update");

    const deletedPost = await managerSession.delete(
      `/api/v1/birthdays/${birthdayPostId}`,
    );
    assert.equal(deletedPost.status, 200);
    const [hiddenRows] = await pool.execute(
      "SELECT is_hidden FROM birthday_posts WHERE id = ?",
      [birthdayPostId],
    );
    assert.equal(Number(hiddenRows[0].is_hidden), 1);
    assert.equal(
      await createBirthdayPost(
        { id: member.id, fullName: member.fullName },
        today,
      ),
      null,
    );

    const deletedService = await managerSession.delete(
      `/api/v1/records/services/${serviceId}`,
    );
    assert.equal(deletedService.status, 200);
    const deletedBirthday = await managerSession.delete(
      `/api/v1/records/birthdays/${birthdayRecordId}`,
    );
    assert.equal(deletedBirthday.status, 200);
  } finally {
    if (birthdayPostId) {
      await pool.execute("DELETE FROM birthday_post_comments WHERE post_id = ?", [
        birthdayPostId,
      ]);
      await pool.execute("DELETE FROM birthday_post_likes WHERE post_id = ?", [
        birthdayPostId,
      ]);
      await pool.execute(
        "DELETE FROM birthday_posts WHERE id = ?",
        [birthdayPostId],
      );
    }
    if (serviceId) {
      await pool.execute("DELETE FROM role_records WHERE id = ?", [serviceId]);
    }
    if (birthdayRecordId) {
      await pool.execute("DELETE FROM role_records WHERE id = ?", [
        birthdayRecordId,
      ]);
    }
    if (semesterId) {
      await pool.execute("DELETE FROM academic_semesters WHERE id = ?", [
        semesterId,
      ]);
    }
    await pool.execute("DELETE FROM users WHERE id IN (?, ?)", [
      manager.id,
      member.id,
    ]);
  }
});
