import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import app from "../src/app.js";

test("GET /api/v1/health responds with an OK status", async () => {
  const response = await request(app).get("/api/v1/health");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: "ok" });
});

test("record endpoints require a signed-in user", async () => {
  const response = await request(app).get("/api/v1/records/not-a-section");

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { error: "Authentication required." });
});

test("record writes require a signed-in user", async () => {
  const response = await request(app)
    .post("/api/v1/records/announcements")
    .send({ payload: { title: "Test" } });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { error: "Authentication required." });
});
