import {
  useEffect,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TdHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { useTheme, type ThemePreference } from "./theme";
import type { RegisterStatus } from "./types";

export type ClassValue = string | number | bigint | boolean | null | undefined;

export function cx(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}

// Filled buttons turn muted grey when disabled, so the state reads clearly in both themes.
const mutedWhenDisabled = "disabled:bg-secondary disabled:text-fg-muted disabled:ring-0";

const buttonStyles = {
  primary: `bg-primary text-on-primary hover:bg-primary-hover shadow-sm dark:shadow-none ${mutedWhenDisabled}`,
  secondary: "bg-secondary text-fg ring-1 ring-inset ring-line hover:bg-secondary-hover disabled:text-fg-muted",
  outline: "bg-transparent text-primary-text ring-1 ring-inset ring-primary hover:bg-primary hover:text-on-primary disabled:text-fg-muted disabled:ring-line disabled:bg-transparent",
  ghost: "text-fg-secondary hover:bg-surface-hover hover:text-fg disabled:text-fg-muted disabled:bg-transparent",
  danger: `bg-danger text-white hover:bg-danger-hover shadow-sm dark:shadow-none ${mutedWhenDisabled}`,
  /** Kept for existing call sites; same as primary. */
  accent: `bg-primary text-on-primary hover:bg-primary-hover shadow-sm dark:shadow-none ${mutedWhenDisabled}`,
};

const buttonSizes = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3.5 py-2 text-sm",
  lg: "px-5 py-3 text-base",
};

export type ButtonVariant = keyof typeof buttonStyles;
export type ButtonSize = keyof typeof buttonSizes;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({ variant = "primary", size = "md", loading = false, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60",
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

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-primary">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

/** Label, hint and error shared by every form control. */
interface FieldChromeProps {
  label?: ReactNode;
  error?: ReactNode;
  hint?: ReactNode;
  className?: string;
}

export interface FieldProps extends FieldChromeProps {
  /** A node, or a function that receives the generated id to put on the control. */
  children: ReactNode | ((id: string) => ReactNode);
}

export function Field({ label, error, hint, children, className }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-fg-secondary">
          {label}
        </label>
      )}
      {typeof children === "function" ? children(id) : children}
      {hint && !error && <p className="mt-1 text-xs text-fg-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-danger-fg">{error}</p>}
    </div>
  );
}

const inputClass =
  "block w-full rounded-lg border-0 bg-input px-3 py-2 text-sm text-fg shadow-sm dark:shadow-none ring-1 ring-inset ring-input-line transition-shadow " +
  "placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-focus disabled:cursor-not-allowed disabled:bg-secondary disabled:text-fg-muted";

/** Error ring for inputs; marked important so it always wins over the default ring colour. */
const errorRing = "ring-danger-fg/70!";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className">, FieldChromeProps {}

export function Input({ label, error, hint, className, ...props }: InputProps) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => <input id={id} className={cx(inputClass, error && errorRing)} {...props} />}
    </Field>
  );
}

export type PasswordInputProps = Omit<InputProps, "type">;

const eyePath = "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z";
const eyeOffPath =
  "M10.6 5.1A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9M6.6 6.6C3.6 8.5 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18";

/** Password field with a button that shows or hides what has been typed. */
export function PasswordInput({ label, error, hint, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => (
        <div className="relative">
          <input id={id} type={visible ? "text" : "password"} className={cx(inputClass, "pr-10", error && errorRing)} {...props} />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            disabled={props.disabled}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            title={visible ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-fg-muted transition-colors hover:text-primary-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <path d={visible ? eyeOffPath : eyePath} />
            </svg>
          </button>
        </div>
      )}
    </Field>
  );
}

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">, FieldChromeProps {}

export function Textarea({ label, error, hint, className, rows = 4, ...props }: TextareaProps) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => <textarea id={id} rows={rows} className={cx(inputClass, error && errorRing)} {...props} />}
    </Field>
  );
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">, FieldChromeProps {}

export function Select({ label, error, hint, className, children, ...props }: SelectProps) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => (
        <select id={id} className={cx(inputClass, "pr-8", error && errorRing)} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: ReactNode;
}

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={cx("inline-flex cursor-pointer items-center gap-2 text-sm text-fg-secondary", className)}>
      <input type="checkbox" className="h-4 w-4 rounded border-input-line accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" {...props} />
      {label}
    </label>
  );
}

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("rounded-xl bg-surface shadow-sm ring-1 ring-line dark:shadow-none", className)} {...props}>
      {children}
    </div>
  );
}

