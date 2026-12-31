import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deliverPasswordResetEmail,
  isPasswordResetEmailConfigured,
} from "../src/services/passwordReset.js";

const envKeys = [
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "RESEND_EMAIL_FROM",
  "RESEND_FROM",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_SECURE",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
];

async function withEnv(values, callback) {
  const previous = Object.fromEntries(
    envKeys.map((key) => [key, process.env[key]]),
  );
  for (const key of envKeys) {
    if (values[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = values[key];
    }
  }
  try {
    return await callback();
  } finally {
    for (const key of envKeys) {
      if (previous[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous[key];
      }
    }
  }
}

test("password reset email supports Resend and SMTP configuration", async () => {
  await withEnv({}, async () => {
    assert.equal(isPasswordResetEmailConfigured(), false);
    const originalWarn = console.warn;
    console.warn = () => {};
    try {
      const result = await deliverPasswordResetEmail({
        to: "member@example.test",
        fullName: "Member",
        resetUrl: "http://localhost:5173/reset-password?token=test",
      });
      assert.deepEqual(result, {
        delivered: false,
        provider: "none",
        reason: "not_configured",
      });
    } finally {
      console.warn = originalWarn;
    }
  });

  await withEnv(
    { RESEND_API_KEY: "re_test", EMAIL_FROM: "MustAG <no-reply@example.test>" },
    () => {
      assert.equal(isPasswordResetEmailConfigured(), true);
    },
  );

  await withEnv(
    {
      SMTP_HOST: "smtp.gmail.com",
      SMTP_USER: "mustag@example.test",
      SMTP_PASS: "app-password",
    },
    () => {
      assert.equal(isPasswordResetEmailConfigured(), true);
    },
  );
});
