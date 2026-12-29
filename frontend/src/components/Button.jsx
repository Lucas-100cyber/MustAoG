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
      "bg-indigo-700 text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500",
    secondary:
      "bg-white text-indigo-950 border border-[#e5e7eb] hover:bg-[#f3f4f6] dark:bg-slate-900 dark:text-indigo-100 dark:border-white/10 dark:hover:bg-slate-800",
    success:
      "bg-indigo-700 text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500",
    danger:
      "bg-rose-50 text-rose-700 border border-rose-100 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/40 dark:hover:bg-rose-950/60",
    warning:
      "bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-white/10 dark:hover:bg-slate-700",
    outline:
      "bg-transparent border border-indigo-200 text-indigo-900 hover:bg-indigo-50 dark:border-indigo-400/30 dark:text-indigo-200 dark:hover:bg-indigo-950/50",
    ghost:
      "bg-transparent text-indigo-800 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-white/10",
    light:
      "bg-indigo-50 text-indigo-900 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950",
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
        inline-flex items-center justify-center gap-2
        rounded-full font-bold shadow-sm transition-colors
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2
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