export const LIVE_SERVICE_TIME_ZONE = "Africa/Blantyre";

export function normalizeLiveServiceDateTime(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const normalized = value.trim();
  const match = normalized.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/,
  );
  if (!match) return null;
  const [, year, month, day, hour, minute, second = "00"] = match;
  const parsed = new Date(
    `${year}-${month}-${day}T${hour}:${minute}:${second}`,
  );
  if (Number.isNaN(parsed.getTime())) return null;
  const [offsetHour, offsetMinute] = getAfricaBlantyreOffset(parsed);
  const utc = new Date(
    parsed.getTime() -
      (offsetHour * 60 + offsetMinute) * 60 * 1000,
  );
  return utc;
}

function getAfricaBlantyreOffset(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: LIVE_SERVICE_TIME_ZONE,
    timeZoneName: "shortOffset",
  }).formatToParts(date);
  const name = parts.find((part) => part.type === "timeZoneName")?.value || "GMT+2";
  const match = name.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return [2, 0];
  const sign = match[1] === "-" ? -1 : 1;
  return [sign * Number(match[2]), sign * Number(match[3] || 0)];
}
