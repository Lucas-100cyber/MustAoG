import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  Moon,
  Phone,
  Sun,
  UserRound,
  Users,
} from "lucide-react";

import logo from "../assets/logo.jpeg";
import useTheme from "../hooks/useTheme.js";
import { registerAccount } from "../lib/authApi.js";

const departments = ["Ushering", "Praise Team", "Media Team", "Evangelism", "Social Welfare"];
const cells = ["Philadelphia", "Betsaida", "Jerusalem", "Antioch"];

export default function Register() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
    dateOfBirth: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (event) => {
    setError("");
    setSuccess("");
    setFormData((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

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
      setSuccess("Account created successfully.");
      setFormData((current) => ({
        ...current,
        password: "",
        confirmPassword: "",
      }));
    } catch (registrationError) {
      setError(registrationError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = [
    { label: "Full name", name: "fullName", icon: UserRound, type: "text", placeholder: "Enter your full name", autoComplete: "name" },
    { label: "Email address", name: "email", icon: Mail, type: "email", placeholder: "you@example.com", autoComplete: "email" },
    { label: "Phone number", name: "phone", icon: Phone, type: "tel", placeholder: "Enter your phone number", autoComplete: "tel" },
    { label: "Date of birth", name: "dateOfBirth", icon: CalendarDays, type: "date", placeholder: "", autoComplete: "bday" },
  ];

  const inputClass =
    "w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="min-h-screen bg-[#f5f7f6] text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="" className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-sm font-extrabold">MUST <span className="text-emerald-700 dark:text-emerald-400">AoG</span></p>
            <p className="text-[9px] tracking-[0.15em] text-slate-500">CREATE ACCOUNT</p>
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <Link to="/" className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Back to landing page">
            <ArrowLeft size={20} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700 dark:text-emerald-400">
            Join the community
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Create your account</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Provide your personal, academic and church details to join the member portal.
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <section className="rounded-[28px] bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
            <h2 className="mb-5 font-bold">Personal information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(({ label, name, icon: Icon, type, placeholder, autoComplete }) => (
                <div key={name} className={name === "fullName" ? "sm:col-span-2" : ""}>
                  <label htmlFor={name} className="mb-2 block text-sm font-bold">{label}</label>
                  <div className="relative">
                    <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id={name}
                      name={name}
                      type={type}
                      autoComplete={autoComplete}
                      value={formData[name]}
                      onChange={handleChange}
                      placeholder={placeholder}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
            <h2 className="mb-5 font-bold">Academic information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Student ID", "studentId", GraduationCap, "Enter your student ID"],
                ["Programme", "programme", GraduationCap, "e.g. Computer Science"],
              ].map(([label, name, Icon, placeholder]) => (
                <div key={name}>
                  <label htmlFor={name} className="mb-2 block text-sm font-bold">{label}</label>
                  <div className="relative">
                    <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input id={name} name={name} value={formData[name]} onChange={handleChange} placeholder={placeholder} required className={inputClass} />
                  </div>
                </div>
              ))}
              <div>
                <label htmlFor="department" className="mb-2 block text-sm font-bold">Department</label>
                <div className="relative">
                  <Building2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select id="department" name="department" value={formData.department} onChange={handleChange} required className={`${inputClass} appearance-none pr-4`}>
                    <option value="">Select department</option>
                    {departments.map((department) => <option key={department}>{department}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="yearOfStudy" className="mb-2 block text-sm font-bold">Year of study</label>
                <select id="yearOfStudy" name="yearOfStudy" value={formData.yearOfStudy} onChange={handleChange} required className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800">
                  <option value="">Select year</option>
                  {["First Year", "Second Year", "Third Year", "Fourth Year", "Fifth Year", "Other"].map((year) => <option key={year}>{year}</option>)}
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
            <h2 className="mb-5 font-bold">Church information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cellGroup" className="mb-2 block text-sm font-bold">Cell group</label>
                <div className="relative">
                  <Users size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select id="cellGroup" name="cellGroup" value={formData.cellGroup} onChange={handleChange} required className={`${inputClass} appearance-none pr-4`}>
                    <option value="">Select cell group</option>
                    {cells.map((cell) => <option key={cell}>{cell}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ministry" className="mb-2 block text-sm font-bold">Ministry <span className="font-normal text-slate-400">(optional)</span></label>
                <input id="ministry" name="ministry" value={formData.ministry} onChange={handleChange} placeholder="Enter your ministry" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800" />
              </div>
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
            <h2 className="mb-5 font-bold">Account security</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["password", "Password", showPassword, setShowPassword],
                ["confirmPassword", "Confirm password", showConfirmPassword, setShowConfirmPassword],
              ].map(([name, label, visible, setVisible]) => (
                <div key={name}>
                  <label htmlFor={name} className="mb-2 block text-sm font-bold">{label}</label>
                  <div className="relative">
                    <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id={name}
                      name={name}
                      type={visible ? "text" : "password"}
                      autoComplete="new-password"
                      value={formData[name]}
                      onChange={handleChange}
                      placeholder={name === "password" ? "Create a password" : "Confirm your password"}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button type="button" onClick={() => setVisible((current) => !current)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-label={visible ? "Hide password" : "Show password"}>
                      {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-400">Use at least 8 characters.</p>
          </section>

          {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/40">{error}</p>}
          {success && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span>{success}</span>
              <button type="button" onClick={() => navigate("/login")} className="font-bold">Sign in <ArrowRight size={14} className="inline" /></button>
            </div>
          )}

          <button type="submit" disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "Creating account..." : "Create account"}
            <ArrowRight size={17} />
          </button>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account? <Link to="/login" className="font-bold text-emerald-700 dark:text-emerald-400">Sign in</Link>
          </p>
        </motion.form>
      </main>
    </div>
  );
}
