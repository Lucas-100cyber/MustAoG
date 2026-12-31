import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";

import logo from "../assets/logo.jpeg";
import { resetPassword } from "../lib/authApi.js";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (resetError) {
      setError(resetError.message || "Password could not be reset.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page app-shell min-h-screen bg-[#f8f9fb] text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
        <Link to="/login" className="flex items-center gap-3">
          <img src={logo} alt="" className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-sm font-extrabold">MustAG</p>
            <p className="text-[9px] tracking-[0.15em] text-slate-500">MEMBER PORTAL</p>
          </div>
        </Link>
        <Link
          to="/login"
          className="rounded-full p-2.5 text-slate-600 hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Back to sign in"
        >
          <ArrowLeft size={20} />
        </Link>
      </header>

      <main className="mx-auto flex max-w-md flex-col px-4 pb-12 pt-6 sm:px-6">
        <section className="ui-card rounded-[30px] border p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <ShieldCheck size={22} />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Choose a new password</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Use at least 8 characters. The reset link can only be used once and expires after 30 minutes.
          </p>

          {done ? (
            <div className="mt-6 space-y-4">
              <p
                role="status"
                className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                Your password was reset. You can now sign in with your new password.
              </p>
              <Link
                to="/login"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white"
              >
                Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label htmlFor="reset-password" className="block text-sm font-bold">
                New password
                <div className="relative mt-1.5">
                  <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="ui-input w-full py-3.5 pl-11 pr-4 text-sm"
                  />
                </div>
              </label>
              <label htmlFor="reset-confirm" className="block text-sm font-bold">
                Confirm new password
                <input
                  id="reset-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  className="ui-input mt-1.5 w-full px-4 py-3.5 text-sm"
                />
              </label>
              {error && (
                <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-950/40">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting || !token}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-60"
              >
                {submitting ? "Resetting..." : "Reset password"}
              </button>
              {!token && (
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  No token found.{" "}
                  <Link to="/forgot-password" className="font-bold text-indigo-700 dark:text-indigo-300">
                    Request a new link
                  </Link>
                </p>
              )}
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
