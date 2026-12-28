export default function Card({
  variant = "default",
  padding = "md",
  className = "",
  children,
  ...props
}) {
  const variantStyles = {
    error:"bg-red-500 w-[400px]  border-transparent text-white shadow-none mx-auto mt-[50%] ",
    square : "rounded-none ",
    default: "bg-white border-indigo-100/70 text-slate-900 shadow-sm min-h-40 dark:text-slate-100",
    light: "bg-white border-indigo-100/70 text-slate-900 shadow-sm dark:text-slate-100",
    secondary: "bg-indigo-50 border-indigo-100/70 text-indigo-950 shadow-sm dark:text-indigo-100",
    outlined: "bg-white border-indigo-100 text-slate-900 shadow-sm dark:text-slate-100",
    dark: "bg-gray-900 border-transparent text-white shadow-none",
  };
  const surfaceClass = variant === "error" || variant === "dark" ? "" : "ui-card";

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
        rounded-3xl
        border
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