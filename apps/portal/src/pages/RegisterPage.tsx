import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import {
  Alert,
  Button,
  Checkbox,
  Modal,
  RegisterStatusBadge,
  Spinner,
  addDays,
  cx,
  formatDateTime,
  formatLongDate,
  parseISODate,
  today,
} from "@heartsoul/shared";
import type { AttendanceStatus, Guardian, RegisterStatus } from "@heartsoul/shared";
import { errorMessage } from "@heartsoul/shared";
import { api } from "../api";

interface RegisterLearner {
  id: number;
  name: string;
  admission_no: string;
  status: AttendanceStatus | null;
  reason: string | null;
  guardian: Guardian | null;
}

interface RegisterResponse {
  date: string;
  can_edit: boolean;
  date_error?: string | null;
  class: { id: number; name: string; school: string; campus: string | null };
  register: {
    status: RegisterStatus;
    signed_by?: string | null;
    signed_at?: string | null;
    unlock_reason?: string | null;
  } | null;
  learners: RegisterLearner[];
}

interface Mark {
  status: AttendanceStatus;
  reason: string;
}

type Marks = Record<number, Mark>;

const STATUSES: { value: AttendanceStatus; label: string; short: string; on: string }[] = [
  { value: "present", label: "Present", short: "P", on: "bg-present text-white ring-present" },
  { value: "absent", label: "Absent", short: "A", on: "bg-absent text-white ring-absent" },
  { value: "excused", label: "Excused", short: "E", on: "bg-excused text-white ring-excused" },
];

/** Step to the previous / next weekday. Holidays are checked by the server. */
function stepWeekday(iso: string, dir: number): string {
  let d = addDays(iso, dir);
  while ([0, 6].includes(parseISODate(d).getDay())) d = addDays(d, dir);
  return d;
}

const draftKey = (classId: string | undefined, date: string) => `heartsoul.register.${classId}.${date}`;

