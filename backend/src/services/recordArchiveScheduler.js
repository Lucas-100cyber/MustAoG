import { archiveExpiredRecords } from "../models/recordRepository.js";
import { expireOldLiveServices } from "../models/liveServiceRepository.js";

export async function runRecordArchiveScheduler(now = new Date()) {
  return archiveExpiredRecords(now);
}

export function startRecordArchiveScheduler() {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runRecordArchiveScheduler();
      await expireOldLiveServices();
      if (
        result.archivedServices ||
        result.archivedAnnouncements ||
        result.purgedArchives
      ) {
        console.info("Record archive maintenance completed.", result);
      }
    } catch (error) {
      console.error("Record archive maintenance failed.", error);
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(tick, 5 * 60 * 1000);
  timer.unref();
  return () => clearInterval(timer);
}
