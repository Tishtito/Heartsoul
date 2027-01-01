import { useState, type ReactNode } from "react";
import { Alert, Badge, Button, Card, Checkbox, Input, PageHeader, Select, errorMessage, formatDate, useApiData, useSignedIn, type NamedItem } from "@heartsoul/shared";
import { api } from "../api";
import { TermEditModal, YearEditModal } from "../components/AcademicYearModal";
import type { AcademicYear, Calendar, Lookups, School, Term } from "../types";

function Section({ title, description, children }: { title: ReactNode; description?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-fg">{title}</h2>
      {description && <p className="mb-4 mt-1 text-sm text-fg-secondary">{description}</p>}
      {children}
    </Card>
  );
}

/** Runs an API call, keeps busy/error state, and calls `after` when it succeeds. */
function useAction(after?: () => void) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      after?.();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, run };
}

function AcademicYears({ years, reload, isSuper }: { years: Calendar["academic_years"]; reload: () => void; isSuper: boolean }) {
  const [year, setYear] = useState({ name: "", start_date: "", end_date: "", is_current: true });
  const [term, setTerm] = useState({ yearId: "", name: "", start_date: "", end_date: "" });
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [editingTerm, setEditingTerm] = useState<{ term: Term; year: AcademicYear } | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);
  const action = useAction(reload);

  return (
    <Section
      title="Academic years and terms"
      description="Registers are only expected on weekdays inside a term. If no terms are set, every weekday counts as a school day."
    >
      <Alert className="mb-3">{action.error}</Alert>
      <ul className="mb-4 space-y-3">
        {years.map((y) => (
          <li key={y.id} className="rounded-lg bg-background-secondary p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {y.name} {y.is_current && <Badge tone="green">Current</Badge>}
              </p>
              <div className="flex items-center gap-3">
                <span className="text-fg-secondary">
                  {formatDate(y.start_date)} – {formatDate(y.end_date)}
                </span>
                {isSuper && (
                  <button type="button" className="text-xs text-primary hover:underline" onClick={() => setEditingYear(y)}>
                    Edit
                  </button>
                )}
              </div>
            </div>
            <ul className="mt-2 space-y-1">
              {y.terms.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 text-fg-secondary">
                  <span>
                    {t.name}: {formatDate(t.start_date)} – {formatDate(t.end_date)}
                  </span>
                  {isSuper &&
                    (confirmRemoveId === t.id ? (
                      <span className="flex items-center gap-3 text-xs">
                        <span className="text-fg">Remove {t.name}?</span>
                        <button
                          type="button"
                          className="font-medium text-danger-fg hover:underline"
                          disabled={action.busy}
                          onClick={async () => (await action.run(() => api.del(`/terms/${t.id}`))) && setConfirmRemoveId(null)}
                        >
                          Yes, remove
                        </button>
                        <button type="button" className="hover:underline" onClick={() => setConfirmRemoveId(null)}>
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <span className="flex items-center gap-3 text-xs">
                        <button type="button" className="text-primary hover:underline" onClick={() => setEditingTerm({ term: t, year: y })}>
                          Edit
                        </button>
                        <button type="button" className="text-danger-fg hover:underline" onClick={() => setConfirmRemoveId(t.id)}>
                          Remove
                        </button>
                      </span>
                    ))}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {isSuper && (
        <div className="space-y-4 border-t border-line pt-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <Input label="New year" placeholder="2027" value={year.name} onChange={(e) => setYear({ ...year, name: e.target.value })} />
            <Input label="Starts" type="date" value={year.start_date} onChange={(e) => setYear({ ...year, start_date: e.target.value })} />
            <Input label="Ends" type="date" value={year.end_date} onChange={(e) => setYear({ ...year, end_date: e.target.value })} />
            <div className="flex items-end gap-3">
              <Checkbox label="Current" checked={year.is_current} onChange={(e) => setYear({ ...year, is_current: e.target.checked })} />
              <Button
                size="sm"
                loading={action.busy}
                disabled={!year.name || !year.start_date || !year.end_date}
                onClick={async () => (await action.run(() => api.post("/academic-years", year))) && setYear({ name: "", start_date: "", end_date: "", is_current: true })}
              >
                Add year
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-5">
            <Select label="Add term to" value={term.yearId} onChange={(e) => setTerm({ ...term, yearId: e.target.value })}>
              <option value="">Year…</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </Select>
            <Input label="Term" placeholder="Term 1" value={term.name} onChange={(e) => setTerm({ ...term, name: e.target.value })} />
            <Input label="Starts" type="date" value={term.start_date} onChange={(e) => setTerm({ ...term, start_date: e.target.value })} />
            <Input label="Ends" type="date" value={term.end_date} onChange={(e) => setTerm({ ...term, end_date: e.target.value })} />
            <div className="flex items-end">
              <Button
                size="sm"
                disabled={!term.yearId || !term.name || !term.start_date || !term.end_date}
                onClick={async () =>
                  (await action.run(() => api.post(`/academic-years/${term.yearId}/terms`, term))) && setTerm({ ...term, name: "", start_date: "", end_date: "" })
                }
              >
                Add term
              </Button>
            </div>
          </div>
        </div>
      )}

      <YearEditModal year={editingYear} onClose={() => setEditingYear(null)} onSaved={reload} />
      <TermEditModal term={editingTerm?.term ?? null} year={editingTerm?.year ?? null} onClose={() => setEditingTerm(null)} onSaved={reload} />
    </Section>
  );
}

function Holidays({ holidays, schools, reload, isSuper }: { holidays: Calendar["holidays"]; schools: NamedItem[]; reload: () => void; isSuper: boolean }) {
  const [form, setForm] = useState({ date: "", name: "", school_id: isSuper ? "" : String(schools?.[0]?.id ?? "") });
  const action = useAction(reload);

  return (
    <Section title="Holidays" description="No register is expected on a holiday.">
      <Alert className="mb-3">{action.error}</Alert>
      <ul className="mb-4 divide-y divide-line text-sm">
        {holidays.length === 0 && <li className="py-2 text-fg-secondary">No holidays added.</li>}
        {holidays.map((h) => (
          <li key={h.id} className="flex items-center justify-between py-2">
            <span>
              <span className="font-medium">{formatDate(h.date)}</span> · {h.name}
              <span className="text-fg-secondary"> · {h.school?.name || "All schools"}</span>
            </span>
            {(isSuper || schools.some((s) => s.id === h.school_id)) && (
              <button type="button" className="text-xs text-danger-fg hover:underline" onClick={() => action.run(() => api.del(`/holidays/${h.id}`))}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      {(isSuper || schools.length > 0) && <div className="grid gap-3 sm:grid-cols-4">
        <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <Input label="Name" placeholder="Jamhuri Day" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Select label="Applies to" value={form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })}>
          {isSuper && <option value="">All schools</option>}
          {schools?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <div className="flex items-end">
          <Button
            size="sm"
            disabled={!form.date || !form.name}
            onClick={async () =>
              (await action.run(() => api.post("/holidays", { ...form, school_id: form.school_id ? Number(form.school_id) : null }))) && setForm({ ...form, date: "", name: "" })
            }
          >
            Add holiday
          </Button>
        </div>
      </div>}
    </Section>
  );
}

function CurriculaLevels({ lookups, reload }: { lookups: Pick<Lookups, "curricula" | "levels">; reload: () => void }) {
  const [curriculum, setCurriculum] = useState("");
  const [level, setLevel] = useState("");
  const action = useAction(reload);

  return (
    <Section title="Curricula and levels" description="The options offered on school profiles. Custom grade names are added per school when creating a class.">
      <Alert className="mb-3">{action.error}</Alert>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium">Curricula</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {lookups.curricula.map((c) => (
              <Badge key={c.id} tone="brand">
                {c.name}
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="e.g. IGCSE" value={curriculum} onChange={(e) => setCurriculum(e.target.value)} />
            <Button size="sm" variant="secondary" disabled={!curriculum.trim()} onClick={async () => (await action.run(() => api.post("/curricula", { name: curriculum }))) && setCurriculum("")}>
              Add
            </Button>
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Levels</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {lookups.levels.map((l) => (
              <Badge key={l.id} tone="blue">
                {l.name}
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="e.g. Senior School" value={level} onChange={(e) => setLevel(e.target.value)} />
            <Button size="sm" variant="secondary" disabled={!level.trim()} onClick={async () => (await action.run(() => api.post("/levels", { name: level }))) && setLevel("")}>
              Add
            </Button>
          </div>
        </div>
      </div>
    </Section>
  );
}

export default function SettingsPage() {
  const { user } = useSignedIn();
  const isSuper = user.role === "super_admin";
  const calendar = useApiData(() => api.get<Calendar>("/calendar"), []);
  const lookups = useApiData(() => api.get<Lookups>("/lookups"), []);
  const { data: schools } = useApiData(() => api.get<School[]>("/schools"), []);

  return (
    <>
      <PageHeader title="Settings" subtitle="School calendar and the options used across the system" />
      <Alert className="mb-4">{calendar.error?.message}</Alert>
      <div className="space-y-6">
        {calendar.data && <AcademicYears years={calendar.data.academic_years} reload={calendar.reload} isSuper={isSuper} />}
        {calendar.data && schools && <Holidays holidays={calendar.data.holidays} schools={schools.filter((s) => s.can_manage)} reload={calendar.reload} isSuper={isSuper} />}
        {isSuper && lookups.data && <CurriculaLevels lookups={lookups.data} reload={lookups.reload} />}
      </div>
    </>
  );
}
