import {
  getPersonalRecord,
  personalKinds,
  savePersonalRecord,
} from "../models/personalRepository.js";

export async function getPersonalData(request, response) {
  const kind = String(request.params.kind || "");
  if (!personalKinds.has(kind)) {
    return response.status(404).json({ error: "Unknown personal data type." });
  }
  const record = await getPersonalRecord(request.user.id, kind);
  return response.status(200).json({ data: record });
}

export async function putPersonalData(request, response) {
  const kind = String(request.params.kind || "");
  if (!personalKinds.has(kind)) {
    return response.status(404).json({ error: "Unknown personal data type." });
  }
  const data = request.body?.data;
  if (data === null || typeof data !== "object") {
    return response.status(400).json({ error: "Personal data must be an object or array." });
  }
  const serialized = JSON.stringify(data);
  if (Buffer.byteLength(serialized, "utf8") > 750_000) {
    return response.status(413).json({
      error: "Personal data is too large to sync. Remove large images and try again.",
    });
  }
  const saved = await savePersonalRecord(request.user.id, kind, data);
  return response.status(200).json({ data: saved });
}
