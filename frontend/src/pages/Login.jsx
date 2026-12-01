import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import {
  Church,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";
import { rolePaths } from "../data/roleDashboards.js";
import useAuth from "../context/useAuth.js";

export default function Login() {
  const navigate = useNavigate();
  const { user, isLoading, signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const authenticatedUser = await signIn(formData.email, formData.password);
      navigate(rolePaths[authenticatedUser.role] || "/login", { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F2F2F2] text-sm text-gray-500">
        Checking your account...
      </main>
    );
  }

  if (user) {
    return <Navigate to={rolePaths[user.role] || "/login"} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F2F2] px-4 py-8 text-gray-900">

      {/* Branding */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
            <Church size={25} strokeWidth={1.8} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              MUST <span className="text-gray-500">AoG</span>
            </h1>

            <p className="text-[10px] font-medium tracking-wider text-gray-500">
              Annointing without measure
            </p>
          </div>
        </div>
        <ThemeToggle />
      </div>

      {/* Login Content */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">

        <div className="mb-7">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            MUST AoG Portal
          </span>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Welcome back!
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Sign in to continue to your church workspace.
          </p>
        </div>

        <Card padding="lg">

          <form onSubmit={handleLogin} className="space-y-5">

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-4 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-gray-400 focus:bg-white"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-gray-700"
                >
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-gray-600 hover:text-black"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-12 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-gray-400 focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Login Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
              <ArrowRight size={18} />
            </Button>

            <p className="mt-7 text-center text-sm text-gray-500">
  Don't have an account?{" "}
  <Link
    to="/register"
    className="font-semibold text-gray-900 hover:underline"
  >
    Create Account
  </Link>
</p>

          </form>

          

        </Card>

        {/* Security Notice */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-400">
          <ShieldCheck size={16} />
          Your account information is protected.
        </div>

      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} MUST AoG Member Portal
      </footer>

    </div>
  );
}