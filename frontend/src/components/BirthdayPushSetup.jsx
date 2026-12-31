import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { Bell, BellOff } from "lucide-react";
import useAuth from "../context/useAuth.js";
import {
  deletePushSubscription,
  getMyPushSubscriptions,
  getPushConfiguration,
  savePushSubscription,
} from "../lib/authApi.js";

function decodeApplicationServerKey(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export function BirthdayPushActionHandler() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let active = true;
    let listener;
    PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (action) => {
        const path = action.notification.data?.url;
        if (
          active &&
          typeof path === "string" &&
          path.startsWith("/") &&
          !path.startsWith("//")
        ) {
          window.location.assign(path);
        }
      },
    ).then((handle) => {
      listener = handle;
      if (!active) void listener.remove();
    });
    return () => {
      active = false;
      if (listener) void listener.remove();
    };
  }, []);

  return null;
}

export default function BirthdayPushSetup() {
  const { user } = useAuth();
  const nativePlatform = Capacitor.getPlatform();
  const isNative = Capacitor.isNativePlatform();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const registrationListeners = useRef([]);

  const clearRegistrationListeners = useCallback(async () => {
    const listeners = registrationListeners.current;
    registrationListeners.current = [];
    await Promise.all(listeners.map((listener) => listener.remove()));
  }, []);

  useEffect(() => {
    let active = true;
    getMyPushSubscriptions()
      .then(({ platforms }) => {
        if (active) setEnabled(platforms.includes(isNative ? nativePlatform : "web"));
      })
      .catch((error) => {
        if (active) setFeedback(error.message);
      });
    return () => {
      active = false;
      void clearRegistrationListeners();
    };
  }, [clearRegistrationListeners, isNative, nativePlatform, user?.id]);

  const enableBrowserPush = async () => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      throw new Error("This browser does not support push notifications.");
    }

    const configuration = await getPushConfiguration();
    if (!configuration.webPushPublicKey) {
      throw new Error("Browser push is not configured on the server yet.");
    }

    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Allow notifications in your browser settings to enable birthday reminders.");
    }

    const serviceWorker = await navigator.serviceWorker.register("/push-sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    const existing = await serviceWorker.pushManager.getSubscription();
    const subscription =
      existing ||
      (await serviceWorker.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeApplicationServerKey(
          configuration.webPushPublicKey,
        ),
      }));
    await savePushSubscription("web", subscription.toJSON());
    setEnabled(true);
    setFeedback("Birthday push reminders are enabled in this browser.");
  };

  const enableNativePush = async () => {
    await clearRegistrationListeners();
    const registration = await PushNotifications.addListener(
      "registration",
      async ({ value: token }) => {
        try {
          await savePushSubscription(nativePlatform, { token });
          window.localStorage.setItem(
            `maog.push-token.${user.id}.${nativePlatform}`,
            token,
          );
          setEnabled(true);
          setFeedback("Birthday push reminders are enabled on this device.");
        } catch (error) {
          setFeedback(error.message);
        } finally {
          await clearRegistrationListeners();
          setBusy(false);
        }
      },
    );
    const registrationError = await PushNotifications.addListener(
      "registrationError",
      async (error) => {
        setFeedback(error.error || "Push notification registration failed.");
        await clearRegistrationListeners();
        setBusy(false);
      },
    );
    registrationListeners.current.push(registration, registrationError);

    let permission = await PushNotifications.checkPermissions();
    if (permission.receive !== "granted") {
      permission = await PushNotifications.requestPermissions();
    }
    if (permission.receive !== "granted") {
      throw new Error("Allow notifications in device settings to enable birthday reminders.");
    }
    await PushNotifications.register();
  };

  const enable = async () => {
    setBusy(true);
    setFeedback("");
    try {
      if (isNative) await enableNativePush();
      else await enableBrowserPush();
      if (!isNative) setBusy(false);
    } catch (error) {
      setFeedback(error.message || "Could not enable push notifications.");
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setFeedback("");
    try {
      if (isNative) {
        await clearRegistrationListeners();
        const key = `maog.push-token.${user.id}.${nativePlatform}`;
        const token = window.localStorage.getItem(key);
        if (token) {
          await deletePushSubscription(nativePlatform, { token });
          window.localStorage.removeItem(key);
        }
        await PushNotifications.unregister();
      } else {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await deletePushSubscription("web", subscription.toJSON());
          await subscription.unsubscribe();
        }
      }
      setEnabled(false);
      setFeedback("Birthday push reminders are turned off on this device.");
    } catch (error) {
      setFeedback(error.message || "Could not turn off push notifications.");
    } finally {
      if (isNative) await clearRegistrationListeners();
      setBusy(false);
    }
  };

  return (
    <section className="ui-card rounded-[24px] border p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          {enabled ? <Bell size={20} /> : <BellOff size={20} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-slate-900 dark:text-white">
            Birthday reminders
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Get a reminder the day before your birthday and see community birthday updates.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={enabled ? disable : enable}
        disabled={busy}
        className="mt-4 h-11 w-full rounded-full bg-indigo-700 text-sm font-bold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
      >
        {busy
          ? "Please wait..."
          : enabled
            ? "Turn off push reminders"
            : "Enable push reminders"}
      </button>
      {feedback && (
        <p
          role="status"
          className="mt-3 text-sm text-slate-600 dark:text-slate-300"
        >
          {feedback}
        </p>
      )}
    </section>
  );
}
