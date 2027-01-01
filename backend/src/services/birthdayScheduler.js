import {
  createBirthdayPost,
  enqueueBirthdayPush,
  deferBirthdayPushJob,
  listPendingBirthdayPushJobs,
  markBirthdayPushJobSent,
} from "../models/birthdayRepository.js";
import { listBirthdaysByMonthDay } from "../models/birthdayRepository.js";
import { addDays, dateKey, getDateParts } from "./birthdayDate.js";
import { sendPushJob } from "./pushDelivery.js";

async function enqueueBirthdayReminders(today) {
  // Remind once when a birthday enters the 7-day window and keep the same
  // event key so a member is not notified repeatedly each day.
  for (let daysAhead = 7; daysAhead >= 0; daysAhead -= 1) {
    const target = addDays(today, daysAhead);
    const birthdayDate = dateKey(target);
    const people = await listBirthdaysByMonthDay(target.month, target.day);
    for (const person of people) {
      const title =
        daysAhead === 0
          ? "Happy birthday!"
          : daysAhead === 1
            ? "Your birthday is tomorrow"
            : `Your birthday is in ${daysAhead} days`;
      await enqueueBirthdayPush({
        eventKey: `birthday-reminder:${person.id}:${birthdayDate}`,
        recipientUserId: person.id,
        title,
        body:
          "You can prepare your birthday photo and caption up to seven days ahead in your birthday settings.",
        targetUrl: "/member/home?birthday-reminder=1",
      });
    }
  }
}

async function publishTodaysBirthdays(parts) {
  const birthdayDate = dateKey(parts);
  const people = await listBirthdaysByMonthDay(parts.month, parts.day);
  for (const person of people) {
    const post = await createBirthdayPost(person, birthdayDate);
    if (!post) continue;
    await enqueueBirthdayPush({
      eventKey: `birthday-post:${post.id}`,
      recipientUserId: null,
      title: `Celebrate ${post.memberName}'s birthday`,
      body: post.caption,
      targetUrl: `/member/home?birthday=${post.id}`,
    });
  }
}

async function deliverPendingBirthdayPushes() {
  const jobs = await listPendingBirthdayPushJobs();
  for (const job of jobs) {
    try {
      const delivery = await sendPushJob(job);
      if (delivery.pending) {
        await deferBirthdayPushJob(job.id, job.attempts);
      } else {
        await markBirthdayPushJobSent(job.id);
      }
    } catch (error) {
      console.error(`Birthday push delivery failed for job ${job.id}.`, error);
      await deferBirthdayPushJob(job.id, job.attempts);
    }
  }
}

export async function runBirthdayScheduler(now = new Date()) {
  const today = getDateParts(now);
  await enqueueBirthdayReminders(today);
  await publishTodaysBirthdays(today);
  await deliverPendingBirthdayPushes();
}

export function startBirthdayScheduler() {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await runBirthdayScheduler();
    } catch (error) {
      console.error("Birthday scheduler run failed.", error);
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(tick, 5 * 60 * 1000);
  timer.unref();
  return () => clearInterval(timer);
}
