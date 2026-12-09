import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Alert, Badge, Button, PageHeader, Spinner, Tabs, useApiData } from "@heartsoul/shared";
import { api } from "../api";
import type { School } from "../types";
import SchoolFormModal from "../components/SchoolFormModal";
import TodayTab from "./school/TodayTab";
import ClassesTab from "./school/ClassesTab";
import TeachersTab from "./school/TeachersTab";
import LearnersTab from "./school/LearnersTab";
import ImportTab from "./school/ImportTab";

type Tab = "today" | "classes" | "teachers" | "learners" | "import";

const TABS: { value: Tab; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "classes", label: "Classes" },
  { value: "teachers", label: "Teachers" },
  { value: "learners", label: "Learners" },
  { value: "import", label: "Bulk upload" },
];

export default function SchoolPage() {
  const { schoolId } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") || "today") as Tab;
  const { data: school, loading, error, reload } = useApiData(() => api.get<School>(`/schools/${schoolId}`), [schoolId]);
  const [editing, setEditing] = useState(false);

  if (loading && !school) {
    return (
      <div className="flex justify-center py-20 text-primary">
        <Spinner className="h-7 w-7" />
      </div>
    );
  }
  if (error) return <Alert>{error.message}</Alert>;
  if (!school) return null;

  const setActive = async () => {
    const next = !school.is_active;
    if (!next && !window.confirm(`Deactivate ${school.name}? It will be hidden from the dashboard, but its records are kept.`)) return;
    await api.patch(`/schools/${school.id}/active`, { is_active: next });
    reload();
  };

  return (
    <>
      <Link to="/" className="mb-3 inline-block text-sm text-fg-secondary hover:text-fg">
        ← All schools
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {school.logo_url && <img src={school.logo_url} alt="" className="h-10 w-10 rounded-lg object-cover" />}
            {school.name}
            {!school.is_active && <Badge tone="red">Inactive</Badge>}
          </span>
        }
        subtitle={`${school.curricula.map((c) => c.name).join(" / ")} · ${school.levels.map((l) => l.name).join(" / ")} · ${school.learner_count} learners · ${school.teacher_count} teachers`}
        actions={
          <>
            <Button variant="secondary" onClick={setActive}>
              {school.is_active ? "Deactivate" : "Activate"}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit profile
            </Button>
          </>
        }
      />

      <Tabs tabs={TABS} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === "today" && <TodayTab school={school} />}
      {tab === "classes" && <ClassesTab school={school} />}
      {tab === "teachers" && <TeachersTab school={school} />}
      {tab === "learners" && <LearnersTab school={school} />}
      {tab === "import" && <ImportTab school={school} />}

      <SchoolFormModal open={editing} school={school} onClose={() => setEditing(false)} onSaved={reload} />
    </>
  );
}
