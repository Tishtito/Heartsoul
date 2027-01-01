import { Link } from "react-router";
import { Alert, Card, EmptyState, RegisterStatusBadge, Spinner, formatLongDate, today, useApiData, useSignedIn } from "@heartsoul/shared";
import type { RegisterStatus } from "@heartsoul/shared";
import { api } from "../api";

interface MyClass {
  id: number;
  name: string;
  learner_count: number;
  school: { id: number; name: string };
  campus: { id: number; name: string } | null;
  today: { is_school_day: boolean; status: RegisterStatus };
}

export default function HomePage() {
  const { user } = useSignedIn();
  const { data: classes, loading, error } = useApiData(() => api.get<MyClass[]>("/my/classes"), []);

  return (
    <>
      <p className="text-sm text-fg-secondary">{formatLongDate(today())}</p>
      <h1 className="mt-1 font-display text-2xl font-semibold text-fg">Good day, {user.name.split(" ")[0]}</h1>

      <div className="mt-6 space-y-4">
        <Alert>{error?.message}</Alert>
        {loading && !classes && (
          <div className="flex justify-center py-16 text-primary">
            <Spinner className="h-7 w-7" />
          </div>
        )}
        {classes?.length === 0 && (
          <EmptyState title="You are not a class teacher yet">Ask your school administrator to assign you to a class.</EmptyState>
        )}
        {classes?.map((c) => (
          <Card key={c.id} className="overflow-hidden">
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-fg">{c.name}</h2>
                  <p className="text-sm text-fg-secondary">
                    {[c.school.name, c.campus?.name].filter(Boolean).join(", ")} · {c.learner_count} learners
                  </p>
                </div>
                {c.today.is_school_day ? <RegisterStatusBadge status={c.today.status} /> : <span className="text-xs text-fg-secondary">No school today</span>}
              </div>
            </div>
            <div className="grid grid-cols-2 border-t border-line">
              <Link
                to={`/classes/${c.id}/register`}
                className="bg-primary px-4 py-3.5 text-center text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"
              >
                {c.today.status === "signed" ? "View today's register" : c.today.status === "draft" ? "Continue register" : "Take register"}
              </Link>
              <Link to={`/classes/${c.id}/report`} className="px-4 py-3.5 text-center text-sm font-semibold text-fg-secondary hover:bg-surface-hover">
                Attendance history
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
