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
    primary: "bg-gray-900 text-white hover:bg-gray-800",
    secondary: "bg-white text-gray-900 hover:bg-gray-100 border border-gray-200",
    success: "bg-green-600 text-white hover:bg-green-700",
    danger: "bg-red-50 text-red-600 hover:bg-red-100",
    warning: "bg-yellow-50 text-yellow-700 hover:bg-yellow-100",
    outline: "bg-transparent border border-gray-300 text-gray-800 hover:bg-gray-100",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100",
    light: "bg-gray-100 text-gray-800 hover:bg-gray-200",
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
        rounded-xl font-medium
        transition-colors duration-200
        focus:outline-none focus:ring-2 focus:ring-gray-300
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