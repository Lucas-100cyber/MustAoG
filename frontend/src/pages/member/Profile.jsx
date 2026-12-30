import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Camera,
  Clock,
  Flame,
  GraduationCap,
  Phone,
  Sparkles,
  UserRound,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import useAuth from "../../context/useAuth.js";
import Header from "../../components/Header.jsx";
import Modal from "../../components/Modal.jsx";
import { updateCurrentUser } from "../../lib/authApi.js";
import {
  encodeProfilePhoto,
  getProfilePhotoSource,
  profileAvatars,
} from "../../lib/profilePhoto.js";
import {
  getFirstIncompleteProfileField,
  isProfileComplete,
  getProfileProgress,
} from "../../lib/profileStatus.js";
import { getDepartments } from "../../lib/departments.js";

export default function Profile({
  profileSettingsPath = "/member/settings",
  dashboardPath = "/member/home",
}) {
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const {
    user: authenticatedUser,
    setUser,
    activityStats,
    activeSeconds,
    activityError,
  } = useAuth();
  const [imageError, setImageError] = useState("");
  const [photoModalMode, setPhotoModalMode] = useState(null);
  const [photoSaving, setPhotoSaving] = useState(false);
  const profileImage = getProfilePhotoSource(authenticatedUser?.profilePhoto);
  const activeHours = Math.floor(activeSeconds / 3600);
  const activeMinutes = Math.floor((activeSeconds % 3600) / 60);
  const activeRemainderSeconds = activeSeconds % 60;
  const formatClockPart = (value) => String(value).padStart(2, "0");

  const member = {
    name: authenticatedUser?.fullName || "Member",
    email: authenticatedUser?.email || "",
    phone: authenticatedUser?.phone || "",
    studentId: authenticatedUser?.studentId || "",
    programme: authenticatedUser?.programme || "",
    departments: getDepartments(authenticatedUser),
    year: authenticatedUser?.yearOfStudy || "",
  };

  const profileComplete = isProfileComplete(authenticatedUser);
  const profileProgress = getProfileProgress(authenticatedUser);
  const firstIncompleteField = getFirstIncompleteProfileField(authenticatedUser);
  const firstIncompleteFieldLabel = {
    phone: "phone number",
    studentId: "student ID",
    departments: "departments",
    programme: "programme",
    yearOfStudy: "year of study",
    cellGroup: "cell group",
    dateOfBirth: "date of birth",
  }[firstIncompleteField];
  const profileProgressDescription = firstIncompleteField
    ? `Your next profile step is ${firstIncompleteFieldLabel}. Add it whenever you’re ready.`
    : "All profile details are up to date. You can edit them whenever you like.";
  const profileDetails = [
    {
      key: "phone",
      label: "Phone number",
      value: member.phone,
      icon: Phone,
      guidance: "A contact number helps leaders reach you with important updates.",
    },
    {
      key: "studentId",
      label: "Student ID",
      value: member.studentId,
      icon: UserRound,
      guidance: "This helps the secretary verify member records.",
    },
    {
      key: "programme",
      label: "Programme",
      value: member.programme,
      icon: GraduationCap,
      guidance: "Your programme helps coordinators understand the student community.",
    },
    {
      key: "departments",
      label: "Departments",
      value: member.departments.join(", "),
      icon: Calendar,
      guidance: "Choose one, several, or no departments depending on where you belong.",
    },
    {
      key: "yearOfStudy",
      label: "Academic year",
      value: member.year,
      icon: Clock,
      guidance: "Your year helps keep academic updates relevant to you.",
    },
  ];

  const memberships = [
    ...(authenticatedUser?.cellGroup
      ? [{
          title: authenticatedUser.cellGroup,
          subtitle: "Cell Group",
          href: authenticatedUser.role === "secretary" ? "/secretary/cell" : "/cell",
        }]
      : []),
    ...member.departments.map((department) => ({
      title: department,
      subtitle: "Department",
      href: dashboardPath,
    })),
  ];

  const saveProfilePhoto = async (profilePhoto) => {
    setPhotoSaving(true);
    setImageError("");
    try {
      const updatedUser = await updateCurrentUser({ profilePhoto });
      setUser(updatedUser);
      setPhotoModalMode(null);
    } catch (error) {
      setImageError(error.message || "Could not save your profile picture.");
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    let profilePhoto;
    try {
      profilePhoto = await encodeProfilePhoto(file);
    } catch (error) {
      setImageError(error.message || "Could not prepare this photo.");
      return;
    }

    await saveProfilePhoto(profilePhoto);
  };

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="app-shell min-h-screen pb-28 lg:pb-10 transition-colors duration-300 bg-[#f8f9fb] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="Profile" backPath={dashboardPath} />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="space-y-6"
          >
            <section className="ui-card rounded-[28px] border p-5 sm:p-6">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                <div className="relative shrink-0">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-indigo-100 bg-indigo-50 shadow-sm dark:border-indigo-900/60 dark:bg-indigo-950/40">
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt={`${member.name} profile`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound size={42} className="text-indigo-500 dark:text-indigo-300" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImageError("");
                      setPhotoModalMode("actions");
                    }}
                    className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-indigo-700 text-white shadow-sm dark:border-slate-900"
                    aria-label="Manage profile picture"
                  >
                    <Camera size={15} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
                    Your profile
                  </p>
                  <h1 className="mt-1 truncate text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    {member.name}
                  </h1>
                  <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
                    {member.email}
                  </p>
                  {imageError && (
                    <p role="alert" className="mt-2 inline-block rounded-xl bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                      {imageError}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 dark:border-white/10 sm:grid-cols-4">
                {[
                  {
                    icon: Flame,
                    value:
                      (activityStats?.learningStreak ?? 0) > 0
                        ? activityStats.learningStreak
                        : (activityStats?.streak ?? 0),
                    label: "Streak",
                  },
                  {
                    icon: Clock,
                    value: `${activeHours}h ${formatClockPart(activeMinutes)}m ${formatClockPart(activeRemainderSeconds)}s`,
                    label: "Hours",
                  },
                  { icon: Calendar, value: activityStats?.activeDays ?? 0, label: "Days" },
                  { icon: Sparkles, value: activityStats?.xp ?? 0, label: "XP" },
                ].map(({ icon: Icon, value, label }) => (
                  <div
                    key={label}
                    className="rounded-2xl bg-slate-50 px-3 py-3 text-center dark:bg-white/[0.04]"
                  >
                    <Icon size={18} className="mx-auto text-indigo-600 dark:text-indigo-300" />
                    <p className={`mt-1.5 font-extrabold tabular-nums tracking-tight text-slate-900 dark:text-white ${
                      label === "Hours"
                        ? "text-sm sm:text-base"
                        : "text-xl sm:text-2xl"
                    }`}>
                      {value}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
              {activityError && (
                <p role="status" className="mt-3 text-center text-xs font-medium text-rose-600 dark:text-rose-300">
                  {activityError}
                </p>
              )}
            </section>

            <section className="flex items-center gap-5 ui-card rounded-[24px] border p-5 sm:p-6">
              <div
                role="progressbar"
                aria-label="Profile setup progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={profileProgress.percentage}
                aria-valuetext={`${profileProgress.completedSteps} of ${profileProgress.totalSteps} setup steps complete`}
                className="relative h-24 w-24 shrink-0"
              >
                <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    className="text-slate-200 dark:text-slate-700"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 36}
                    strokeDashoffset={
                      2 * Math.PI * 36 * (1 - profileProgress.percentage / 100)
                    }
                    className="text-indigo-600 transition-all duration-700 dark:text-indigo-400"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xl font-extrabold text-slate-900 dark:text-white">
                  {profileProgress.percentage}%
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-slate-900 dark:text-white">
                  Profile progress
                </h2>
                <p className="mt-1 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                  {profileProgress.completedSteps} of {profileProgress.totalSteps} setup steps complete
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {profileProgressDescription}
                </p>
              </div>
            </section>

            <section>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Profile details
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Add details when they apply to you.
                  </p>
                </div>
                {!profileComplete && (
                  <button
                    type="button"
                    onClick={() => navigate(
                      `${profileSettingsPath}?step=${firstIncompleteField || "phone"}`,
                    )}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800"
                  >
                    Complete profile
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                {profileDetails.map(({ key, label, value, icon: Icon, guidance }) => (
                  <motion.article
                    key={key}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                    className="ui-card rounded-[24px] border p-5"
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <Icon size={20} />
                    </div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                    <p className="mt-1 truncate text-base font-extrabold text-slate-900 dark:text-white">
                      {value || "Not added yet"}
                    </p>
                    {!value && (
                      <>
                        <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                          {guidance}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate(`${profileSettingsPath}?step=${key}`)}
                          className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-indigo-700 hover:underline dark:text-indigo-300"
                        >
                          {key === "departments" ? "Set departments" : "Add detail"}
                          <ArrowRight size={15} />
                        </button>
                      </>
                    )}
                  </motion.article>
                ))}
              </div>
            </section>

            <section>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    My community
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    The groups you belong to
                  </p>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-3">
                {memberships.length > 0 ? (
                  memberships.map(({ title, subtitle, href }) => (
                    <motion.button
                      key={`${subtitle}-${title}`}
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                      onClick={() => navigate(href)}
                      className="group flex items-center justify-between ui-card rounded-[24px] border p-5 text-left"
                    >
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900 dark:text-white">{title}</h3>
                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                          {subtitle}
                        </p>
                      </div>
                      <span className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 transition-transform group-hover:translate-x-0.5 dark:bg-indigo-950 dark:text-indigo-300">
                        <ArrowRight size={17} />
                      </span>
                    </motion.button>
                  ))
                ) : null}
                {!authenticatedUser?.cellGroup &&
                  authenticatedUser?.role !== "cell-admin" && (
                    <article className="rounded-[24px] border border-indigo-100 bg-white p-5 shadow-sm dark:border-indigo-400/20 dark:bg-[#14161f] sm:col-span-3">
                      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">
                        Community onboarding
                      </p>
                      <h3 className="mt-2 font-bold text-slate-900 dark:text-white">
                        Connect with a cell
                      </h3>
                      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                        A cell is where members share stories, announcements, and a semester calendar. If you belong to one, add its name here. If not, you can continue without joining.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`${profileSettingsPath}?step=cellGroup`)}
                        className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:underline dark:text-indigo-300"
                      >
                        Add cell information
                        <ArrowRight size={15} />
                      </button>
                    </article>
                  )}
                {authenticatedUser?.role === "cell-admin" &&
                  memberships.length === 0 && (
                    <div className="ui-card rounded-[24px] border p-6 text-sm text-slate-500 dark:text-slate-400 sm:col-span-3">
                      Cell administrators oversee cells from the cell administration page.
                    </div>
                  )}
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      <Modal
        isOpen={Boolean(photoModalMode)}
        onClose={() => setPhotoModalMode(null)}
        title={photoModalMode === "avatars" ? "Choose an avatar" : "Profile picture"}
      >
        {imageError && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">
            {imageError}
          </p>
        )}
        {photoModalMode === "avatars" ? (
          <div>
            <p className="mb-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Pick an avatar to use as your profile picture.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {profileAvatars.map(({ id, label }) => {
                const selected = authenticatedUser?.profilePhoto === `avatar:${id}`;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={photoSaving}
                    onClick={() => saveProfilePhoto(`avatar:${id}`)}
                    className={`rounded-2xl border p-3 text-center transition hover:border-indigo-400 disabled:opacity-60 ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/50"
                        : "border-slate-200 dark:border-white/10"
                    }`}
                    aria-pressed={selected}
                  >
                    <img
                      src={getProfilePhotoSource(`avatar:${id}`)}
                      alt=""
                      className="mx-auto h-16 w-16 rounded-full"
                    />
                    <span className="mt-2 block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPhotoModalMode("actions")}
              className="mt-5 text-sm font-bold text-indigo-700 hover:underline dark:text-indigo-300"
            >
              Back to picture options
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              disabled={photoSaving}
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-2xl border border-slate-200 p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-60 dark:border-white/10 dark:hover:bg-white/[0.04]"
            >
              <span className="block font-bold">Upload from gallery</span>
              <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                Use a photo from your device.
              </span>
            </button>
            <button
              type="button"
              disabled={photoSaving}
              onClick={() => setPhotoModalMode("avatars")}
              className="w-full rounded-2xl border border-slate-200 p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-60 dark:border-white/10 dark:hover:bg-white/[0.04]"
            >
              <span className="block font-bold">Choose an avatar</span>
              <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                Select an illustration from the avatar library.
              </span>
            </button>
            {authenticatedUser?.profilePhoto && (
              <button
                type="button"
                disabled={photoSaving}
                onClick={() => saveProfilePhoto("")}
                className="w-full rounded-2xl border border-rose-200 p-4 text-left font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-400/20 dark:text-rose-300 dark:hover:bg-rose-400/10"
              >
                Remove profile picture
              </button>
            )}
          </div>
        )}
      </Modal>

      <Navibar />
    </div>
  );
}
