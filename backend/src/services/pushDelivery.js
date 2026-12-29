import { createRequire } from "node:module";
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import {
  listPushSubscriptions,
  removePushSubscription,
} from "../models/pushSubscriptionRepository.js";
import dotenv from "dotenv";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

const require = createRequire(import.meta.url);
const webPush = require("web-push");
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";
const webPushConfigured = Boolean(vapidPublicKey && vapidPrivateKey);
let firebaseMessaging;

if (webPushConfigured) {
  webPush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

function getFirebaseMessaging() {
  if (firebaseMessaging) return firebaseMessaging;
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON &&
      !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return null;
  }

  if (getApps().length === 0) {
    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    initializeApp({
      credential: rawServiceAccount
        ? cert(JSON.parse(rawServiceAccount))
        : applicationDefault(),
    });
  }
  firebaseMessaging = getMessaging();
  return firebaseMessaging;
}

export function logPushConfiguration() {
  if (!webPushConfigured) {
    console.warn(
      "Browser push is disabled; configure VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.",
    );
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON &&
      !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.warn(
      "Native push is disabled; configure Firebase service-account credentials.",
    );
  }
}

export function getWebPushPublicKey() {
  return vapidPublicKey || null;
}

export async function sendPushJob(job) {
  const subscriptions = await listPushSubscriptions(job.recipientUserId);
  const deliverable = subscriptions.filter((subscription) =>
    subscription.platform === "web"
      ? webPushConfigured
      : Boolean(getFirebaseMessaging()),
  );

  if (deliverable.length === 0) {
    return { sent: 0, pending: subscriptions.length > 0 };
  }

  let sent = 0;
  const failures = [];
  for (const subscription of deliverable) {
    const payload = {
      title: job.title,
      body: job.body,
      url: job.targetUrl,
    };
    try {
      if (subscription.platform === "web") {
        await webPush.sendNotification(
          subscription.subscription,
          JSON.stringify(payload),
        );
      } else {
        await getFirebaseMessaging().send({
          token: subscription.subscription.token,
          notification: { title: payload.title, body: payload.body },
          data: { url: payload.url },
        });
      }
      sent += 1;
    } catch (error) {
      const expiredWebSubscription =
        subscription.platform === "web" &&
        (error.statusCode === 404 || error.statusCode === 410);
      const expiredNativeToken = [
        "messaging/registration-token-not-registered",
        "messaging/invalid-registration-token",
      ].includes(error.code);
      if (expiredWebSubscription || expiredNativeToken) {
        await removePushSubscription(subscription.id);
      } else {
        failures.push(error);
      }
    }
  }

  if (failures.length > 0) {
    throw new AggregateError(failures, "One or more push notifications failed.");
  }
  return { sent, pending: false };
}
