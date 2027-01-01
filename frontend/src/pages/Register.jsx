import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

import logo from "../assets/logo.jpeg";
import useAuth from "../context/useAuth.js";
import { registerAccount } from "../lib/authApi.js";
import { getRolePaths } from "../lib/rolePaths.js";

export default function Register() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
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

    setIsSubmitting(true);
    try {
      const newUser = await registerAccount(formData);
      if (newUser?.id) {
        setUser(newUser);
        setFormData((current) => ({ ...current, password: "" }));
        navigate(getRolePaths(newUser.role).home, { replace: true });
        return;
      }
      setSuccess("Account created successfully. You can add the rest of your profile in Settings anytime.");
      setFormData((current) => ({ ...current, password: "" }));
    } catch (registrationError) {
      setError(registrationError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = [
    {
      label: "Full name",
      name: "fullName",
      icon: UserRound,
      type: "text",
      placeholder: "Enter your full name",
      autoComplete: "name",
    },
    {
      label: "Email address",
      name: "email",
      icon: Mail,
      type: "email",
      placeholder: "you@example.com",
      autoComplete: "email",
    },
  ];

  const inputClass =
    "ui-input w-full py-3.5 pl-11 pr-4 text-sm";

  return (
    <div className="auth-page app-shell min-h-screen bg-[#f8f9fb] text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">
      <header className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="" className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-sm font-extrabold">MustAG</p>
            <p className="text-[9px] tracking-[0.15em] text-slate-500">CREATE ACCOUNT</p>
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <Link to="/" className="rounded-full p-2.5 text-slate-600 hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Back to landing page">
            <ArrowLeft size={20} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-14 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-indigo-700 dark:text-indigo-400">
            Join the community
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Create your account</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Start with your name, email, and a password. You can complete your profile in Settings after signing in.
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <section className="ui-card space-y-4 rounded-[30px] border p-5 sm:p-7">
            {fields.map(({ label, name, icon: Icon, type, placeholder, autoComplete }) => (
              <div key={name}>
                <label htmlFor={name} className="mb-1.5 block text-sm font-bold">{label}</label>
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
                    maxLength={name === "fullName" ? 120 : 254}
                    className={inputClass}
                  />
                </div>
              </div>
            ))}

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-bold">Password</label>
              <div className="relative">
                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  minLength={8}
                  maxLength={72}
                  required
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-400">Use at least 8 characters.</p>
            </div>
          </section>

          {error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-950/40">{error}</p>}
          {success && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
              <span>{success}</span>
              <button type="button" onClick={() => navigate("/login")} className="font-bold">Sign in <ArrowRight size={14} className="inline" /></button>
            </div>
          )}

          <button type="submit" disabled={isSubmitting} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-indigo-400/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_14px_36px_-16px_rgba(81,71,229,0.8)] transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-indigo-600 disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "Creating account..." : "Create account"}
            <ArrowRight size={17} />
          </button>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account? <Link to="/login" className="font-bold text-indigo-700 dark:text-indigo-400">Sign in</Link>
          </p>
        </motion.form>
      </main>
    </div>
  );
}
