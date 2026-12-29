import React from "react";
import { TriangleAlert } from "lucide-react";
import Button from "./Button";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught an error", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#f8f9fb] p-6 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
          <div className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
              <TriangleAlert size={24} />
            </span>
            <h1 className="mt-4 text-xl font-extrabold tracking-tight">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              An unexpected error occurred. Reload to return home.
            </p>
            <Button
              size="lg"
              className="mt-6 w-full"
              onClick={() => {
                window.location.href = "/";
              }}
            >
              Back to home
            </Button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
