import { addDays, dateKey, getDateParts } from "./birthdayDate.js";

export function getBirthdayPostContent(user, birthdayDate) {
  const [year, month, day] = birthdayDate.split("-").map(Number);
  const birthdayParts = { year, month, day };
  const windowStart = dateKey(addDays(birthdayParts, -7));
  const savedDate = user.birthdayContentUpdatedAt
    ? dateKey(getDateParts(new Date(user.birthdayContentUpdatedAt)))
    : null;
  const hasCurrentBirthdayContent =
    savedDate !== null &&
    savedDate >= windowStart &&
    savedDate <= birthdayDate;
  const defaultCaption = `Today we celebrate ${user.fullName}! Wishing you a joyful birthday and a blessed year ahead.`;

  return {
    photo: hasCurrentBirthdayContent ? user.birthdayPhoto || null : null,
    caption:
      (hasCurrentBirthdayContent && user.birthdayCaption?.trim()) ||
      defaultCaption,
  };
}
