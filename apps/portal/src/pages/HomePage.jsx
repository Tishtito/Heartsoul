import { Link } from "react-router";
import { Alert, Card, EmptyState, RegisterStatusBadge, Spinner, formatLongDate, today, useApiData, useAuth } from "@heartsoul/shared";
import { api } from "../api.js";

export default function HomePage() {
  const { user } = useAuth();
  const { data: classes, loading, error } = useApiData(() => api.get("/my/classes"), []);

  return (
    <>
      <p className="text-sm text-stone-500">{formatLongDate(today())}</p>
      <h1 className="mt-1 font-display text-2xl font-semibold text-stone-900">Good day, {user.name.split(" ")[0]}</h1>

      <div className="mt-6 space-y-4">
        <Alert>{error?.message}</Alert>
        {loading && !classes && (
          <div className="flex justify-center py-16 text-brand-600">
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
                  <h2 className="font-display text-xl font-semibold text-stone-900">{c.name}</h2>
                  <p className="text-sm text-stone-500">
                    {c.school.name} · {c.learner_count} learners
                  </p>
                </div>
                {c.today.is_school_day ? <RegisterStatusBadge status={c.today.status} /> : <span className="text-xs text-stone-500">No school today</span>}
              </div>
            </div>
            <div className="grid grid-cols-2 border-t border-stone-100">
              <Link
                to={`/classes/${c.id}/register`}
                className="bg-brand-600 px-4 py-3.5 text-center text-sm font-semibold text-white hover:bg-brand-700"
              >
                {c.today.status === "signed" ? "View today's register" : c.today.status === "draft" ? "Continue register" : "Take register"}
              </Link>
              <Link to={`/classes/${c.id}/report`} className="px-4 py-3.5 text-center text-sm font-semibold text-stone-700 hover:bg-stone-50">
                Attendance history
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
