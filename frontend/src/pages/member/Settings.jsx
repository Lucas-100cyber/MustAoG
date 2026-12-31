import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Moon,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
} from "lucide-react";

import Button from "../../components/Button.jsx";
import Modal from "../../components/Modal.jsx";
import Navibar from "../../components/Navibar.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";
import Header from "../../components/Header.jsx";
import BirthdayPushSetup from "../../components/BirthdayPushSetup.jsx";
import SelectField from "../../components/SelectField.jsx";
import useAuth from "../../context/useAuth.js";
import {
  changePassword,
  deleteCurrentAccount,
  getDepartmentList,
  updateCurrentUser,
} from "../../lib/authApi.js";
import {
  getDepartments,
  normalizeDepartments,
} from "../../lib/departments.js";

const yearsOfStudy = ["First Year", "Second Year", "Third Year", "Fourth Year", "Fifth Year", "Other"];
const cellGroups = ["Philadelphia", "Betsaida", "Jerusalem", "Antioch"];
const profileSteps = [
  {
    key: "phone",
    label: "Phone number",
    prompt: "What's a good number to reach you?",
    reason: "A contact number helps church leaders reach you with time-sensitive updates.",
    type: "tel",
    placeholder: "e.g. 0999 123 456",
    maxLength: 32,
    autoComplete: "tel",
  },
  {
    key: "studentId",
    label: "Student ID",
    prompt: "Want to add your student ID?",
    reason: "It helps the secretary verify member records and find your account accurately.",
    type: "text",
    placeholder: "Enter your student ID",
    maxLength: 64,
  },
  {
    key: "departments",
    label: "Departments",
    prompt: "Which departments are you part of?",
    reason: "You can choose one, several, or none. Departments connect you to team activities, updates, and chats.",
    type: "multi-select",
    options: [],
  },
  {
    key: "programme",
    label: "Programme",
    prompt: "What are you studying?",
    reason: "Your programme helps coordinators understand and support the student community.",
    type: "text",
    placeholder: "e.g. Computer Science",
    maxLength: 150,
  },
  {
    key: "yearOfStudy",
    label: "Year of study",
    prompt: "Which year are you in?",
    reason: "This can help keep academic-year information relevant to you.",
    type: "select",
    options: yearsOfStudy,
    placeholder: "Choose your year",
  },
  {
    key: "cellGroup",
    label: "Cell group",
    prompt: "Would you like to connect to a cell?",
    reason: "Adding a cell connects you to its stories, announcements, calendar, and community. Leave this blank if you are not in a cell.",
    type: "select",
    options: cellGroups,
    placeholder: "No cell group",
  },
  {
    key: "dateOfBirth",
    label: "Date of birth",
    prompt: "Would you like birthday greetings?",
    reason: "A date of birth lets the community celebrate with you and can enable birthday reminders.",
    type: "date",
  },
];

function getProfileForm(user) {
  return {
    phone: user?.phone || "",
    studentId: user?.studentId || "",
    departments: getDepartments(user),
    programme: user?.programme || "",
    yearOfStudy: user?.yearOfStudy || "",
    cellGroup: user?.cellGroup || "",
    dateOfBirth: typeof user?.dateOfBirth === "string"
      ? user.dateOfBirth.slice(0, 10)
      : "",
  };
}

