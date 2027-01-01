/**
 * Building blocks for the Website editor: limits from docs/website-api.md, a hook that runs one
 * section's form (dirty check, save, 422 errors by dot path), and the list editors.
 */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, Card, Input, Textarea, cx, toApiError, type ApiError } from "@heartsoul/shared";
import { api } from "../../api";
import type { Item, SectionKey, Testimonial, WebsiteSections } from "../../types";

/** Character and count limits, mirrored from the backend validation. */
export const LIMITS = {
  short: 150,
  footer: 300,
  long: 5000,
  highlights: 12,
  services: 24,
  values: 12,
  partners: 40,
  competitions: 20,
  testimonials: 24,
  excerpt: 300,
  subjectsMin: 1,
  subjectsMax: 10,
  slideSecondsMin: 3,
  slideSecondsMax: 30,
} as const;

export const PARAGRAPH_HINT = "Plain text. Leave a blank line between paragraphs.";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export interface SectionFormProps<K extends SectionKey> {
  initial: WebsiteSections[K];
  onSaved: (saved: WebsiteSections[K]) => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** State and save logic for one section; `PUT /website/{key}` sends the whole object. */
export function useSectionForm<K extends SectionKey>(key: K, { initial, onSaved, onDirtyChange }: SectionFormProps<K>) {
  const [saved, setSaved] = useState(initial);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const dirty = !same(form, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const update = (next: WebsiteSections[K]) => {
    setForm(next);
    setJustSaved(false);
  };

  const set = <F extends keyof WebsiteSections[K]>(field: F, value: WebsiteSections[K][F]) => update({ ...form, [field]: value });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!dirty) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.put<WebsiteSections[K]>(`/website/${key}`, form);
      setSaved(result);
      setForm(result);
      setJustSaved(true);
      onSaved(result);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setBusy(false);
    }
  };

  /** First error message for a field path such as `title` or `items.2.title`. */
  const fe = (path: string) => error?.field(path);

  /** List rows moved or removed: index-based errors no longer line up, so drop them. */
  const clearErrors = () => setError(null);

  return { form, set, update, submit, dirty, busy, error, fe, clearErrors, justSaved };
}

/** Card + form + save bar shared by every text tab. */
export function SectionForm({
  id,
  title,
  description,
  dirty,
  busy,
  error,
  justSaved,
  onSubmit,
  children,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  dirty: boolean;
  busy: boolean;
  error: ApiError | null;
  justSaved: boolean;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  const hasFieldErrors = Boolean(error && Object.keys(error.errors || {}).length);
  return (
    <form id={id} onSubmit={onSubmit} className="space-y-4">
      <Card className="p-5">
        <h2 className="font-semibold text-fg">{title}</h2>
        {description && <p className="mt-1 text-sm text-fg-secondary">{description}</p>}
        <div className="mt-5 space-y-5">{children}</div>
      </Card>

      {/* Sticky so the button is reachable on long forms; sits above the phone bottom bar. */}
      <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom)+0.75rem)] z-20 md:bottom-4">
        <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 text-sm" aria-live="polite">
            {error ? (
              <span className="text-danger-fg">{hasFieldErrors ? "Some fields need attention — see the messages above." : error.message}</span>
            ) : justSaved ? (
              <span className="text-success-fg">Saved — the website shows it on next load.</span>
            ) : dirty ? (
              <span className="text-warning-fg">You have unsaved changes.</span>
            ) : (
              <span className="text-fg-muted">No changes.</span>
            )}
          </div>
          <Button type="submit" loading={busy} disabled={!dirty}>
            Save changes
          </Button>
        </Card>
      </div>
    </form>
  );
}

/** Counter shown once a field gets close to its limit. */
function withCount(hint: ReactNode, length: number, max: number): ReactNode {
  if (length < max * 0.8) return hint;
  return (
    <>
      {hint && <>{hint} · </>}
      {length}/{max} characters
    </>
  );
}

interface TextFieldProps {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  max: number;
  hint?: ReactNode;
  error?: string;
  /** Rows for a textarea; omit for a single-line input. */
  rows?: number;
  type?: string;
  placeholder?: string;
  className?: string;
  required?: boolean;
}

/** Text input or textarea with a character limit; required unless told otherwise. */
export function TextField({ label, value, onChange, max, hint, error, rows, type, placeholder, className, required = true }: TextFieldProps) {
  const shared = {
    label,
    value,
    required,
    maxLength: max,
    placeholder,
    className,
    error,
    hint: withCount(hint, value.length, max),
  };
  return rows ? (
    <Textarea {...shared} rows={rows} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <Input {...shared} type={type} onChange={(e) => onChange(e.target.value)} />
  );
}

