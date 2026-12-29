import assert from "node:assert/strict";
import { test } from "node:test";
import { getBirthdayStatus } from "../src/lib/birthdayStatus.js";

test("birthday reminder covers New Year's Eve for a January 1 birthday", () => {
  assert.deepEqual(
    getBirthdayStatus("2000-01-01", new Date("2026-12-31T12:00:00.000Z")),
    {
      isPromptDay: true,
      isBirthday: false,
      dateKey: "2026-12-31",
    },
  );
});

test("birthday status switches from reminder day to birthday at Blantyre midnight", () => {
  assert.deepEqual(
    getBirthdayStatus("2000-01-01", new Date("2026-12-31T21:59:59.000Z")),
    {
      isPromptDay: true,
      isBirthday: false,
      dateKey: "2026-12-31",
    },
  );
  assert.deepEqual(
    getBirthdayStatus("2000-01-01", new Date("2026-12-31T22:00:00.000Z")),
    {
      isPromptDay: false,
      isBirthday: true,
      dateKey: "2027-01-01",
    },
  );
});
