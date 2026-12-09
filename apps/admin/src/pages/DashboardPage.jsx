import { useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Card, EmptyState, PageHeader, RateText, Spinner, formatLongDate, today, useApiData, useAuth } from "@heartsoul/shared";
import { api } from "../api.js";
import SchoolFormModal from "../components/SchoolFormModal.jsx";

function SchoolInitials({ name }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 font-display text-lg font-semibold text-brand-700">
      {initials}
    </div>
  );
}

/** The "school icon" card: name, curriculum, levels and today's attendance. */
function SchoolCard({ school }) {
  return (
    <Link to={`/schools/${school.id}`} className="group block">
      <Card className="h-full p-5 transition group-hover:shadow-md group-hover:ring-brand-200">
        <div className="flex items-start gap-4">
          {school.logo_url ? (
            <img src={school.logo_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
          ) : (
            <SchoolInitials name={school.name} />
          )}
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold text-stone-900 group-hover:text-brand-700">{school.name}</h2>
            <p className="mt-0.5 text-sm text-stone-600">
              <span className="text-stone-400">Curriculum:</span> {school.curricula.map((c) => c.name).join(" / ") || "–"}
            </p>
            <p className="text-sm text-stone-600">
              <span className="text-stone-400">Levels:</span> {school.levels.map((l) => l.name).join(" / ") || "–"}
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-stone-100 pt-4 text-center">
          <div>
            <p className="text-lg font-semibold tabular-nums text-stone-900">{school.learner_count}</p>
            <p className="text-xs text-stone-500">Learners</p>
          </div>
          <div>
            <p className="text-lg font-semibold tabular-nums text-stone-900">{school.class_count}</p>
            <p className="text-xs text-stone-500">Classes</p>
          </div>
          <div>
            <p className="text-lg">
              <RateText rate={school.today?.rate} />
            </p>
            <p className="text-xs text-stone-500">Present today</p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: schools, loading, error, reload } = useApiData(() => api.get("/schools"), []);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0]}`}
        subtitle={formatLongDate(today())}
        actions={<Button onClick={() => setCreating(true)}>Add school</Button>}
      />

      <Alert>{error?.message}</Alert>

      {loading && !schools ? (
        <div className="flex justify-center py-20 text-brand-600">
          <Spinner className="h-7 w-7" />
        </div>
      ) : schools?.length === 0 ? (
        <EmptyState
          title="No schools yet"
          action={<Button onClick={() => setCreating(true)}>Add your first school</Button>}
        >
          {user.role === "admin" ? "You have not been assigned to a school. Add one, or ask the Super Admin to assign you." : "Add a school to start setting up classes and learners."}
        </EmptyState>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {schools?.map((s) => (
            <SchoolCard key={s.id} school={s} />
          ))}
        </div>
      )}

      <SchoolFormModal open={creating} onClose={() => setCreating(false)} onSaved={reload} />
    </>
  );
}
