import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cake, Camera, X } from "lucide-react";

import useAuth from "../context/useAuth.js";
import { updateCurrentUser } from "../lib/authApi.js";
import { getBirthdayStatus } from "../lib/birthdayStatus.js";
import {
  MAX_PHOTO_UPLOAD_BYTES,
  MAX_PHOTO_UPLOAD_LABEL,
} from "../lib/uploadLimits.js";

export default function BirthdayModal() {
  const { user, setUser } = useAuth();
  const fileInputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [today, setToday] = useState(() => new Date());

  const status = useMemo(
    () => getBirthdayStatus(user?.dateOfBirth, today),
    [user?.dateOfBirth, today],
  );
  const statusDateKey = status?.dateKey;
  const isPromptDay = status?.isPromptDay;
  const isBirthday = status?.isBirthday;

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!statusDateKey) return;
    setPhoto(user?.birthdayPhoto || "");
    setCaption(user?.birthdayCaption || "");
    const dismissedKey = `must-aog-birthday-dismissed:${user?.id}:${statusDateKey}`;
    const dismissed = window.localStorage.getItem(dismissedKey) === "true";
    const contentSaved =
      typeof user?.birthdayContentUpdatedAt === "string" &&
      user.birthdayContentUpdatedAt.length > 0;
    if (!dismissed && !contentSaved && (isBirthday || isPromptDay)) {
      setOpen(true);
    }
  }, [
    statusDateKey,
    isBirthday,
    isPromptDay,
    user?.id,
    user?.birthdayPhoto,
    user?.birthdayCaption,
    user?.birthdayContentUpdatedAt,
  ]);

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_UPLOAD_BYTES) {
      setError(`Choose an image smaller than ${MAX_PHOTO_UPLOAD_LABEL}.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const saveBirthdayContent = async () => {
    setError("");
    try {
      const updated = await updateCurrentUser({
        birthdayPhoto: photo,
        birthdayCaption: caption.trim(),
      });
      setUser(updated);
      if (statusDateKey) {
        window.localStorage.setItem(
          `must-aog-birthday-dismissed:${user?.id}:${statusDateKey}`,
          "true",
        );
      }
      setOpen(false);
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const closeModal = () => {
    setOpen(false);
    window.localStorage.setItem(
      `must-aog-birthday-dismissed:${user?.id}:${statusDateKey}`,
      "true",
    );
  };

  if (!status) return null;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <motion.button
            type="button"
            aria-label="Close birthday notification"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="absolute inset-0"
          />
          <motion.section
            initial={{ y: 80, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[30px] bg-white p-6 dark:bg-slate-900 sm:rounded-[30px]"
          >
            <button type="button" onClick={closeModal} className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10" aria-label="Close"><X size={20} /></button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"><Cake size={26} /></div>
            <p className="mt-4 text-center text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">Birthday</p>
            <h2 className="mt-1 text-center text-2xl font-extrabold text-slate-900 dark:text-white">
              {status.isBirthday ? "Happy Birthday!" : "Your birthday is tomorrow"}
            </h2>
            {status.isPromptDay ? (
              <>
                <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
                  Add a photo and/or caption for your birthday post. If you skip, a default birthday message will be posted.
                </p>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="mx-auto mt-5 flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-100 text-slate-400 transition hover:border-indigo-400 dark:border-white/15 dark:bg-slate-800">
                  {photo ? <img src={photo} alt="Birthday" className="h-full w-full object-cover" /> : <Camera size={30} />}
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                <label className="mt-5 block text-sm font-bold text-slate-700 dark:text-slate-200">
                  Birthday caption
                  <textarea rows={3} maxLength={280} value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Share your birthday message..." className="ui-input mt-1.5 w-full resize-none px-4 py-3 font-normal" />
                </label>
                {error && <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-300">{error}</p>}
                <button type="button" onClick={saveBirthdayContent} className="mt-5 w-full rounded-full bg-indigo-600 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700">Save birthday post</button>
              </>
            ) : (
              <>
                <div className="mx-auto mt-5 flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-indigo-100 bg-indigo-700 text-4xl font-extrabold text-white dark:border-indigo-900/60">
                  {user?.birthdayPhoto ? <img src={user.birthdayPhoto} alt={user.fullName} className="h-full w-full object-cover" /> : user?.fullName?.charAt(0)?.toUpperCase() || "M"}
                </div>
                <p className="mt-4 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {user?.birthdayCaption || `Celebrating ${user?.fullName || "you"} today. May your new year be filled with joy and blessings!`}
                </p>
              </>
            )}
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