const badgeTones = {
  gray: "bg-secondary text-fg-secondary ring-line",
  green: "bg-success-bg text-success-fg ring-success-ring",
  red: "bg-danger-bg text-danger-fg ring-danger-ring",
  amber: "bg-warning-bg text-warning-fg ring-warning-ring",
  /** Gold highlight, for things like "Super Admin" or "Primary". */
  brand: "bg-primary-soft text-primary-text ring-primary/30",
  blue: "bg-info-bg text-info-fg ring-info-ring",
};

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = "gray", className, children }: { tone?: BadgeTone; className?: string; children?: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-transparent", badgeTones[tone], className)}>
      {children}
    </span>
  );
}

export function RegisterStatusBadge({ status }: { status: RegisterStatus }) {
  if (status === "signed") return <Badge tone="green">Signed</Badge>;
  if (status === "draft") return <Badge tone="amber">Draft</Badge>;
  return <Badge tone="red">Not started</Badge>;
}

const alertTones = {
  red: "bg-danger-bg text-danger-fg ring-danger-ring",
  green: "bg-success-bg text-success-fg ring-success-ring",
  amber: "bg-warning-bg text-warning-fg ring-warning-ring",
  blue: "bg-info-bg text-info-fg ring-info-ring",
};

export type AlertTone = keyof typeof alertTones;

export function Alert({ tone = "red", children, className }: { tone?: AlertTone; children?: ReactNode; className?: string }) {
  if (!children) return null;
  return <div className={cx("rounded-lg px-4 py-3 text-sm ring-1", alertTones[tone], className)}>{children}</div>;
}

const modalWidths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

export interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof modalWidths;
}

export function Modal({ open, onClose, title, children, footer, size = "md" }: ModalProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-overlay" onClick={onClose} />
      <div className={cx("relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-surface-elevated text-fg shadow-xl ring-1 ring-line sm:rounded-2xl", modalWidths[size])}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-focus" aria-label="Close">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-fg sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-fg-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-line px-6 py-12 text-center">
      <p className="font-medium text-fg">{title}</p>
      {children && <p className="mt-1 text-sm text-fg-secondary">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export interface TabItem<V extends string = string> {
  value: V;
  label: ReactNode;
}

export function Tabs<V extends string = string>({ tabs, value, onChange }: { tabs: readonly TabItem<V>[]; value: V; onChange: (value: V) => void }) {
  return (
    <div className="mb-6 overflow-x-auto overflow-y-hidden border-b border-line">
      <nav className="-mb-px flex gap-6">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={cx(
              "whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus",
              value === t.value ? "border-primary text-primary-text" : "border-transparent text-fg-secondary hover:border-line hover:text-fg",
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
export function RateText({ rate }: { rate: number | string | null | undefined }) {
  if (rate === null || rate === undefined) return <span className="text-fg-muted">–</span>;
  const n = Number(rate);
  const tone = n >= 90 ? "text-success-fg" : n >= 80 ? "text-warning-fg" : "text-danger-fg";
  return <span className={cx("font-semibold tabular-nums", tone)}>{n.toFixed(1)}%</span>;
}

export function Table({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cx("overflow-x-auto rounded-xl bg-surface shadow-sm ring-1 ring-line dark:shadow-none", className)}>
      <table className="min-w-full divide-y divide-line text-sm text-fg [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-surface-hover">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cx("whitespace-nowrap bg-background-secondary px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-fg-secondary", className)}>{children}</th>;
}

export function Td({ children, className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cx("whitespace-nowrap px-4 py-3 text-fg", className)} {...props}>
      {children}
    </td>
  );
}

const themeOptions: { value: ThemePreference; label: string; icon: string }[] = [
  { value: "light", label: "Light theme", icon: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" },
  { value: "dark", label: "Dark theme", icon: "M20.4 14.5A8.5 8.5 0 0 1 9.5 3.6a8.5 8.5 0 1 0 10.9 10.9Z" },
  { value: "system", label: "Match device theme", icon: "M4 5h16v11H4zM9 20h6m-3-4v4" },
];

/** Three-way Light / Dark / System switch. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  return (
    <div role="radiogroup" aria-label="Colour theme" className={cx("inline-flex rounded-lg bg-secondary p-0.5 ring-1 ring-inset ring-line", className)}>
      {themeOptions.map((o) => {
        const on = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            title={o.label}
            onClick={() => setTheme(o.value)}
            className={cx(
              "rounded-md p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
              on ? "bg-surface text-primary-text shadow-sm dark:bg-surface-elevated dark:shadow-none" : "text-fg-muted hover:text-fg",
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d={o.icon} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
