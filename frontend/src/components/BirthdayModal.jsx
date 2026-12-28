import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cake, Camera, X } from "lucide-react";

import useAuth from "../context/useAuth.js";
import { updateCurrentUser } from "../lib/authApi.js";

function getBirthdayStatus(dateOfBirth, referenceDate = new Date()) {
  if (!dateOfBirth) return null;
  const today = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(today.getTime())) return null;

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
  const birthday = new Date(today.getFullYear(), month, day);
  if (birthday.getMonth() !== month || birthday.getDate() !== day) return null;
  const oneDayBefore = new Date(birthday);
  oneDayBefore.setDate(birthday.getDate() - 1);
  const isPromptDay =
    today.getFullYear() === oneDayBefore.getFullYear() &&
    today.getMonth() === oneDayBefore.getMonth() &&
    today.getDate() === oneDayBefore.getDate();
  const isBirthday =
    today.getMonth() === birthday.getMonth() &&
    today.getDate() === birthday.getDate();
  return { isPromptDay, isBirthday };
}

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

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!status) return;
    setPhoto(user?.birthdayPhoto || "");
    setCaption(user?.birthdayCaption || "");
    const dateKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    const dismissedKey = `must-aog-birthday-dismissed:${user?.id}:${dateKey}`;
    const dismissed = window.localStorage.getItem(dismissedKey) === "true";
    if (!dismissed && (status.isBirthday || status.isPromptDay)) setOpen(true);
  }, [status, today, user?.id, user?.birthdayPhoto, user?.birthdayCaption]);

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 800 * 1024) {
      setError("Choose an image smaller than 800KB.");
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
      setOpen(false);
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const closeModal = () => {
    setOpen(false);
    const dateKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    window.localStorage.setItem(
      `must-aog-birthday-dismissed:${user?.id}:${dateKey}`,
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
            <button type="button" onClick={closeModal} className="absolute right-4 top-4 rounded-full p-2 text-slate-500" aria-label="Close"><X size={20} /></button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300"><Cake size={26} /></div>
            <p className="mt-4 text-center text-xs font-bold uppercase tracking-widest text-emerald-700">Birthday</p>
            <h2 className="mt-1 text-center text-2xl font-extrabold text-slate-900 dark:text-white">
              {status.isBirthday ? "Happy Birthday!" : "Your birthday is tomorrow"}
            </h2>
            {status.isPromptDay ? (
              <>
                <p className="mt-2 text-center text-sm text-slate-500">Add your photo and birthday caption.</p>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="mx-auto mt-5 flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-emerald-100 bg-slate-100 text-slate-400 dark:border-emerald-950 dark:bg-slate-800">
                  {photo ? <img src={photo} alt="Birthday" className="h-full w-full object-cover" /> : <Camera size={30} />}
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                <label className="mt-5 block text-sm font-bold text-slate-700 dark:text-slate-200">
                  Birthday caption
                  <textarea rows={3} maxLength={280} value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Share your birthday message..." className="mt-2 w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none dark:border-slate-700 dark:bg-slate-950" />
                </label>
                {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
                <button type="button" onClick={saveBirthdayContent} className="mt-5 w-full rounded-full bg-emerald-700 py-3.5 text-sm font-bold text-white">Save birthday message</button>
              </>
            ) : (
              <>
                <div className="mx-auto mt-5 flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-rose-100 bg-gradient-to-br from-emerald-700 to-teal-500 text-4xl font-extrabold text-white">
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
