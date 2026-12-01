import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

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
import { rolePaths, userRoles } from "../data/roleDashboards.js";

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: "member",
  });

  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleLogin = (event) => {
    event.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    // Connect authentication backend here.
    console.log({
      ...formData,
      rememberMe,
    });

    // Temporary navigation for frontend testing.
    // Replace with navigation after successful authentication.
    navigate(rolePaths[formData.role]);
  };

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

            <div>
              <label
                htmlFor="role"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Sign in as
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm outline-none transition-colors focus:border-gray-400 focus:bg-white"
              >
                {userRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs leading-5 text-gray-500">
                Role selection is for preview. Your organization must assign
                roles through a connected authentication service.
              </p>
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

            {/* Remember Me */}
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 accent-black"
              />

              <span className="text-sm text-gray-600">
                Remember me
              </span>
            </label>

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
              className="w-full"
            >
              Sign In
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