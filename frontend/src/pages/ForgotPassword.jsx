import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";

import logo from "../assets/logo.jpeg";
import { forgotPassword } from "../lib/authApi.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Enter the email address for your account.");
      return;
    }
    setSubmitting(true);
    try {
      setResult(await forgotPassword(email.trim()));
    } catch (requestError) {
      setError(requestError.message || "Password reset could not be started.");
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
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Forgot your password?</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Enter your account email and we will send you a secure link to choose a new password.
          </p>

          {result ? (
            <div className="mt-6 space-y-4">
              <p
                role="status"
                className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                {result.message ||
                  "If that email belongs to an active account, a reset link has been sent."}
              </p>
              {result.emailDeliveryConfigured === false && (
                <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  Email delivery is not configured on this server yet. Ask an
                  administrator to configure either Resend (
                  <code>RESEND_API_KEY</code>, <code>EMAIL_FROM</code>) or SMTP
                  (<code>SMTP_HOST</code>, <code>SMTP_USER</code>,{" "}
                  <code>SMTP_PASS</code>). Until then, the reset link is only
                  written to the backend server logs.
                </p>
              )}
              {result.devResetUrl && (
                <p className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
                  Development reset link:{" "}
                  <Link
                    to={result.devResetUrl.replace(/^https?:\/\/[^/]+/, "")}
                    className="font-bold underline"
                  >
                    open reset page
                  </Link>
                </p>
              )}
              <Link
                to="/login"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label htmlFor="forgot-email" className="block text-sm font-bold">
                Email address
                <div className="relative mt-1.5">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="ui-input w-full py-3.5 pl-11 pr-4 text-sm"
                  />
                </div>
              </label>
              {error && (
                <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-950/40">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-60"
              >
                {submitting ? "Sending..." : "Send reset link"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