function hasValue(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function userHasStepValue(user, step) {
  if (step.type === "multi-select") {
    return getDepartments(user).length > 0;
  }
  return hasValue(user?.[step.key]);
}

function getFirstUnfilledStep(user, steps, startIndex = 0) {
  const index = steps.findIndex(
    (step, stepIndex) =>
      stepIndex >= startIndex && !userHasStepValue(user, step),
  );
  return index < 0 ? steps.length : index;
}

function getInitialProfileStep(user, steps, requestedStep) {
  const normalizedRequestedStep =
    requestedStep === "department" ? "departments" : requestedStep;
  const requestedIndex = steps.findIndex(
    (step) => step.key === normalizedRequestedStep,
  );
  return requestedIndex >= 0
    ? requestedIndex
    : getFirstUnfilledStep(user, steps);
}

export default function Settings({
  profilePath = "/member/profile",
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const { user, setUser } = useAuth();
  const [departmentOptions, setDepartmentOptions] = useState([]);
  const departmentChoices = normalizeDepartments([
    ...getDepartments(user),
    ...departmentOptions,
  ]);
  const availableProfileSteps = profileSteps
    .filter((step) => user?.role !== "cell-admin" || step.key !== "cellGroup")
    .map((step) =>
      step.key === "departments"
        ? { ...step, options: departmentChoices }
        : step,
    );
  const [profile, setProfile] = useState(() => getProfileForm(user));
  const [activeProfileStep, setActiveProfileStep] = useState(
    () => getInitialProfileStep(
      user,
      availableProfileSteps,
      searchParams.get("step"),
    ),
  );
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [deletionStage, setDeletionStage] = useState(null);
  const [deletionReason, setDeletionReason] = useState("");
  const [deletionOtherReason, setDeletionOtherReason] = useState("");
  const [deletionError, setDeletionError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    let active = true;
    getDepartmentList()
      .then((rows) => {
        if (!active) return;
        setDepartmentOptions(
          normalizeDepartments(
            (Array.isArray(rows) ? rows : []).map((item) =>
              typeof item === "string" ? item : item?.name,
            ),
          ),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const closeDeletionFlow = () => {
    if (deletingAccount) return;
    setDeletionStage(null);
    setDeletionError("");
  };

  const handleDeleteAccount = async () => {
    if (!deletionReason || (deletionReason === "other" && !deletionOtherReason.trim())) {
      setDeletionError("Choose a reason before continuing.");
      return;
    }

    setDeletingAccount(true);
    setDeletionError("");
    try {
      await deleteCurrentAccount({
        reason: deletionReason,
        otherReason: deletionOtherReason.trim(),
      });
      setUser(null);
      navigate("/login?deleted=1", { replace: true });
    } catch (error) {
      setDeletionError(error.message || "Account deletion could not be completed.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (passwordSaving) return;
    setPasswordFeedback(null);
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      setPasswordFeedback({ type: "error", message: "Please complete all password fields." });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setPasswordFeedback({ type: "error", message: "New passwords do not match." });
      return;
    }
    if (passwords.new.length < 8) {
      setPasswordFeedback({ type: "error", message: "Password must contain at least 8 characters." });
      return;
    }
    if (new TextEncoder().encode(passwords.new).length > 72) {
      setPasswordFeedback({ type: "error", message: "Password must be at most 72 bytes." });
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.new,
      });
      setPasswords({ current: "", new: "", confirm: "" });
      setPasswordFeedback({
        type: "success",
        message: "Password updated successfully.",
      });
    } catch (error) {
      setPasswordFeedback({
        type: "error",
        message: error.message || "Could not update your password.",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const saveProfileStep = async (event) => {
    event.preventDefault();
    if (profileSaving || activeProfileStep >= availableProfileSteps.length) return;
    const step = availableProfileSteps[activeProfileStep];
    const isMultiSelect = step.type === "multi-select";
    const previousValue = userHasStepValue(user, step);
    const submittedValue = isMultiSelect
      ? normalizeDepartments(profile[step.key])
      : profile[step.key].trim();
    const hasSubmittedValue = isMultiSelect
      ? submittedValue.length > 0
      : Boolean(submittedValue);
    if (!isMultiSelect && !previousValue && !hasSubmittedValue) {
      setProfileFeedback({
        type: "info",
        message: "Add a value before saving, or choose Maybe later.",
      });
      return;
    }

    setProfileSaving(true);
    setProfileFeedback(null);
    try {
      const updatedUser = await updateCurrentUser({
        [step.key]: submittedValue,
      });
      setUser(updatedUser);
      setProfile(getProfileForm(updatedUser));
      setActiveProfileStep(
        getFirstUnfilledStep(
          updatedUser,
          availableProfileSteps,
          activeProfileStep + 1,
        ),
      );
      setProfileFeedback({
        type: "success",
        message: isMultiSelect
          ? !hasSubmittedValue
            ? "No departments selected. You can update this anytime."
            : !previousValue
              ? "Departments added. Nice progress!"
              : "Departments updated."
          : !previousValue
            ? `${step.label} added. Nice progress!`
            : !submittedValue
              ? `${step.label} cleared. You can add it again anytime.`
              : `${step.label} updated.`,
      });
    } catch (error) {
      setProfileFeedback({
        type: "error",
        message: error.message || "Could not save your profile.",
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const completedProfileSteps = availableProfileSteps.filter((step) =>
    userHasStepValue(user, step),
  ).length;
  const currentProfileStep = availableProfileSteps[activeProfileStep];
  const currentStepOptions = (() => {
    if (!currentProfileStep?.options) return [];
    if (currentProfileStep.type === "multi-select") {
      return [
        ...new Set([
          ...getDepartments(user),
          ...currentProfileStep.options,
        ]),
      ];
    }
    return [
      ...new Set([
        ...(hasValue(user?.[currentProfileStep.key])
          ? [user[currentProfileStep.key]]
          : []),
        ...currentProfileStep.options,
      ]),
    ];
  })();
  const timelineSteps = [
    {
      key: "account-created",
      title: "Account created",
      status: "done",
      number: 1,
    },
    ...availableProfileSteps
      .map((step, index) => ({
        ...step,
        number: index + 2,
        status: index === activeProfileStep
          ? "current"
          : userHasStepValue(user, step)
            ? "done"
            : "upcoming",
      }))
      .filter((step) => step.status !== "upcoming"),
  ];
  const deferProfileStep = () => {
    setProfileFeedback(null);
    setActiveProfileStep(
      getFirstUnfilledStep(
        user,
        availableProfileSteps,
        activeProfileStep + 1,
      ),
    );
  };
  const openProfileStep = (index) => {
    setProfileFeedback(null);
    setActiveProfileStep(index);
  };
  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="app-shell min-h-screen pb-28 lg:pb-10 transition-colors duration-300 bg-[#f8f9fb] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          title="Settings"
          backPath={profilePath}
        />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="space-y-6"
          >
            <PageHeading
              eyebrow="Account profile and preferences"
              title="Settings"
              icon={SettingsIcon}
            />

            <section className="ui-card rounded-[24px] border p-5 sm:p-6">
              <div className="mb-6">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Profile progress
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Step 1 is already complete: your account is created. Add or update profile details anytime.
                </p>
                <p className="mt-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {completedProfileSteps > 0
                    ? `${completedProfileSteps} profile ${completedProfileSteps === 1 ? "detail" : "details"} added`
                    : "Your account is ready. Add a profile detail whenever you’re ready."}
                </p>
              </div>

              <div className="space-y-0">
                {timelineSteps.map((step, index) => {
                  const done = step.status === "done";
                  const current = step.status === "current";
                  const isAccountStep = step.key === "account-created";
                  const fieldIndex = isAccountStep
                    ? -1
                    : availableProfileSteps.findIndex(
                        (item) => item.key === step.key,
                      );
                  const isLast = index === timelineSteps.length - 1;

                  return (
                    <div key={step.key} className="flex gap-4">
                      <div className="flex w-8 shrink-0 flex-col items-center">
                        <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold ${
                              done
                                ? "border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-400 dark:text-slate-950"
                                : "border-indigo-700 bg-white text-indigo-800 dark:border-indigo-300 dark:bg-slate-950 dark:text-indigo-200"
                            }`}
                        >
                            {done ? <Check size={16} /> : step.number}
                        </span>
                        {!isLast && (
                            <span className="min-h-8 w-0.5 flex-1 bg-slate-200 dark:bg-slate-700" />
                        )}
                      </div>

                      <div className={`min-w-0 flex-1 ${isLast ? "pb-0" : "pb-6"}`}>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-900 dark:text-white">
                              {isAccountStep ? step.title : step.label}
                            </h3>
                            {!done && (
                              <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-indigo-800 dark:bg-indigo-400/15 dark:text-indigo-200">
                                Now
                              </span>
                            )}
                        </div>

                        {isAccountStep ? (
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                              Your account is ready to use.
                            </p>
                        ) : done && !current ? (
                            <div className="mt-1 flex items-center justify-between gap-3">
                              <p className="text-sm text-slate-500 dark:text-slate-400">
                                Added to your profile.
                              </p>
                              <button
                                type="button"
                                onClick={() => openProfileStep(fieldIndex)}
                                disabled={profileSaving}
                                className="text-xs font-bold text-indigo-700 hover:underline disabled:opacity-50 dark:text-indigo-300"
                              >
                                Edit
                              </button>
                            </div>
                        ) : current ? (
                            <div className="mt-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/70 sm:p-5">
                              <h4 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                                {step.prompt}
                              </h4>
                              <div className="mt-3 rounded-xl border border-indigo-100 bg-white p-3 dark:border-indigo-400/20 dark:bg-white/[0.03]">
                                <p className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                                  Why this helps
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                  {step.reason}
                                </p>
                              </div>

                              <form onSubmit={saveProfileStep} className="mt-4 space-y-4">
                                <div>
                                  <label
                                    htmlFor={step.type === "multi-select" ? undefined : "profile-journey-input"}
                                    className="mb-1.5 block text-sm font-bold text-slate-700 dark:text-slate-200"
                                  >
                                    {step.label}
                                  </label>
                                  {step.type === "multi-select" ? (
                                    <div
                                      role="group"
                                      aria-label={step.label}
                                      className="grid gap-2 sm:grid-cols-2"
                                    >
                                      {currentStepOptions.map((option) => {
                                        const selectedDepartments = normalizeDepartments(
                                          profile[step.key],
                                        );
                                        const selected = selectedDepartments.some(
                                          (item) =>
                                            item.toLowerCase() === option.toLowerCase(),
                                        );
                                        return (
                                          <label
                                            key={option}
                                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-semibold transition ${
                                              selected
                                                ? "border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-400/50 dark:bg-indigo-500/15 dark:text-indigo-100"
                                                : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-indigo-400/40"
                                            } ${profileSaving ? "cursor-not-allowed opacity-60" : ""}`}
                                          >
                                            <input
                                              type="checkbox"
                                              name={step.key}
                                              value={option}
                                              checked={selected}
                                              disabled={profileSaving}
                                              onChange={() =>
                                                setProfile((value) => {
                                                  const current = normalizeDepartments(
                                                    value[step.key],
                                                  );
                                                  const exists = current.some(
                                                    (item) =>
                                                      item.toLowerCase() === option.toLowerCase(),
                                                  );
                                                  return {
                                                    ...value,
                                                    [step.key]: exists
                                                      ? current.filter(
                                                          (item) =>
                                                            item.toLowerCase() !== option.toLowerCase(),
                                                        )
                                                      : [...current, option],
                                                  };
                                                })
                                              }
                                              className="h-4 w-4 shrink-0"
                                            />
                                            <span>{option}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  ) : step.type === "select" ? (
                                    <SelectField
                                      id="profile-journey-input"
                                      name={step.key}
                                      value={profile[step.key]}
                                      onChange={(event) => setProfile((value) => ({
                                        ...value,
                                        [step.key]: event.target.value,
                                      }))}
                                      disabled={profileSaving}
                                      size="large"
                                      placeholder={step.placeholder}
                                      options={currentStepOptions}
                                    />
                                  ) : (
                                    <input
                                      id="profile-journey-input"
                                      name={step.key}
                                      type={step.type}
                                      value={profile[step.key]}
                                      onChange={(event) => setProfile((value) => ({
                                        ...value,
                                        [step.key]: event.target.value,
                                      }))}
                                      placeholder={step.placeholder}
                                      maxLength={step.maxLength}
                                      autoComplete={step.autoComplete || "off"}
                                      disabled={profileSaving}
                                      className="ui-input h-[50px] w-full px-4 text-sm"
                                    />
                                  )}
                                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                    {step.type === "multi-select"
                                      ? "Select all that apply, or leave every option unchecked if you do not belong to a department. You can update this anytime."
                                      : "Save this detail to continue, or come back to it later. To remove a saved value, leave it blank and save."}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={deferProfileStep}
                                    disabled={profileSaving}
                                    className="h-10 rounded-full px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-200 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10"
                                  >
                                    Maybe later
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={profileSaving}
                                    className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                                  >
                                    {profileSaving ? "Saving..." : "Save & continue"}
                                    {!profileSaving && <ArrowRight size={16} />}
                                  </button>
                                </div>
                              </form>
                            </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!currentProfileStep && (
                <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-4 dark:bg-emerald-400/10">
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    {completedProfileSteps === availableProfileSteps.length
                      ? "Everything is up to date."
                      : "You’ve reached the end for now. You can return to any unfinished detail later."}
                  </p>
                  {completedProfileSteps < availableProfileSteps.length && (
                    <button
                      type="button"
                      onClick={() => setActiveProfileStep(
                        getFirstUnfilledStep(user, availableProfileSteps),
                      )}
                      className="mt-2 text-sm font-bold text-emerald-900 underline underline-offset-2 dark:text-emerald-100"
                    >
                      Continue profile
                    </button>
                  )}
                  {completedProfileSteps === availableProfileSteps.length && (
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                      You can edit any completed step whenever you like.
                    </p>
                  )}
                </div>
              )}

              {profileFeedback && (
                <p
                  role={profileFeedback.type === "error" ? "alert" : "status"}
                  className={`mt-4 text-sm ${
                    profileFeedback.type === "error"
                      ? "text-rose-600 dark:text-rose-300"
                      : "text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {profileFeedback.message}
                </p>
              )}
            </section>

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Notifications
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Choose whether this device can send birthday reminders.
                </p>
              </div>
              <BirthdayPushSetup />
            </section>

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Appearance
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Choose how the member portal looks
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={theme === "dark"}
                onClick={toggleTheme}
                className="flex w-full items-center justify-between ui-card rounded-[24px] border p-5 text-left"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {theme === "dark" ? <Sun size={21} /> : <Moon size={21} />}
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900 dark:text-white">Theme</span>
                    <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                      Currently using {theme} mode
                    </span>
                  </span>
                </span>
                <span
                  className={`relative h-7 w-12 rounded-full transition-colors ${
                    theme === "dark" ? "bg-indigo-700" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      theme === "dark" ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </section>

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Account security
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Keep your account and credentials protected
                </p>
              </div>

              <div className="overflow-hidden ui-card rounded-[24px] border">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(true)}
                  className="flex w-full items-center gap-3 p-5 text-left transition-colors hover:bg-[#f8f9fb] dark:hover:bg-slate-800/70"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <LockKeyhole size={21} />
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900 dark:text-white">
                      Change password
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">
                      Update your account password
                    </span>
                  </span>
                </button>

                <div className="border-t border-[#e5e7eb]/70 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3 p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <ShieldCheck size={21} />
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Account protection
                      </p>
                      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                        Keep your account credentials private.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-[#e5e7eb]/70 p-5 dark:border-white/[0.08]">
                    <LogoutButton className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-rose-200 px-5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/40" />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/50 dark:bg-rose-950/20 sm:p-6">
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-rose-800 dark:text-rose-200">
                  Danger zone
                </h2>
                <p className="mt-1 text-sm text-rose-700/80 dark:text-rose-200/75">
                  Permanently remove your personal account details and access.
                </p>
              </div>
              <div className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-white p-4 dark:border-rose-900/50 dark:bg-[#14161f] sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    Delete account
                  </p>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    Your profile and activity data will be removed. Church service,
                    contribution, and leadership history will be retained with your
                    identifying details anonymized.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeletionError("");
                    setDeletionStage("reason");
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-rose-300 px-5 text-sm font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-950/60"
                >
                  Delete account
                </button>
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      <Navibar />

      <Modal
        isOpen={deletionStage !== null}
        onClose={closeDeletionFlow}
        title={deletionStage === "warning" ? "Before you delete your account" : "Why are you leaving?"}
      >
        {deletionStage === "reason" ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Your feedback helps us understand what could be improved.
            </p>
            <label
              htmlFor="account-deletion-reason"
              className="block text-sm font-bold text-slate-800 dark:text-slate-100"
            >
              Select a reason
            </label>
            <select
              id="account-deletion-reason"
              value={deletionReason}
              onChange={(event) => {
                setDeletionReason(event.target.value);
                setDeletionError("");
              }}
              className="ui-input ui-select w-full px-4 py-3 text-sm"
            >
              <option value="">Choose one</option>
              <option value="no-longer-using">I no longer use this account</option>
              <option value="duplicate-account">I have a duplicate account</option>
              <option value="privacy-concerns">I have privacy concerns</option>
              <option value="other">Other</option>
            </select>
            {deletionReason === "other" && (
              <label
                htmlFor="account-deletion-other"
                className="block text-sm font-bold text-slate-800 dark:text-slate-100"
              >
                Tell us why
                <textarea
                  id="account-deletion-other"
                  value={deletionOtherReason}
                  onChange={(event) => {
                    setDeletionOtherReason(event.target.value);
                    setDeletionError("");
                  }}
                  maxLength={500}
                  rows={3}
                  className="ui-input mt-2 w-full px-4 py-3 text-sm font-normal"
                />
              </label>
            )}
            {deletionError && (
              <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-300">
                {deletionError}
              </p>
            )}
            <div className="flex gap-3 pt-1">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                onClick={() => {
                  if (!deletionReason || (deletionReason === "other" && !deletionOtherReason.trim())) {
                    setDeletionError("Choose a reason before continuing.");
                    return;
                  }
                  setDeletionError("");
                  setDeletionStage("warning");
                }}
              >
                Continue
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={closeDeletionFlow}
                disabled={deletingAccount}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                Your account access, profile details and photos, birthday content,
                device notifications, registrations, and personal activity metrics
                will be removed. This cannot be undone.
              </p>
              <p>
                Church service attendance, contributions, and leadership/audit
                history will remain. Your name and other identifying details in
                retained history will be anonymized.
              </p>
            </div>
            {deletionError && (
              <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-300">
                {deletionError}
              </p>
            )}
            <div className="flex flex-col gap-3">
              <Button
                variant="danger"
                size="lg"
                className="w-full"
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
              >
                {deletingAccount ? "Deleting account..." : "I'm taking the risk"}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="w-full"
                onClick={closeDeletionFlow}
                disabled={deletingAccount}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => {
          if (passwordSaving) return;
          setIsPasswordModalOpen(false);
          setPasswordFeedback(null);
          setPasswords({ current: "", new: "", confirm: "" });
          setShowPassword(false);
        }}
        title="Change Password"
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handlePasswordUpdate();
          }}
        >
          {[
            ["Current Password", "current"],
            ["New Password", "new"],
            ["Confirm New Password", "confirm"],
          ].map(([label, key]) => (
            <div key={key}>
              <label
                htmlFor={`settings-password-${key}`}
                className="mb-1.5 block text-sm font-bold text-slate-700 dark:text-slate-200"
              >
                {label}
              </label>
              <div className="relative">
                <input
                  id={`settings-password-${key}`}
                  data-autofocus={key === "current" ? "" : undefined}
                  type={showPassword ? "text" : "password"}
                  autoComplete={key === "current" ? "current-password" : "new-password"}
                  value={passwords[key]}
                  onChange={(event) => {
                    setPasswordFeedback(null);
                    setPasswords((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }));
                  }}
                  className="ui-input w-full px-4 py-3 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          ))}
          {passwordFeedback && (
            <p
              role={passwordFeedback.type === "error" ? "alert" : "status"}
              className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                passwordFeedback.type === "error"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200"
                  : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
              }`}
            >
              {passwordFeedback.message}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={passwordSaving}
          >
            {passwordSaving ? "Updating password..." : "Save changes"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
