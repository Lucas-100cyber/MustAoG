import { addDays, dateKey, getDateParts } from "./birthdayDate.js";

export function getServiceDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return value;
}

export function isServiceCheckInOpen(serviceDate, now = new Date()) {
  const date = getServiceDateKey(serviceDate);
  if (!date) return false;
  const [year, month, day] = date.split("-").map(Number);
  const today = dateKey(getDateParts(now));
  const lastCheckInDate = dateKey(addDays({ year, month, day }, 5));
  return today >= date && today <= lastCheckInDate;
}

export function shouldArchiveService(serviceDate, now = new Date()) {
  const date = getServiceDateKey(serviceDate);
  return Boolean(date && date < dateKey(getDateParts(now)));
}
