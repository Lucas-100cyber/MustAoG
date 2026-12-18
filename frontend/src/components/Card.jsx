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
    default: "bg-white border-transparent text-gray-900 shadow-none min-h-40",
    light: "bg-white border-transparent text-gray-900 shadow-none",
    secondary: "bg-gray-100 border-transparent text-gray-900 shadow-none",
    outlined: "bg-white border-gray-200 text-gray-900 shadow-none",
    dark: "bg-gray-900 border-transparent text-white shadow-none",
  };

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