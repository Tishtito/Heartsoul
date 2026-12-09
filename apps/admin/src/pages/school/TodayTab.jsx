import { useState } from "react";
import { Alert, Card, EmptyState, RegisterStatusBadge, Spinner, Table, Td, Th, formatDateTime, useApiData } from "@heartsoul/shared";
import { api } from "../../api.js";
import RegisterViewModal from "../../components/RegisterViewModal.jsx";

export default function TodayTab({ school }) {
  const { data, loading, error, reload } = useApiData(() => api.get(`/schools/${school.id}/today`), [school.id]);
  const [viewing, setViewing] = useState(null);

  if (loading && !data) {
    return (
      <div className="flex justify-center py-10 text-brand-600">
        <Spinner />
      </div>
    );
  }
  if (error) return <Alert>{error.message}</Alert>;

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
          <p className="text-sm text-stone-500">Registers signed</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {signed}
            <span className="text-lg text-stone-400"> / {classes.length}</span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-stone-500">Learners present</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {present}
            <span className="text-lg text-stone-400"> / {marked}</span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-stone-500">Classes not started</p>
          <p className={`mt-1 text-3xl font-semibold tabular-nums ${notStarted.length ? "text-red-700" : "text-accent-700"}`}>{notStarted.length}</p>
        </Card>
      </div>

      {classes.length === 0 ? (
        <EmptyState title="No classes yet">Add classes in the Classes tab.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Class</Th>
              <Th>Class teacher</Th>
              <Th>Register</Th>
              <Th className="text-right">Present</Th>
              <Th className="text-right">Absent</Th>
              <Th className="text-right">Excused</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {classes.map((c) => (
              <tr key={c.class_id}>
                <Td className="font-medium text-stone-900">{c.class}</Td>
                <Td>
                  {c.class_teacher || <span className="text-stone-400">Not assigned</span>}
                  {c.class_teacher_phone && c.register_status !== "signed" && (
                    <a href={`tel:+${c.class_teacher_phone}`} className="ml-2 text-xs text-brand-700 hover:underline">
                      Call
                    </a>
                  )}
                </Td>
                <Td>
                  <RegisterStatusBadge status={c.register_status} />
                  {c.signed_at && <span className="ml-2 text-xs text-stone-500">{formatDateTime(c.signed_at)}</span>}
                </Td>
                <Td className="text-right tabular-nums">{c.present}</Td>
                <Td className="text-right tabular-nums">{c.absent}</Td>
                <Td className="text-right tabular-nums">{c.excused}</Td>
                <Td className="text-right">
                  <button type="button" className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setViewing(c.class_id)}>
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
