const birthdayTimeZone = "Africa/Blantyre";

export function getBirthdayStatus(dateOfBirth, referenceDate = new Date()) {
  if (!dateOfBirth) return null;
  const today = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(today.getTime())) return null;
  const todayParts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: birthdayTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(today)
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  );

  let month;
  let day;
  if (dateOfBirth instanceof Date) {
    if (Number.isNaN(dateOfBirth.getTime())) return null;
    month = dateOfBirth.getMonth();
    day = dateOfBirth.getDate();
  } else {
    const dateText = String(dateOfBirth).trim();
    const isoMatch = dateText.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const slashMatch = dateText.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-]\d{2,4})?/);
    if (isoMatch) {
      month = Number(isoMatch[2]) - 1;
      day = Number(isoMatch[3]);
    } else if (slashMatch) {
      month = Number(slashMatch[1]) - 1;
      day = Number(slashMatch[2]);
    } else {
      const birth = new Date(dateText);
      if (Number.isNaN(birth.getTime())) return null;
      month = birth.getMonth();
      day = birth.getDate();
    }
  }

  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  const todayUtc = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day);
  let birthdayUtc = Date.UTC(todayParts.year, month, day);
  let birthday = new Date(birthdayUtc);
  if (birthday.getUTCMonth() !== month || birthday.getUTCDate() !== day) {
    return null;
  }
  if (birthdayUtc < todayUtc) {
    birthdayUtc = Date.UTC(todayParts.year + 1, month, day);
    birthday = new Date(birthdayUtc);
    if (birthday.getUTCMonth() !== month || birthday.getUTCDate() !== day) {
      return null;
    }
  }
  const daysUntil = Math.round((birthdayUtc - todayUtc) / (24 * 60 * 60 * 1000));
  // Users can prepare their birthday post from seven days before their
  // birthday through the birthday itself.
  const isPromptDay = daysUntil >= 1 && daysUntil <= 7;
  const isBirthday = daysUntil === 0;
  const isReminderWindow = daysUntil >= 0 && daysUntil <= 7;
  const dateKey = `${todayParts.year}-${String(todayParts.month).padStart(2, "0")}-${String(todayParts.day).padStart(2, "0")}`;
  return { isPromptDay, isBirthday, isReminderWindow, daysUntil, dateKey };
}
