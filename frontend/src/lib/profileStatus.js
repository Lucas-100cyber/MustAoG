import { getDepartments } from "./departments.js";

const profileCompletionFields = [
  "phone",
  "studentId",
  "departments",
  "programme",
  "yearOfStudy",
  "cellGroup",
  "dateOfBirth",
];

function hasValue(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function hasFieldValue(user, field) {
  if (field === "departments") {
    return getDepartments(user).length > 0;
  }
  return hasValue(user?.[field]);
}

export function isProfileComplete(user) {
  const progress = getProfileProgress(user);
  return progress.completedSteps === progress.totalSteps;
}

export function getFirstIncompleteProfileField(user) {
  return getProfileFields(user).find((field) => !hasFieldValue(user, field));
}

export function getProfileProgress(user) {
  const fields = getProfileFields(user);
  const completedDetails = fields.filter((field) =>
    hasFieldValue(user, field),
  ).length;
  const totalSteps = fields.length + 1;
  const completedSteps = completedDetails + 1;

  return {
    completedDetails,
    completedSteps,
    totalSteps,
    percentage: Math.round((completedSteps / totalSteps) * 100),
  };
}

function getProfileFields(user) {
  return user?.role === "cell-admin"
    ? profileCompletionFields.filter((field) => field !== "cellGroup")
    : profileCompletionFields;
}
