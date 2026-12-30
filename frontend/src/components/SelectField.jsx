import { useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

function normalizeOptions(options) {
  return options.map((option) => {
    if (typeof option === "string") {
      return { value: option, label: option, description: "" };
    }
    return {
      ...option,
      value: String(option.value ?? ""),
      label: String(option.label ?? option.value ?? ""),
      description: String(option.description ?? ""),
    };
  });
}

export default function SelectField({
  id,
  name,
  value = "",
  onChange,
  onValueChange,
  options = [],
  placeholder,
  searchPlaceholder,
  emptyMessage = "No options found.",
  searchable = false,
  size = "default",
  leadingIcon = false,
  fullWidth = true,
  className = "",
  wrapperClassName = "",
  ...controlProps
}) {
  const normalizedOptions = normalizeOptions(options);
  const sizeClass = {
    compact: "px-3 py-2 text-sm",
    default: "px-3 py-3 text-sm",
    large: "px-4 py-3.5 text-sm",
  }[size] || "px-3 py-3 text-sm";
  const selectClassName = [
    `ui-input ui-select ${fullWidth ? "w-full" : "w-auto"} outline-none disabled:cursor-not-allowed disabled:opacity-50`,
    sizeClass,
    leadingIcon && "pl-11",
    className,
  ].filter(Boolean).join(" ");

  if (!searchable) {
    return (
      <span className={`relative block ${wrapperClassName}`}>
        <select
          {...controlProps}
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          className={selectClassName}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {normalizedOptions.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
      </span>
    );
  }

  return (
    <SearchableSelect
      id={id}
      name={name}
      value={value}
      onValueChange={onValueChange}
      options={normalizedOptions}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      className={className}
      wrapperClassName={wrapperClassName}
      controlProps={controlProps}
    />
  );
}

function SearchableSelect({
  id,
  name,
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  className,
  wrapperClassName,
  controlProps,
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const selected = options.find((option) => option.value === String(value));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = options.filter((option) =>
    `${option.label} ${option.description}`.toLowerCase().includes(normalizedQuery),
  );
  const listId = `${id || name || "select-field"}-options`;
  const inputValue = open ? query : selected?.label || "";

  const chooseOption = (option) => {
    onValueChange?.(option.value);
    setQuery("");
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown" && filteredOptions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, filteredOptions.length - 1));
    } else if (event.key === "ArrowUp" && filteredOptions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && open && filteredOptions[activeIndex]) {
      event.preventDefault();
      chooseOption(filteredOptions[activeIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className={`relative ${wrapperClassName}`}>
      <div className="relative">
        <Search
          aria-hidden="true"
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          {...controlProps}
          id={id}
          name={name}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && filteredOptions[activeIndex]
              ? `${listId}-${activeIndex}`
              : undefined
          }
          autoComplete="off"
          value={inputValue}
          onFocus={() => {
            setQuery("");
            setActiveIndex(-1);
            setOpen(true);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
            onValueChange?.("");
          }}
          onKeyDown={handleKeyDown}
          placeholder={open ? searchPlaceholder || placeholder : placeholder}
          className={`ui-input w-full py-3 pl-10 pr-10 text-sm disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        />
        {selected && !open ? (
          <button
            type="button"
            aria-label="Clear selection"
            disabled={controlProps.disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onValueChange?.("");
              setQuery("");
              setActiveIndex(-1);
              setOpen(true);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={15} />
          </button>
        ) : (
          <ChevronDown
            aria-hidden="true"
            size={16}
            className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          />
        )}
      </div>
      {open && (
        <div
          id={listId}
          role="listbox"
          className="menu-surface absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border p-1.5 shadow-xl"
        >
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option, index) => (
              <button
                key={option.value}
                id={`${listId}-${index}`}
                type="button"
                role="option"
                aria-selected={option.value === String(value)}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => chooseOption(option)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  index === activeIndex
                    ? "bg-indigo-500/15 text-indigo-900 dark:text-white"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{option.label}</span>
                  {option.description && (
                    <span className="mt-0.5 block truncate text-xs text-slate-400">
                      {option.description}
                    </span>
                  )}
                </span>
                {option.value === String(value) && (
                  <Check size={16} className="shrink-0 text-indigo-300" />
                )}
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-center text-sm text-slate-400">{emptyMessage}</p>
          )}
        </div>
      )}
    </div>
  );
}
