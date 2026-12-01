import { useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  GraduationCap,
  Building2,
  Users,
  ArrowRight,
  Church,
} from "lucide-react";

import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";
import { registerAccount } from "../lib/authApi.js";

const departments = [
  "Ushering",
  "Praise Team",
  "Media Team",
  "Evangelism",
  "Social Welfare",
];

const cellGroups = [
  "Philadelphia",
  "Betsaida",
  "Jerusalem",
  "Antioch",
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-11 pr-4 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-gray-400 focus:bg-white";

const labelClass =
  "mb-2 block text-sm font-semibold text-gray-700";

const iconClass =
  "absolute left-4 top-1/2 -translate-y-1/2 text-gray-400";

function SelectField({
  label,
  name,
  icon: Icon,
  options,
  placeholder,
  formData,
  onChange,
}) {
  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>

      <div className="relative">
        <Icon size={19} className={iconClass} />

        <select
          id={name}
          name={name}
          value={formData[name]}
          onChange={onChange}
          required
          className={`${inputClass} appearance-none cursor-pointer pr-10`}
        >
          <option value="">{placeholder}</option>

          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
          ▾
        </span>
      </div>
    </div>
  );
}

function InputField({
  label,
  name,
  icon: Icon,
  type = "text",
  placeholder,
  required = true,
  autoComplete,
  formData,
  onChange,
}) {
  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label} {!required && (
          <span className="font-normal text-gray-400">(Optional)</span>
        )}
      </label>

      <div className="relative">
        <Icon size={19} className={iconClass} />

        <input
          id={name}
          name={name}
          type={type}
          value={formData[name]}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          className={inputClass}
        />
      </div>
    </div>
  );
}

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    studentId: "",
    department: "",
    programme: "",
    yearOfStudy: "",
    cellGroup: "",
    ministry: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const requiredFields = [
      "fullName",
      "email",
      "phone",
      "studentId",
      "department",
      "programme",
      "yearOfStudy",
      "cellGroup",
      "password",
      "confirmPassword",
    ];

    const hasEmptyField = requiredFields.some(
      (field) => !formData[field].trim()
    );

    if (hasEmptyField) {
      setError("Please complete all required fields.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await registerAccount(formData);
      setSuccess("Your account has been created. You can now sign in.");
      setFormData((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));
    } catch (registrationError) {
      setError(registrationError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] px-4 py-8 text-gray-900">

      {/* Branding */}
      <div className="mx-auto flex w-full max-w-lg items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
            <Church size={25} strokeWidth={1.8} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              MUST <span className="text-gray-500">AoG</span>
            </h1>

            <p className="text-[10px] font-medium tracking-wider text-gray-500">
              Anointing without measure
            </p>
          </div>
        </div>
        <ThemeToggle />
      </div>

      <main className="mx-auto w-full max-w-lg py-10">

        {/* Heading */}
        <div className="mb-7">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            Member Portal
          </span>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Create your account
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Join our church community by providing your personal,
            academic and membership details.
          </p>
        </div>

        <Card padding="lg">
          <form onSubmit={handleRegister} className="space-y-7">

            {/* Personal Information */}
            <section>
              <h3 className="mb-4 text-sm font-bold text-gray-900">
                Personal Information
              </h3>

              <div className="space-y-4">
                <InputField
                  label="Full Name"
                  name="fullName"
                  icon={UserRound}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  formData={formData}
                  onChange={handleChange}
                />

                <InputField
                  label="Email Address"
                  name="email"
                  icon={Mail}
                  type="email"
                  placeholder="example@email.com"
                  autoComplete="email"
                  formData={formData}
                  onChange={handleChange}
                />

                <InputField
                  label="Phone Number"
                  name="phone"
                  icon={Phone}
                  type="tel"
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                  formData={formData}
                  onChange={handleChange}
                />
              </div>
            </section>

            <div className="border-t border-gray-100" />

            {/* Academic Information */}
            <section>
              <h3 className="mb-4 text-sm font-bold text-gray-900">
                Academic Information
              </h3>

              <div className="space-y-4">
                <InputField
                  label="Student ID"
                  name="studentId"
                  icon={GraduationCap}
                  placeholder="Enter your student ID"
                  formData={formData}
                  onChange={handleChange}
                />

                <SelectField
                  label="Department"
                  name="department"
                  icon={Building2}
                  options={departments}
                  placeholder="Select your department"
                  formData={formData}
                  onChange={handleChange}
                />

                <InputField
                  label="Programme"
                  name="programme"
                  icon={GraduationCap}
                  placeholder="e.g. Bachelor of Science in Computer Science"
                  formData={formData}
                  onChange={handleChange}
                />

                <div>
                  <label htmlFor="yearOfStudy" className={labelClass}>
                    Year of Study
                  </label>

                  <select
                    id="yearOfStudy"
                    name="yearOfStudy"
                    value={formData.yearOfStudy}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm outline-none focus:border-gray-400 focus:bg-white"
                  >
                    <option value="">Select your year of study</option>
                    <option value="First Year">First Year</option>
                    <option value="Second Year">Second Year</option>
                    <option value="Third Year">Third Year</option>
                    <option value="Fourth Year">Fourth Year</option>
                    <option value="Fifth Year">Fifth Year</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </section>

            <div className="border-t border-gray-100" />

            {/* Church Information */}
            <section>
              <h3 className="mb-4 text-sm font-bold text-gray-900">
                Church Information
              </h3>

              <div className="space-y-4">
                <SelectField
                  label="Cell Group"
                  name="cellGroup"
                  icon={Users}
                  options={cellGroups}
                  placeholder="Select your cell group"
                  formData={formData}
                  onChange={handleChange}
                />

                <InputField
                  label="Ministry"
                  name="ministry"
                  icon={Church}
                  placeholder="Enter your ministry"
                  required={false}
                  formData={formData}
                  onChange={handleChange}
                />
              </div>
            </section>

            <div className="border-t border-gray-100" />

            {/* Account Security */}
            <section>
              <h3 className="mb-4 text-sm font-bold text-gray-900">
                Account Security
              </h3>

              <div className="space-y-4">

                {/* Password */}
                <div>
                  <label htmlFor="password" className={labelClass}>
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole size={19} className={iconClass} />

                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Create a password"
                      autoComplete="new-password"
                      required
                      className={`${inputClass} pr-12`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-gray-400">
                    Use at least 8 characters.
                  </p>
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="confirmPassword" className={labelClass}>
                    Confirm Password
                  </label>

                  <div className="relative">
                    <LockKeyhole size={19} className={iconClass} />

                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Confirm your password"
                      autoComplete="new-password"
                      required
                      className={`${inputClass} pr-12`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Feedback */}
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </p>
            )}
            {success && (
              <p
                role="status"
                className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700"
              >
                {success}{" "}
                <Link to="/login" className="font-semibold underline">
                  Sign in
                </Link>
              </p>
            )}

            {/* Submit */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? "Creating account..." : "Create Account"}
              <ArrowRight size={18} />
            </Button>

          </form>
        </Card>

        {/* Login Link */}
        <p className="mt-7 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-gray-900 hover:underline"
          >
            Sign In
          </Link>
        </p>

      </main>

      <footer className="py-4 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} MUST AoG Member Portal
      </footer>

    </div>
  );
}