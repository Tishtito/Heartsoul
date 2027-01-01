import { useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Card, EmptyState, PageHeader, RateText, Spinner, formatLongDate, today, useApiData, useSignedIn } from "@heartsoul/shared";
import { api } from "../api";
import type { School } from "../types";
import SchoolFormModal from "../components/SchoolFormModal";

function SchoolInitials({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft font-display text-lg font-semibold text-primary-text">
      {initials}
    </div>
  );
}

/** The "school icon" card: name, curriculum, levels and today's attendance. */
function SchoolCard({ school }: { school: School }) {
  return (
    <Link to={`/schools/${school.id}`} className="group block">
      <Card className="h-full p-5 transition group-hover:shadow-md group-hover:ring-primary/60">
        <div className="flex items-start gap-4">
          {school.logo_url ? (
            <img src={school.logo_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
          ) : (
            <SchoolInitials name={school.name} />
          )}
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold text-fg group-hover:text-primary-text">{school.name}</h2>
            <p className="mt-0.5 text-sm text-fg-secondary">
              <span className="text-fg-muted">Curriculum:</span> {school.curricula.map((c) => c.name).join(" / ") || "–"}
            </p>
            {school.campuses.length > 0 && (
              <p className="text-sm text-fg-secondary">
                <span className="text-fg-muted">Campuses:</span> {school.campuses.map((c) => c.name).join(", ")}
              </p>
            )}
            <p className="text-sm text-fg-secondary">
              <span className="text-fg-muted">Levels:</span> {school.levels.map((l) => l.name).join(" / ") || "–"}
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
          <div>
            <p className="text-lg font-semibold tabular-nums text-fg">{school.learner_count}</p>
            <p className="text-xs text-fg-secondary">Learners</p>
          </div>
          <div>
            <p className="text-lg font-semibold tabular-nums text-fg">{school.class_count}</p>
            <p className="text-xs text-fg-secondary">Classes</p>
          </div>
          <div>
            <p className="text-lg">
              <RateText rate={school.today?.rate} />
            </p>
            <p className="text-xs text-fg-secondary">Present today</p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useSignedIn();
  const { data: schools, loading, error, reload } = useApiData(() => api.get<School[]>("/schools"), []);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0]}`}
        subtitle={formatLongDate(today())}
        // Admins who only have campuses can't add schools.
        actions={(user.role === "super_admin" || !schools?.length || schools.some((s) => s.can_manage)) && <Button onClick={() => setCreating(true)}>Add school</Button>}
      />

      <Alert>{error?.message}</Alert>

      {loading && !schools ? (
        <div className="flex justify-center py-20 text-primary">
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
