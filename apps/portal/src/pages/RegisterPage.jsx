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
import { api } from "../api.js";

const STATUSES = [
  { value: "present", label: "Present", short: "P", on: "bg-present text-white ring-present" },
  { value: "absent", label: "Absent", short: "A", on: "bg-absent text-white ring-absent" },
  { value: "excused", label: "Excused", short: "E", on: "bg-excused text-white ring-excused" },
];

/** Step to the previous / next weekday. Holidays are checked by the server. */
function stepWeekday(iso, dir) {
  let d = addDays(iso, dir);
  while ([0, 6].includes(parseISODate(d).getDay())) d = addDays(d, dir);
  return d;
}

const draftKey = (classId, date) => `heartsoul.register.${classId}.${date}`;

export default function RegisterPage() {
  const { classId } = useParams();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") || today();

  const [data, setData] = useState(null);
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [signing, setSigning] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const applyData = (res) => {
    setData(res);
    // Start from saved entries; unmarked learners default to Present to speed up marking.
    const initial = Object.fromEntries(res.learners.map((l) => [l.id, { status: l.status || "present", reason: l.reason || "" }]));
    if (res.can_edit) {
      try {
        const local = JSON.parse(localStorage.getItem(draftKey(classId, res.date)) || "null");
        if (local) Object.entries(local).forEach(([id, m]) => initial[id] && (initial[id] = m));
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
      .get(`/classes/${classId}/register`, { date })
      .then(applyData)
      .catch((err) => setError(err.message))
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
    const c = { present: 0, absent: 0, excused: 0 };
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
      applyData(await api.put(`/classes/${classId}/register`, { date, entries: entries() }));
      clearLocal();
      setNotice("Draft saved. Sign the register when it is complete.");
    } catch (err) {
      setError(err.field?.("entries") || err.field?.("date") || err.message);
    } finally {
      setSaving(false);
    }
  };

  const sign = async () => {
    setSaving(true);
    setError(null);
    try {
      applyData(await api.post(`/classes/${classId}/register/sign`, { date, entries: entries(), confirm: confirmed }));
      clearLocal();
      setSigning(false);
      setConfirmed(false);
      setNotice("Register signed. Thank you!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.field?.("entries") || err.field?.("confirm") || err.field?.("date") || err.message);
      setSigning(false);
    } finally {
      setSaving(false);
    }
  };

  const setMark = (id, patch) => setMarks((m) => ({ ...m, [id]: { ...m[id], ...patch } }));
  const markAll = (status) => setMarks((m) => Object.fromEntries(Object.entries(m).map(([id, v]) => [id, { ...v, status }])));
  const goTo = (d) => setParams({ date: d });

  const editable = data?.can_edit;
  const signed = data?.register?.status === "signed";

  return (
    <>
      <Link to="/" className="text-sm text-stone-500 hover:text-stone-800">
        ← My classes
      </Link>

      <div className="mt-2 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-stone-900">{data?.class.name || "Register"}</h1>
          <p className="text-sm text-stone-500">{data?.class.school}</p>
        </div>
        {data && <RegisterStatusBadge status={data.register?.status} />}
      </div>

      {/* Date picker */}
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm ring-1 ring-stone-200">
        <button type="button" onClick={() => goTo(stepWeekday(date, -1))} className="rounded-lg px-3 py-2 text-stone-600 hover:bg-stone-100" aria-label="Previous day">
          ‹
        </button>
        <label className="relative flex-1 cursor-pointer text-center">
          <span className="text-sm font-semibold text-stone-800">{date === today() ? `Today · ${formatLongDate(date)}` : formatLongDate(date)}</span>
          <input type="date" max={today()} value={date} onChange={(e) => e.target.value && goTo(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <button
          type="button"
          onClick={() => goTo(stepWeekday(date, 1))}
          disabled={date >= today()}
          className="rounded-lg px-3 py-2 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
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
            Signed by {data.register.signed_by} on {formatDateTime(data.register.signed_at)}. The register is locked; ask your administrator if something needs correcting.
          </Alert>
        )}
        {data?.register?.unlock_reason && !signed && (
          <Alert tone="amber">Unlocked by the administrator for correction: “{data.register.unlock_reason}”. Make the change and sign again.</Alert>
        )}
      </div>

      {loading && (
        <div className="flex justify-center py-16 text-brand-600">
          <Spinner className="h-7 w-7" />
        </div>
      )}

      {!loading && data && data.learners.length > 0 && (editable || data.register) && (
        <>
          {editable && (
            <div className="mt-5 flex items-center justify-between text-sm">
              <span className="text-stone-500">{data.learners.length} learners</span>
              <button type="button" className="font-medium text-brand-700" onClick={() => markAll("present")}>
                Mark all present
              </button>
            </div>
          )}

          <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
            {data.learners.map((l, i) => {
              const m = marks[l.id] || { status: l.status };
              return (
                <li key={l.id} className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-right text-xs tabular-nums text-stone-400">{i + 1}</span>
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setExpanded(expanded === l.id ? null : l.id)}>
                      <p className="truncate font-medium text-stone-900">{l.name}</p>
                      <p className="text-xs text-stone-500">{l.admission_no}</p>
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
                              on ? s.on : "bg-white text-stone-400 ring-stone-200",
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
                      className="mt-2 ml-9 block w-[calc(100%-2.25rem)] rounded-lg border-0 bg-stone-50 px-3 py-2 text-sm ring-1 ring-stone-200 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 disabled:text-stone-600"
                      placeholder={m.status === "absent" ? "Reason (optional)" : "Reason for excuse (optional)"}
                      value={m.reason || ""}
                      disabled={!editable}
                      onChange={(e) => setMark(l.id, { reason: e.target.value })}
                    />
                  )}

                  {expanded === l.id && l.guardian && (
                    <div className="ml-9 mt-2 flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm">
                      <span>
                        {l.guardian.name}
                        {l.guardian.relationship && <span className="text-stone-500"> · {l.guardian.relationship}</span>}
                      </span>
                      <a href={`tel:+${l.guardian.phone}`} className="font-semibold text-brand-700">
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
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
            <div className="flex flex-1 gap-3 text-sm">
              <span className="font-semibold text-present">{counts.present} P</span>
              <span className="font-semibold text-absent">{counts.absent} A</span>
              <span className="font-semibold text-excused">{counts.excused} E</span>
            </div>
            {editable ? (
              <>
                <Button variant="secondary" onClick={save} loading={saving && !signing}>
                  Save draft
                </Button>
                <Button onClick={() => setSigning(true)}>Sign register</Button>
              </>
            ) : (
              signed && <span className="text-sm font-medium text-accent-700">Signed and locked</span>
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
        <p className="text-sm text-stone-600">
          {data?.class.name} · {formatLongDate(date)}
        </p>
        <div className="my-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-accent-50 py-3">
            <p className="text-2xl font-semibold text-present">{counts.present}</p>
            <p className="text-xs text-stone-600">Present</p>
          </div>
          <div className="rounded-lg bg-red-50 py-3">
            <p className="text-2xl font-semibold text-absent">{counts.absent}</p>
            <p className="text-xs text-stone-600">Absent</p>
          </div>
          <div className="rounded-lg bg-amber-50 py-3">
            <p className="text-2xl font-semibold text-excused">{counts.excused}</p>
            <p className="text-xs text-stone-600">Excused</p>
          </div>
        </div>
        <Checkbox label="I confirm this register is complete and correct." checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        <p className="mt-3 text-xs text-stone-500">After signing, only an administrator can unlock the register for changes.</p>
      </Modal>
    </>
  );
}
