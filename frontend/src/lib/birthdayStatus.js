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
  const isBeforeThisYearsBirthday =
    month < todayParts.month - 1 ||
    (month === todayParts.month - 1 && day < todayParts.day);
  const birthdayYear = todayParts.year + (isBeforeThisYearsBirthday ? 1 : 0);
  const birthday = new Date(Date.UTC(birthdayYear, month, day));
  if (birthday.getUTCMonth() !== month || birthday.getUTCDate() !== day) {
    return null;
  }
  const oneDayBefore = new Date(birthday.getTime() - 24 * 60 * 60 * 1000);
  const isPromptDay =
    todayParts.year === oneDayBefore.getUTCFullYear() &&
    todayParts.month - 1 === oneDayBefore.getUTCMonth() &&
    todayParts.day === oneDayBefore.getUTCDate();
  const isBirthday =
    todayParts.year === birthdayYear &&
    todayParts.month - 1 === birthday.getUTCMonth() &&
    todayParts.day === birthday.getUTCDate();
  const dateKey = `${todayParts.year}-${String(todayParts.month).padStart(2, "0")}-${String(todayParts.day).padStart(2, "0")}`;
  return { isPromptDay, isBirthday, dateKey };
}
