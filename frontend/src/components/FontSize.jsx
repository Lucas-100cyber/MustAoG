
export  function H1({variant='primary', color='', children}){
   const variantStyles = {
        primary : "mt-3 text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700 dark:text-emerald-400"
    }

   return (
    <p className={`${color} ${variantStyles[variant]}`}>{children}</p>
) 
}

export  function H2({variant='primary', color='', children}){
    const variantStyles = {
        primary : "mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl"
    }

   return (
    <p className={`${color} ${variantStyles[variant]}`}>{children}</p>
) 
}

export  function P({variant='primary', color='',className='', children}){
    const variantStyles = {
        primary : "mt-4 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300"
    }

   return (
    <p className={`${variantStyles[variant]} ${className}`}>{children}</p>
) 
}
