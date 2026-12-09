import { useState } from "react";
import { Alert, Badge, Button, Card, Checkbox, Input, PageHeader, Select, formatDate, useApiData, useAuth } from "@heartsoul/shared";
import { api } from "../api.js";

function Section({ title, description, children }) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-stone-900">{title}</h2>
      {description && <p className="mb-4 mt-1 text-sm text-stone-500">{description}</p>}
      {children}
    </Card>
  );
}

function useAction(after) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      after?.();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, run };
}

function AcademicYears({ years, reload, isSuper }) {
  const [year, setYear] = useState({ name: "", start_date: "", end_date: "", is_current: true });
  const [term, setTerm] = useState({ yearId: "", name: "", start_date: "", end_date: "" });
  const action = useAction(reload);

  return (
    <Section
      title="Academic years and terms"
      description="Registers are only expected on weekdays inside a term. If no terms are set, every weekday counts as a school day."
    >
      <Alert className="mb-3">{action.error}</Alert>
      <ul className="mb-4 space-y-3">
        {years.map((y) => (
          <li key={y.id} className="rounded-lg bg-stone-50 p-3 text-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium">
                {y.name} {y.is_current && <Badge tone="green">Current</Badge>}
              </p>
              <span className="text-stone-500">
                {formatDate(y.start_date)} – {formatDate(y.end_date)}
              </span>
            </div>
            <ul className="mt-2 space-y-1">
              {y.terms.map((t) => (
                <li key={t.id} className="flex justify-between text-stone-600">
                  <span>
                    {t.name}: {formatDate(t.start_date)} – {formatDate(t.end_date)}
                  </span>
                  {isSuper && (
                    <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => action.run(() => api.del(`/terms/${t.id}`))}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {isSuper && (
        <div className="space-y-4 border-t border-stone-100 pt-4">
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
    </Section>
  );
}

function Holidays({ holidays, schools, reload, isSuper }) {
  const [form, setForm] = useState({ date: "", name: "", school_id: isSuper ? "" : String(schools?.[0]?.id ?? "") });
  const action = useAction(reload);

  return (
    <Section title="Holidays" description="No register is expected on a holiday.">
      <Alert className="mb-3">{action.error}</Alert>
      <ul className="mb-4 divide-y divide-stone-100 text-sm">
        {holidays.length === 0 && <li className="py-2 text-stone-500">No holidays added.</li>}
        {holidays.map((h) => (
          <li key={h.id} className="flex items-center justify-between py-2">
            <span>
              <span className="font-medium">{formatDate(h.date)}</span> · {h.name}
              <span className="text-stone-500"> · {h.school?.name || "All schools"}</span>
            </span>
            {(isSuper || h.school_id) && (
              <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => action.run(() => api.del(`/holidays/${h.id}`))}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="grid gap-3 sm:grid-cols-4">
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
      </div>
    </Section>
  );
}

function CurriculaLevels({ lookups, reload }) {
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
  const { user } = useAuth();
  const isSuper = user.role === "super_admin";
  const calendar = useApiData(() => api.get("/calendar"), []);
  const lookups = useApiData(() => api.get("/lookups"), []);
  const { data: schools } = useApiData(() => api.get("/schools"), []);

  return (
    <>
      <PageHeader title="Settings" subtitle="School calendar and the options used across the system" />
      <Alert className="mb-4">{calendar.error?.message}</Alert>
      <div className="space-y-6">
        {calendar.data && <AcademicYears years={calendar.data.academic_years} reload={calendar.reload} isSuper={isSuper} />}
        {calendar.data && schools && <Holidays holidays={calendar.data.holidays} schools={schools} reload={calendar.reload} isSuper={isSuper} />}
        {isSuper && lookups.data && <CurriculaLevels lookups={lookups.data} reload={lookups.reload} />}
      </div>
    </>
  );
}
