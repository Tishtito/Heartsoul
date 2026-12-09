import { useState } from "react";
import { Alert, Badge, Button, Input, Modal, RegisterStatusBadge, Spinner, formatDateTime, formatLongDate, useApiData } from "@heartsoul/shared";
import { api } from "../api.js";

const statusBadge = {
  present: <Badge tone="green">Present</Badge>,
  absent: <Badge tone="red">Absent</Badge>,
  excused: <Badge tone="amber">Excused</Badge>,
};

/** Admin view of one day's register, with the option to unlock a signed one. */
export default function RegisterViewModal({ classId, date, onClose, onChanged }) {
  const { data, loading, error, reload } = useApiData(
    () => (classId ? api.get(`/classes/${classId}/register`, { date }) : null),
    [classId, date],
  );
  const [reason, setReason] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState(null);

  const unlock = async () => {
    setUnlocking(true);
    setUnlockError(null);
    try {
      await api.post(`/registers/${data.register.id}/unlock`, { reason });
      setReason("");
      reload();
      onChanged?.();
    } catch (err) {
      setUnlockError(err.field?.("reason") || err.message);
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <Modal open={Boolean(classId)} onClose={onClose} title={data ? `${data.class.name} · ${formatLongDate(data.date)}` : "Register"} size="lg">
      {loading && !data && (
        <div className="flex justify-center py-10 text-brand-600">
          <Spinner />
        </div>
      )}
      <Alert>{error?.message}</Alert>
      {data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <RegisterStatusBadge status={data.register?.status} />
            {data.register?.signed_at && (
              <span className="text-stone-500">
                Signed by {data.register.signed_by} at {formatDateTime(data.register.signed_at)}
              </span>
            )}
            <span className="ml-auto text-stone-600">
              {data.summary.present} present · {data.summary.absent} absent · {data.summary.excused} excused
            </span>
          </div>

          {!data.register && <Alert tone="amber">The class teacher has not taken this register yet.</Alert>}

          {data.register && (
            <ul className="divide-y divide-stone-100 rounded-lg ring-1 ring-stone-200">
              {data.learners.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-stone-900">{l.name}</p>
                    <p className="text-xs text-stone-500">
                      {l.admission_no}
                      {l.reason && ` · ${l.reason}`}
                    </p>
                  </div>
                  {l.status ? statusBadge[l.status] : <Badge>Not marked</Badge>}
                </li>
              ))}
            </ul>
          )}

          {data.register?.status === "signed" && (
            <div className="rounded-lg bg-stone-50 p-4">
              <p className="text-sm font-medium text-stone-800">Unlock for correction</p>
              <p className="mb-3 text-xs text-stone-500">The class teacher can then change and sign it again. The reason is recorded.</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input className="flex-1" placeholder="Reason, e.g. learner marked absent by mistake" value={reason} onChange={(e) => setReason(e.target.value)} error={unlockError} />
                <Button variant="secondary" onClick={unlock} loading={unlocking} disabled={!reason.trim()}>
                  Unlock register
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
