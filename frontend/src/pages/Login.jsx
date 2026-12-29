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
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";

import logo from "../assets/logo.jpeg";
import loginImage from "../assets/images/community.jpg";
import useTheme from "../hooks/useTheme.js";
import { loginAccount } from "../lib/authApi.js";
import useAuth from "../context/useAuth.js";

const roleRoutes = {
  member: "/member/home",
  "cell-admin": "/cell-admin",
  "church-admin": "/church-admin",
  "department-director": "/department-director",
  "project-director": "/department-director",
  superadmin: "/superadmin",
  "program-coordinator": "/program-coordinator",
  "project-coordinator": "/program-coordinator",
  secretary: "/secretary",
};

export default function Login() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [formData, setFormData] = useState({ email: "", password: "" });

  const handleChange = (event) => {
    setError("");
    setFormData((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await loginAccount(
        formData.email,
        formData.password,
        rememberMe,
      );
      setUser(user);
      navigate(roleRoutes[user.role] || "/member/home", { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="" className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-sm font-extrabold">MUST <span className="text-indigo-700 dark:text-indigo-400">AoG</span></p>
            <p className="text-[9px] tracking-[0.15em] text-slate-500">MEMBER PORTAL</p>
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full p-2.5 text-slate-600 hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <Link to="/" className="rounded-full p-2.5 text-slate-600 hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Back to landing page">
            <ArrowLeft size={20} />
          </Link>
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-76px)] max-w-6xl items-center gap-8 px-4 pb-10 sm:px-6 lg:grid-cols-[1fr_440px] lg:px-10">
        <motion.section
          initial={{ opacity: 0, x: shouldReduceMotion ? 0 : -12 }}
          animate={{ opacity: 1, x: 0 }}
          className="hidden min-h-[540px] flex-col justify-end overflow-hidden rounded-[32px] border border-white/10 bg-[#0c0d12] p-10 text-white shadow-2xl shadow-indigo-950/20 lg:flex"
          style={{
            backgroundImage: `linear-gradient(to top, rgba(12,13,18,0.92), rgba(30,27,75,0.28)), url(${loginImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <ShieldCheck size={24} />
          </span>
          <h1 className="max-w-lg text-4xl font-extrabold tracking-tight">
            Welcome back to your community.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-slate-200">
            Sign in to stay connected with events, your cell and your church workspace.
          </p>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-md rounded-[28px] border border-[#e5e7eb]/80 bg-white p-6 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f] sm:p-8"
        >
          <div className="mb-6">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-700 dark:text-indigo-300">
              MUST AoG portal
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Sign in</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Enter your account details to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-100">
                Email address
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full rounded-2xl border border-[#e5e7eb] bg-[#f8f9fb] py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:focus:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-bold text-slate-800 dark:text-slate-100">Password</label>
                <button type="button" className="text-xs font-bold text-indigo-700 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full rounded-2xl border border-[#e5e7eb] bg-[#f8f9fb] py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:focus:bg-slate-900"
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
            </div>

            <label className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                name="rememberMe"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 rounded border-[#d1d5db] accent-indigo-700"
              />
              Keep me signed in
            </label>

            {error && (
              <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-950/40">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-indigo-700 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">
            New to the community?{" "}
            <Link to="/register" className="font-bold text-indigo-700 dark:text-indigo-400">
              Create account
            </Link>
          </p>
        </motion.section>
      </main>
    </div>
  );
}