export default function RegisterPage() {
  const { classId } = useParams();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") || today();

  const [data, setData] = useState<RegisterResponse | null>(null);
  const [marks, setMarks] = useState<Marks>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  const applyData = (res: RegisterResponse) => {
    setData(res);
    // Start from saved entries; unmarked learners default to Present to speed up marking.
    const initial: Marks = Object.fromEntries(res.learners.map((l) => [l.id, { status: l.status || "present", reason: l.reason || "" }]));
    if (res.can_edit) {
      try {
        const local = JSON.parse(localStorage.getItem(draftKey(classId, res.date)) || "null") as Marks | null;
        if (local) Object.entries(local).forEach(([id, m]) => initial[Number(id)] && (initial[Number(id)] = m));
      } catch {
        /* ignore a broken local draft */
      }
    }
    setMarks(initial);
  };

  useEffect(() => {
    setLoading(true);
    setError(null);
    setNotice(null);
    api
      .get<RegisterResponse>(`/classes/${classId}/register`, { date })
      .then(applyData)
      .catch((err: unknown) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, date]);

  // Keep unsaved marks on the phone, so a dropped connection or closed tab loses nothing.
  useEffect(() => {
    if (!data?.can_edit) return;
    try {
      localStorage.setItem(draftKey(classId, date), JSON.stringify(marks));
    } catch {
      /* storage full or blocked */
    }
  }, [marks, data, classId, date]);

  const counts = useMemo(() => {
    const c: Record<AttendanceStatus, number> = { present: 0, absent: 0, excused: 0 };
    Object.values(marks).forEach((m) => c[m.status]++);
    return c;
  }, [marks]);

  const entries = () => Object.entries(marks).map(([learner_id, m]) => ({ learner_id: Number(learner_id), status: m.status, reason: m.status === "present" ? null : m.reason || null }));

  const clearLocal = () => {
    try {
      localStorage.removeItem(draftKey(classId, date));
    } catch {
      /* ignore */
    }
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      applyData(await api.put<RegisterResponse>(`/classes/${classId}/register`, { date, entries: entries() }));
      clearLocal();
      setNotice("Draft saved. Sign the register when it is complete.");
    } catch (err) {
      setError(errorMessage(err, "entries", "date"));
    } finally {
      setSaving(false);
    }
  };

  const sign = async () => {
    setSaving(true);
    setError(null);
    try {
      applyData(await api.post<RegisterResponse>(`/classes/${classId}/register/sign`, { date, entries: entries(), confirm: confirmed }));
      clearLocal();
      setSigning(false);
      setConfirmed(false);
      setNotice("Register signed. Thank you!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(errorMessage(err, "entries", "confirm", "date"));
      setSigning(false);
    } finally {
      setSaving(false);
    }
  };

  const setMark = (id: number, patch: Partial<Mark>) => setMarks((m) => ({ ...m, [id]: { ...m[id], ...patch } }));
  const markAll = (status: AttendanceStatus) => setMarks((m) => Object.fromEntries(Object.entries(m).map(([id, v]) => [id, { ...v, status }])));
  const goTo = (d: string) => setParams({ date: d });

  const editable = data?.can_edit;
  const signed = data?.register?.status === "signed";

  return (
    <>
      <Link to="/" className="text-sm text-fg-secondary hover:text-fg">
        ← My classes
      </Link>

      <div className="mt-2 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-fg">{data?.class.name || "Register"}</h1>
          <p className="text-sm text-fg-secondary">{[data?.class.school, data?.class.campus].filter(Boolean).join(", ")}</p>
        </div>
        {data && <RegisterStatusBadge status={data.register?.status} />}
      </div>

      {/* Date picker */}
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-surface p-2 shadow-sm ring-1 ring-line dark:shadow-none">
        <button type="button" onClick={() => goTo(stepWeekday(date, -1))} className="rounded-lg px-3 py-2 text-fg-secondary hover:bg-surface-hover" aria-label="Previous day">
          ‹
        </button>
        <label className="relative flex-1 cursor-pointer text-center">
          <span className="text-sm font-semibold text-fg">{date === today() ? `Today · ${formatLongDate(date)}` : formatLongDate(date)}</span>
          <input type="date" max={today()} value={date} onChange={(e) => e.target.value && goTo(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <button
          type="button"
          onClick={() => goTo(stepWeekday(date, 1))}
          disabled={date >= today()}
          className="rounded-lg px-3 py-2 text-fg-secondary hover:bg-surface-hover disabled:opacity-30"
          aria-label="Next day"
        >
          ›
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <Alert>{error}</Alert>
        <Alert tone="green">{notice}</Alert>
        {data?.date_error && <Alert tone="blue">{data.date_error}</Alert>}
        {signed && (
          <Alert tone="green">
            Signed by {data.register?.signed_by} on {formatDateTime(data.register?.signed_at)}. The register is locked; ask your administrator if something needs correcting.
          </Alert>
        )}
        {data?.register?.unlock_reason && !signed && (
          <Alert tone="amber">Unlocked by the administrator for correction: “{data.register.unlock_reason}”. Make the change and sign again.</Alert>
        )}
      </div>

      {loading && (
        <div className="flex justify-center py-16 text-primary">
          <Spinner className="h-7 w-7" />
        </div>
      )}

      {!loading && data && data.learners.length > 0 && (editable || data.register) && (
        <>
          {editable && (
            <div className="mt-5 flex items-center justify-between text-sm">
              <span className="text-fg-secondary">{data.learners.length} learners</span>
              <button type="button" className="font-medium text-primary-text" onClick={() => markAll("present")}>
                Mark all present
              </button>
            </div>
          )}

          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-surface shadow-sm ring-1 ring-line dark:shadow-none">
            {data.learners.map((l, i) => {
              const m: Partial<Mark> = marks[l.id] || { status: l.status ?? undefined };
              return (
                <li key={l.id} className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-right text-xs tabular-nums text-fg-muted">{i + 1}</span>
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setExpanded(expanded === l.id ? null : l.id)}>
                      <p className="truncate font-medium text-fg">{l.name}</p>
                      <p className="text-xs text-fg-secondary">{l.admission_no}</p>
                    </button>
                    <div className="flex gap-1.5" role="radiogroup" aria-label={`Attendance for ${l.name}`}>
                      {STATUSES.map((s) => {
                        const on = m.status === s.value;
                        return (
                          <button
                            key={s.value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-label={s.label}
                            disabled={!editable}
                            onClick={() => setMark(l.id, { status: s.value })}
                            className={cx(
                              "h-10 w-10 rounded-lg text-sm font-bold ring-1 transition",
                              on ? s.on : "bg-surface text-fg-muted ring-line",
                              editable ? "active:scale-95" : "cursor-default",
                              !editable && !on && "opacity-40",
                            )}
                          >
                            {s.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {m.status && m.status !== "present" && (
                    <input
                      className="mt-2 ml-9 block w-[calc(100%-2.25rem)] rounded-lg border-0 bg-background-secondary px-3 py-2 text-sm ring-1 ring-line placeholder:text-fg-muted focus:ring-2 focus:ring-focus disabled:text-fg-secondary"
                      placeholder={m.status === "absent" ? "Reason (optional)" : "Reason for excuse (optional)"}
                      value={m.reason || ""}
                      disabled={!editable}
                      onChange={(e) => setMark(l.id, { reason: e.target.value })}
                    />
                  )}

                  {expanded === l.id && l.guardian && (
                    <div className="ml-9 mt-2 flex items-center justify-between rounded-lg bg-primary-soft px-3 py-2 text-sm">
                      <span>
                        {l.guardian.name}
                        {l.guardian.relationship && <span className="text-fg-secondary"> · {l.guardian.relationship}</span>}
                      </span>
                      <a href={`tel:+${l.guardian.phone}`} className="font-semibold text-primary-text">
                        Call
                      </a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {!loading && data && data.learners.length === 0 && (
        <Alert tone="amber" className="mt-4">
          There are no learners in this class yet. Ask your administrator to add them.
        </Alert>
      )}

      {/* Sticky action bar */}
      {data && data.learners.length > 0 && (editable || data.register) && (
        // Phones: sits on top of the tab bar, with a 32px strip at the bottom for the tab bar's raised circle.
        <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface/95 pb-8 backdrop-blur md:bottom-0 md:pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
            <div className="flex flex-1 gap-3 text-sm">
              <span className="font-semibold text-success-fg">{counts.present} P</span>
              <span className="font-semibold text-danger-fg">{counts.absent} A</span>
              <span className="font-semibold text-warning-fg">{counts.excused} E</span>
            </div>
            {editable ? (
              <>
                <Button variant="secondary" onClick={save} loading={saving && !signing}>
                  Save draft
                </Button>
                <Button onClick={() => setSigning(true)}>Sign register</Button>
              </>
            ) : (
              signed && <span className="text-sm font-medium text-success-fg">Signed and locked</span>
            )}
          </div>
        </div>
      )}

      <Modal
        open={signing}
        onClose={() => setSigning(false)}
        title="Sign the register"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSigning(false)}>
              Back
            </Button>
            <Button onClick={sign} loading={saving} disabled={!confirmed}>
              Sign and lock
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-secondary">
          {data?.class.name} · {formatLongDate(date)}
        </p>
        <div className="my-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-success-bg py-3">
            <p className="text-2xl font-semibold text-success-fg">{counts.present}</p>
            <p className="text-xs text-fg-secondary">Present</p>
          </div>
          <div className="rounded-lg bg-danger-bg py-3">
            <p className="text-2xl font-semibold text-danger-fg">{counts.absent}</p>
            <p className="text-xs text-fg-secondary">Absent</p>
          </div>
          <div className="rounded-lg bg-warning-bg py-3">
            <p className="text-2xl font-semibold text-warning-fg">{counts.excused}</p>
            <p className="text-xs text-fg-secondary">Excused</p>
          </div>
        </div>
        <Checkbox label="I confirm this register is complete and correct." checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        <p className="mt-3 text-xs text-fg-secondary">After signing, only an administrator can unlock the register for changes.</p>
      </Modal>
    </>
  );
}
