import assert from "node:assert/strict";
import { test } from "node:test";
import { getBirthdayStatus } from "../src/lib/birthdayStatus.js";

test("birthday reminder covers New Year's Eve for a January 1 birthday", () => {
  const status = getBirthdayStatus(
    "2000-01-01",
    new Date("2026-12-31T12:00:00.000Z"),
  );
  assert.equal(status.isPromptDay, true);
  assert.equal(status.isBirthday, false);
  assert.equal(status.isReminderWindow, true);
  assert.equal(status.daysUntil, 1);
  assert.equal(status.dateKey, "2026-12-31");
});

test("birthday status switches from reminder day to birthday at Blantyre midnight", () => {
  const before = getBirthdayStatus(
    "2000-01-01",
    new Date("2026-12-31T21:59:59.000Z"),
  );
  assert.equal(before.isPromptDay, true);
  assert.equal(before.isBirthday, false);
  assert.equal(before.daysUntil, 1);
  assert.equal(before.dateKey, "2026-12-31");

  const after = getBirthdayStatus(
    "2000-01-01",
    new Date("2026-12-31T22:00:00.000Z"),
  );
  assert.equal(after.isPromptDay, false);
  assert.equal(after.isBirthday, true);
  assert.equal(after.isReminderWindow, true);
  assert.equal(after.daysUntil, 0);
  assert.equal(after.dateKey, "2027-01-01");
});

test("birthday preparation opens seven days before and closes after the birthday", () => {
  const sevenDaysBefore = getBirthdayStatus(
    "2000-05-10",
    new Date("2026-05-03T10:00:00.000Z"),
  );
  assert.equal(sevenDaysBefore.isPromptDay, true);
  assert.equal(sevenDaysBefore.daysUntil, 7);

  const eightDaysBefore = getBirthdayStatus(
    "2000-05-10",
    new Date("2026-05-02T10:00:00.000Z"),
  );
  assert.equal(eightDaysBefore.isPromptDay, false);
  assert.equal(eightDaysBefore.isReminderWindow, false);
  assert.equal(eightDaysBefore.daysUntil, 8);

  const dayAfter = getBirthdayStatus(
    "2000-05-10",
    new Date("2026-05-11T10:00:00.000Z"),
  );
  assert.equal(dayAfter.isBirthday, false);
  assert.equal(dayAfter.isPromptDay, false);
  assert.equal(dayAfter.isReminderWindow, false);
  assert.equal(dayAfter.daysUntil, 364);
});
