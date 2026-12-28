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
    primary: "bg-indigo-900 text-white hover:bg-indigo-950",
    secondary: "bg-white text-indigo-950 hover:bg-indigo-50 border border-indigo-100",
    success: "bg-indigo-700 text-white hover:bg-indigo-800",
    danger: "bg-red-50 text-red-600 hover:bg-red-100",
    warning: "bg-yellow-50 text-yellow-700 hover:bg-yellow-100",
    outline: "bg-transparent border border-indigo-200 text-indigo-900 hover:bg-indigo-50",
    ghost: "bg-transparent text-indigo-800 hover:bg-indigo-50",
    light: "bg-indigo-50 text-indigo-900 hover:bg-indigo-100",
  };

  const sizeStyles = {
    sm: "px-3 py-2 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
    xl: "px-8 py-3.5 text-lg",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-xl font-semibold shadow-sm
        focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2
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