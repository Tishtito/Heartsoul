import { useState } from "react";
import { Alert, Card, EmptyState, RegisterStatusBadge, Spinner, Table, Td, Th, formatDateTime, useApiData } from "@heartsoul/shared";
import { api } from "../../api";
import type { School, SchoolToday } from "../../types";
import RegisterViewModal from "../../components/RegisterViewModal";

export default function TodayTab({ school, campusId }: { school: School; campusId: number | null }) {
  const { data, loading, error, reload } = useApiData(() => api.get<SchoolToday>(`/schools/${school.id}/today`, { campus_id: campusId }), [school.id, campusId]);
  const [viewing, setViewing] = useState<number | null>(null);

  if (loading && !data) {
    return (
      <div className="flex justify-center py-10 text-primary">
        <Spinner />
      </div>
    );
  }
  if (error) return <Alert>{error.message}</Alert>;
  if (!data) return null;

  const classes = data.classes;
  const signed = classes.filter((c) => c.register_status === "signed").length;
  const notStarted = classes.filter((c) => c.register_status === "not_started");
  const present = classes.reduce((n, c) => n + c.present, 0);
  const marked = classes.reduce((n, c) => n + c.present + c.absent + c.excused, 0);

  return (
    <div className="space-y-6">
      {!data.is_school_day && <Alert tone="blue">Today is not a school day, so no registers are expected.</Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-fg-secondary">Registers signed</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {signed}
            <span className="text-lg text-fg-muted"> / {classes.length}</span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-fg-secondary">Learners present</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {present}
            <span className="text-lg text-fg-muted"> / {marked}</span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-fg-secondary">Classes not started</p>
          <p className={`mt-1 text-3xl font-semibold tabular-nums ${notStarted.length ? "text-danger-fg" : "text-success-fg"}`}>{notStarted.length}</p>
        </Card>
      </div>

      {classes.length === 0 ? (
        <EmptyState title="No classes yet">Add classes in the Classes tab.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Class</Th>
              {school.campuses.length > 0 && <Th>Campus</Th>}
              <Th>Class teacher</Th>
              <Th>Register</Th>
              <Th className="text-right">Present</Th>
              <Th className="text-right">Absent</Th>
              <Th className="text-right">Excused</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {classes.map((c) => (
              <tr key={c.class_id}>
                <Td className="font-medium text-fg">{c.class}</Td>
                {school.campuses.length > 0 && <Td>{c.campus}</Td>}
                <Td>
                  {c.class_teacher || <span className="text-fg-muted">Not assigned</span>}
                  {c.class_teacher_phone && c.register_status !== "signed" && (
                    <a href={`tel:+${c.class_teacher_phone}`} className="ml-2 text-xs text-primary-text hover:underline">
                      Call
                    </a>
                  )}
                </Td>
                <Td>
                  <RegisterStatusBadge status={c.register_status === "not_started" ? null : c.register_status} />
                  {c.signed_at && <span className="ml-2 text-xs text-fg-secondary">{formatDateTime(c.signed_at)}</span>}
                </Td>
                <Td className="text-right tabular-nums">{c.present}</Td>
                <Td className="text-right tabular-nums">{c.absent}</Td>
                <Td className="text-right tabular-nums">{c.excused}</Td>
                <Td className="text-right">
                  <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setViewing(c.class_id)}>
                    View
                  </button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <RegisterViewModal classId={viewing} date={data.date} onClose={() => setViewing(null)} onChanged={reload} />
    </div>
  );
}
