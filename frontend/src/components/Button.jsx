export default function Button({
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  className = "",
  children,
  ...props
}) {
  const variantStyles = {
    primary:
      "border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_10px_28px_-12px_rgba(81,71,229,0.75)] hover:from-indigo-500 hover:to-indigo-600 hover:shadow-[0_14px_34px_-12px_rgba(81,71,229,0.65)] dark:border-indigo-400/20 dark:from-indigo-500 dark:to-indigo-700",
    secondary:
      "border border-slate-200 bg-white text-slate-800 shadow-sm hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-800 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-100 dark:hover:border-indigo-400/30 dark:hover:bg-white/[0.09]",
    success:
      "border border-emerald-500/20 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_10px_28px_-12px_rgba(16,185,129,0.65)] hover:from-emerald-500 hover:to-teal-500",
    danger:
      "border border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-300 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60",
    warning:
      "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-100 dark:hover:bg-amber-300/15",
    outline:
      "border border-indigo-200 bg-transparent text-indigo-800 hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-400/30 dark:text-indigo-200 dark:hover:bg-indigo-950/50",
    ghost:
      "bg-transparent text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-white/10",
    light:
      "border border-indigo-100 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-200 dark:hover:bg-indigo-500/20",
  };

  const sizeStyles = {
    sm: "h-9 px-3.5 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-sm",
    xl: "h-14 px-8 text-base",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center gap-2 rounded-full font-bold
        transition-all duration-200 focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-indigo-400 focus-visible:ring-offset-2
        dark:focus-visible:ring-offset-slate-950
        disabled:cursor-not-allowed disabled:opacity-50
        ${variantStyles[variant] || variantStyles.primary}
        ${sizeStyles[size] || sizeStyles.md}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}
