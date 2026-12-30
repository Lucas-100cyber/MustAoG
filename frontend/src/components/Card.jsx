export default function Card({
  variant = "default",
  padding = "md",
  className = "",
  children,
  ...props
}) {
  const variantStyles = {
    error:
      "mx-auto mt-10 w-full max-w-md border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-200",
    square: "rounded-none border-slate-200 bg-white text-slate-900 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100",
    default:
      "border-[#e5e7eb] bg-white text-slate-900 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100",
    light:
      "border-[#e5e7eb] bg-white text-slate-900 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100",
    secondary:
      "border-indigo-100 bg-indigo-50/80 text-indigo-950 dark:border-indigo-400/20 dark:bg-indigo-950/40 dark:text-indigo-100",
    outlined:
      "border-[#e5e7eb] bg-white text-slate-900 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100",
    dark: "border-transparent bg-slate-900 text-white shadow-none dark:bg-slate-950",
  };
  const surfaceClass =
    variant === "error" || variant === "dark" ? "" : "ui-card";

  const paddingStyles = {
    none: "p-0",
    sm: "p-3",
    md: "p-5",
    lg: "p-6",
    xl: "p-8",
  };

  return (
    <div
      className={`
        rounded-3xl border
        ${surfaceClass}
        ${variantStyles[variant] || variantStyles.default}
        ${paddingStyles[padding] || paddingStyles.md}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}
