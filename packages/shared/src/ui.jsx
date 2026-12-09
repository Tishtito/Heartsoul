import { useEffect, useId } from "react";

export function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

const buttonStyles = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600 shadow-sm",
  secondary: "bg-white text-stone-800 ring-1 ring-inset ring-stone-300 hover:bg-stone-50 shadow-sm",
  ghost: "text-stone-700 hover:bg-stone-100",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  accent: "bg-accent-600 text-white hover:bg-accent-700 shadow-sm",
};

const buttonSizes = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3.5 py-2 text-sm",
  lg: "px-5 py-3 text-base",
};

export function Button({ variant = "primary", size = "md", loading = false, className, children, disabled, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        buttonStyles[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className = "h-5 w-5" }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center text-brand-600">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function Field({ label, error, hint, children, className }) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-700">
          {label}
        </label>
      )}
      {typeof children === "function" ? children(id) : children}
      {hint && !error && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

const inputClass =
  "block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm ring-1 ring-inset ring-stone-300 " +
  "placeholder:text-stone-400 focus:ring-2 focus:ring-inset focus:ring-brand-500 disabled:bg-stone-100";

export function Input({ label, error, hint, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => <input id={id} className={cx(inputClass, error && "ring-red-400")} {...props} />}
    </Field>
  );
}

export function Textarea({ label, error, hint, className, rows = 4, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => <textarea id={id} rows={rows} className={cx(inputClass, error && "ring-red-400")} {...props} />}
    </Field>
  );
}

export function Select({ label, error, hint, className, children, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => (
        <select id={id} className={cx(inputClass, "pr-8", error && "ring-red-400")} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}

export function Checkbox({ label, className, ...props }) {
  return (
    <label className={cx("inline-flex cursor-pointer items-center gap-2 text-sm text-stone-700", className)}>
      <input type="checkbox" className="h-4 w-4 rounded border-stone-300 accent-brand-600" {...props} />
      {label}
    </label>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cx("rounded-xl bg-white shadow-sm ring-1 ring-stone-200", className)} {...props}>
      {children}
    </div>
  );
}

const badgeTones = {
  gray: "bg-stone-100 text-stone-700",
  green: "bg-accent-50 text-accent-700 ring-accent-500/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  brand: "bg-brand-50 text-brand-700 ring-brand-600/20",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
};

export function Badge({ tone = "gray", className, children }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-transparent", badgeTones[tone], className)}>
      {children}
    </span>
  );
}

export function RegisterStatusBadge({ status }) {
  if (status === "signed") return <Badge tone="green">Signed</Badge>;
  if (status === "draft") return <Badge tone="amber">Draft</Badge>;
  return <Badge tone="red">Not started</Badge>;
}

export function Alert({ tone = "red", children, className }) {
  const tones = {
    red: "bg-red-50 text-red-800 ring-red-200",
    green: "bg-accent-50 text-accent-700 ring-accent-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    blue: "bg-sky-50 text-sky-800 ring-sky-200",
  };
  if (!children) return null;
  return <div className={cx("rounded-lg px-4 py-3 text-sm ring-1", tones[tone], className)}>{children}</div>;
}

export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-stone-900/40" onClick={onClose} />
      <div className={cx("relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl", widths[size])}>
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-base font-semibold text-stone-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-stone-500 hover:bg-stone-100" aria-label="Close">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-stone-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-stone-200 px-6 py-12 text-center">
      <p className="font-medium text-stone-800">{title}</p>
      {children && <p className="mt-1 text-sm text-stone-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-6 overflow-x-auto border-b border-stone-200">
      <nav className="-mb-px flex gap-6">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={cx(
              "whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium",
              value === t.value ? "border-brand-600 text-brand-700" : "border-transparent text-stone-500 hover:text-stone-700",
            )}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Rounded rate with a colour that reads at a glance. */
export function RateText({ rate }) {
  if (rate === null || rate === undefined) return <span className="text-stone-400">–</span>;
  const tone = rate >= 90 ? "text-accent-700" : rate >= 80 ? "text-amber-700" : "text-red-700";
  return <span className={cx("font-semibold tabular-nums", tone)}>{Number(rate).toFixed(1)}%</span>;
}

export function Table({ children, className }) {
  return (
    <div className={cx("overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-stone-200", className)}>
      <table className="min-w-full divide-y divide-stone-200 text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className }) {
  return <th className={cx("whitespace-nowrap bg-stone-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500", className)}>{children}</th>;
}

export function Td({ children, className, ...props }) {
  return (
    <td className={cx("whitespace-nowrap px-4 py-3 text-stone-700", className)} {...props}>
      {children}
    </td>
  );
}
