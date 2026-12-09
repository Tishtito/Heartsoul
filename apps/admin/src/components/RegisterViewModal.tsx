import { useState, type ReactNode } from "react";
import { Alert, Badge, Button, Input, Modal, RegisterStatusBadge, Spinner, formatDateTime, formatLongDate, errorMessage, useApiData } from "@heartsoul/shared";
import type { AttendanceStatus } from "@heartsoul/shared";
import { api } from "../api";
import type { RegisterView } from "../types";

const statusBadge: Record<AttendanceStatus, ReactNode> = {
  present: <Badge tone="green">Present</Badge>,
  absent: <Badge tone="red">Absent</Badge>,
  excused: <Badge tone="amber">Excused</Badge>,
};

/** Admin view of one day's register, with the option to unlock a signed one. */
interface RegisterViewModalProps {
  classId: number | null;
  date: string;
  onClose: () => void;
  onChanged?: () => void;
}

export default function RegisterViewModal({ classId, date, onClose, onChanged }: RegisterViewModalProps) {
  const { data, loading, error, reload } = useApiData(
    () => (classId ? api.get<RegisterView>(`/classes/${classId}/register`, { date }) : null),
    [classId, date],
  );
  const [reason, setReason] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const unlock = async () => {
    setUnlocking(true);
    setUnlockError(null);
    try {
      await api.post(`/registers/${data!.register!.id}/unlock`, { reason });
      setReason("");
      reload();
      onChanged?.();
    } catch (err) {
      setUnlockError(errorMessage(err, "reason"));
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <Modal open={Boolean(classId)} onClose={onClose} title={data ? `${data.class.name} · ${formatLongDate(data.date)}` : "Register"} size="lg">
      {loading && !data && (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      )}
      <Alert>{error?.message}</Alert>
      {data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <RegisterStatusBadge status={data.register?.status} />
            {data.register?.signed_at && (
              <span className="text-fg-secondary">
                Signed by {data.register.signed_by} at {formatDateTime(data.register.signed_at)}
              </span>
            )}
            <span className="ml-auto text-fg-secondary">
              {data.summary.present} present · {data.summary.absent} absent · {data.summary.excused} excused
            </span>
          </div>

          {!data.register && <Alert tone="amber">The class teacher has not taken this register yet.</Alert>}

          {data.register && (
            <ul className="divide-y divide-line rounded-lg ring-1 ring-line">
              {data.learners.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-fg">{l.name}</p>
                    <p className="text-xs text-fg-secondary">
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
            <div className="rounded-lg bg-background-secondary p-4">
              <p className="text-sm font-medium text-fg">Unlock for correction</p>
              <p className="mb-3 text-xs text-fg-secondary">The class teacher can then change and sign it again. The reason is recorded.</p>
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
