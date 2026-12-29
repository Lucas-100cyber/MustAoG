import {
  deletePushSubscription,
  listUserPushPlatforms,
  savePushSubscription,
} from "../models/pushSubscriptionRepository.js";
import { getWebPushPublicKey } from "../services/pushDelivery.js";

const platforms = new Set(["web", "android", "ios"]);

function isValidSubscription(platform, subscription) {
  if (!subscription || typeof subscription !== "object" || Array.isArray(subscription)) {
    return false;
  }
  if (platform === "web") {
    return (
      typeof subscription.endpoint === "string" &&
      subscription.endpoint.startsWith("https://") &&
      typeof subscription.keys?.p256dh === "string" &&
      typeof subscription.keys?.auth === "string"
    );
  }
  return (
    typeof subscription.token === "string" &&
    subscription.token.trim().length >= 20 &&
    subscription.token.length <= 4096
  );
}

export function getPushConfiguration(_request, response) {
  return response.status(200).json({
    data: { webPushPublicKey: getWebPushPublicKey() },
  });
}

export async function getMyPushSubscriptions(request, response) {
  const platforms = await listUserPushPlatforms(String(request.user.id));
  return response.status(200).json({ data: { platforms } });
}

export async function savePushSubscriptionController(request, response) {
  const { platform, subscription } = request.body ?? {};
  if (!platforms.has(platform) || !isValidSubscription(platform, subscription)) {
    return response.status(400).json({ error: "A valid push subscription is required." });
  }
  const saved = await savePushSubscription(
    String(request.user.id),
    platform,
    subscription,
  );
  return response.status(201).json({ data: saved });
}

export async function deletePushSubscriptionController(request, response) {
  const { platform, subscription } = request.body ?? {};
  if (!platforms.has(platform) || !isValidSubscription(platform, subscription)) {
    return response.status(400).json({ error: "A valid push subscription is required." });
  }
  const removed = await deletePushSubscription(
    String(request.user.id),
    platform,
    subscription,
  );
  return response.status(200).json({ data: { removed } });
}
