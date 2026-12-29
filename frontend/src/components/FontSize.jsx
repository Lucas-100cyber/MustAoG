export function H1({ variant = "primary", color = "", children }) {
  const variantStyles = {
    primary:
      "text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-700 dark:text-indigo-300",
  };

  return <p className={`${variantStyles[variant]} ${color}`}>{children}</p>;
}

export function H2({ variant = "primary", color = "", children }) {
  const variantStyles = {
    primary:
      "mt-2 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl",
  };

  return <h2 className={`${variantStyles[variant]} ${color}`}>{children}</h2>;
}

export function H3({ variant = "primary", color = "", children }) {
  const variantStyles = {
    primary: "text-xl font-extrabold leading-snug tracking-tight",
  };

  return <h3 className={`${variantStyles[variant]} ${color}`}>{children}</h3>;
}

export function P({ variant = "primary", color = "", className = "", children }) {
  const variantStyles = {
    primary:
      "mt-3 max-w-[65ch] text-[15px] leading-relaxed text-slate-600 dark:text-slate-300",
  };

  return <p className={`${variantStyles[variant]} ${color} ${className}`}>{children}</p>;
}