const arrowUp = "M12 19V5m-6 6 6-6 6 6";
const arrowDown = "M12 5v14m6-6-6 6-6-6";
const trash = "M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3";

export function IconButton({ label, path, onClick, disabled, tone = "default" }: { label: string; path: string; onClick: () => void; disabled?: boolean; tone?: "default" | "danger" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cx(
        "rounded-md p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-30",
        tone === "danger" ? "text-danger-fg hover:bg-danger-bg" : "text-fg-secondary hover:bg-surface-hover hover:text-fg",
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  );
}

export const ICONS = { arrowUp, arrowDown, trash };

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [row] = next.splice(from, 1);
  next.splice(to, 0, row);
  return next;
}

function RowControls({ index, count, noun, onMove, onRemove, canRemove = true }: { index: number; count: number; noun: string; onMove: (to: number) => void; onRemove: () => void; canRemove?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <IconButton label={`Move ${noun} ${index + 1} up`} path={arrowUp} onClick={() => onMove(index - 1)} disabled={index === 0} />
      <IconButton label={`Move ${noun} ${index + 1} down`} path={arrowDown} onClick={() => onMove(index + 1)} disabled={index === count - 1} />
      <IconButton label={`Remove ${noun} ${index + 1}`} path={trash} tone="danger" onClick={onRemove} disabled={!canRemove} />
    </div>
  );
}

function ListHeader({ label, description, count, max }: { label: ReactNode; description?: ReactNode; count: number; max: number }) {
  return (
    <div className="mb-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-fg">{label}</h3>
        <span className="text-xs text-fg-muted">
          {count} of {max}
        </span>
      </div>
      {description && <p className="mt-0.5 text-xs text-fg-secondary">{description}</p>}
    </div>
  );
}

interface ItemListEditorProps {
  label: ReactNode;
  description?: ReactNode;
  /** Singular name for one row, e.g. "service". */
  noun: string;
  /** Field labels, when "Title" and "Text" are too vague. */
  titleLabel?: string;
  bodyLabel?: string;
  items: Item[];
  onChange: (items: Item[]) => void;
  max: number;
  /** Field path of the list in the section, e.g. "items", for error lookups. */
  path: string;
  fe: (path: string) => string | undefined;
  /** Called when rows are moved or removed (index-based errors go stale). */
  onReorder?: () => void;
}

/** Edit a list of title + body rows: add, remove, move up and down. */
export function ItemListEditor({ label, description, noun, titleLabel = "Title", bodyLabel = "Text", items, onChange, max, path, fe, onReorder }: ItemListEditorProps) {
  const setRow = (i: number, patch: Partial<Item>) => onChange(items.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const restructure = (next: Item[]) => {
    onReorder?.();
    onChange(next);
  };
  const full = items.length >= max;

  return (
    <div>
      <ListHeader label={label} description={description} count={items.length} max={max} />
      <Alert className="mb-3">{fe(path)}</Alert>
      {items.length === 0 && <p className="mb-3 rounded-lg bg-background-secondary px-3 py-4 text-center text-sm text-fg-secondary">No {noun}s yet. This part of the page is hidden until you add one.</p>}
      <ol className="space-y-3">
        {items.map((row, i) => (
          <li key={i} className="rounded-lg bg-background-secondary p-3 ring-1 ring-line sm:p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                {noun} {i + 1}
              </span>
              <RowControls index={i} count={items.length} noun={noun} onMove={(to) => restructure(move(items, i, to))} onRemove={() => restructure(items.filter((_, j) => j !== i))} />
            </div>
            <div className="space-y-3">
              <TextField label={titleLabel} value={row.title} onChange={(title) => setRow(i, { title })} max={LIMITS.short} error={fe(`${path}.${i}.title`)} />
              <TextField label={bodyLabel} value={row.body} onChange={(body) => setRow(i, { body })} max={LIMITS.long} rows={3} hint={PARAGRAPH_HINT} error={fe(`${path}.${i}.body`)} />
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" disabled={full} onClick={() => onChange([...items, { title: "", body: "" }])}>
          + Add {noun}
        </Button>
        {full && <span className="text-xs text-fg-muted">The most you can have is {max}.</span>}
      </div>
    </div>
  );
}

interface TestimonialListEditorProps {
  items: Testimonial[];
  onChange: (items: Testimonial[]) => void;
  fe: (path: string) => string | undefined;
  onReorder?: () => void;
}

/** Edit the testimonials: who said it, the full text and a short version. */
export function TestimonialListEditor({ items, onChange, fe, onReorder }: TestimonialListEditorProps) {
  const max = LIMITS.testimonials;
  const setRow = (i: number, patch: Partial<Testimonial>) => onChange(items.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const restructure = (next: Testimonial[]) => {
    onReorder?.();
    onChange(next);
  };
  const full = items.length >= max;

  return (
    <div>
      <ListHeader label="Testimonials" description="Shown in this order. The first one also appears on the home page." count={items.length} max={max} />
      <Alert className="mb-3">{fe("items")}</Alert>
      {items.length === 0 && <p className="mb-3 rounded-lg bg-background-secondary px-3 py-4 text-center text-sm text-fg-secondary">No testimonials yet.</p>}
      <ol className="space-y-3">
        {items.map((row, i) => (
          <li key={i} className="rounded-lg bg-background-secondary p-3 ring-1 ring-line sm:p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">testimonial {i + 1}</span>
              <RowControls index={i} count={items.length} noun="testimonial" onMove={(to) => restructure(move(items, i, to))} onRemove={() => restructure(items.filter((_, j) => j !== i))} />
            </div>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <TextField label="Name" value={row.name} onChange={(name) => setRow(i, { name })} max={LIMITS.short} error={fe(`items.${i}.name`)} />
                <TextField label="Role" value={row.role} onChange={(role) => setRow(i, { role })} max={LIMITS.short} error={fe(`items.${i}.role`)} />
                <TextField label="School or organisation" value={row.organisation} onChange={(organisation) => setRow(i, { organisation })} max={LIMITS.short} error={fe(`items.${i}.organisation`)} />
              </div>
              <TextField label="Full testimonial" value={row.quote} onChange={(quote) => setRow(i, { quote })} max={LIMITS.long} rows={8} hint={PARAGRAPH_HINT} error={fe(`items.${i}.quote`)} />
              <TextField label="Short version" value={row.excerpt} onChange={(excerpt) => setRow(i, { excerpt })} max={LIMITS.excerpt} rows={2} hint="One sentence from the testimonial, for the home page." error={fe(`items.${i}.excerpt`)} />
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" disabled={full} onClick={() => onChange([...items, { excerpt: "", quote: "", name: "", role: "", organisation: "" }])}>
          + Add testimonial
        </Button>
        {full && <span className="text-xs text-fg-muted">The most you can have is {max}.</span>}
      </div>
    </div>
  );
}

interface StringListEditorProps {
  label: ReactNode;
  description?: ReactNode;
  noun: string;
  values: string[];
  onChange: (values: string[]) => void;
  min: number;
  max: number;
  maxLength: number;
  path: string;
  fe: (path: string) => string | undefined;
  onReorder?: () => void;
}

/** Edit a short list of one-line strings. */
export function StringListEditor({ label, description, noun, values, onChange, min, max, maxLength, path, fe, onReorder }: StringListEditorProps) {
  const restructure = (next: string[]) => {
    onReorder?.();
    onChange(next);
  };
  const full = values.length >= max;

  return (
    <div>
      <ListHeader label={label} description={description} count={values.length} max={max} />
      <Alert className="mb-3">{fe(path)}</Alert>
      <ol className="space-y-2">
        {values.map((value, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-2 w-5 shrink-0 text-right text-xs font-semibold text-fg-muted">{i + 1}.</span>
            <Input
              className="min-w-0 flex-1"
              aria-label={`${noun} ${i + 1}`}
              value={value}
              required
              maxLength={maxLength}
              onChange={(e) => onChange(values.map((v, j) => (j === i ? e.target.value : v)))}
              error={fe(`${path}.${i}`)}
            />
            <div className="mt-0.5">
              <RowControls
                index={i}
                count={values.length}
                noun={noun}
                canRemove={values.length > min}
                onMove={(to) => restructure(move(values, i, to))}
                onRemove={() => restructure(values.filter((_, j) => j !== i))}
              />
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" disabled={full} onClick={() => onChange([...values, ""])}>
          + Add {noun}
        </Button>
        {full && <span className="text-xs text-fg-muted">The most you can have is {max}.</span>}
      </div>
    </div>
  );
}
