import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Alert, Badge, Button, PageHeader, Select, Spinner, Tabs, useApiData } from "@heartsoul/shared";
import { api } from "../api";
import type { School } from "../types";
import SchoolFormModal from "../components/SchoolFormModal";
import TodayTab from "./school/TodayTab";
import ClassesTab from "./school/ClassesTab";
import TeachersTab from "./school/TeachersTab";
import LearnersTab from "./school/LearnersTab";
import CampusesTab from "./school/CampusesTab";
import ImportTab from "./school/ImportTab";

type Tab = "today" | "classes" | "teachers" | "learners" | "import" | "campuses";

const TABS: { value: Tab; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "classes", label: "Classes" },
  { value: "teachers", label: "Teachers" },
  { value: "learners", label: "Learners" },
  { value: "import", label: "Bulk upload" },
  { value: "campuses", label: "Campuses" },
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

  // With a single campus there is nothing to choose. An unknown id in the URL means "all".
  const campusId = school.campuses.length === 1 ? school.campuses[0].id : (school.campuses.find((c) => String(c.id) === params.get("campus"))?.id ?? null);
  const go = (next: { tab?: Tab; campus?: string }) => {
    const campus = next.campus ?? params.get("campus") ?? "";
    setParams({ tab: next.tab ?? tab, ...(campus && { campus }) });
  };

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
          school.can_manage && <>
            <Button variant="secondary" onClick={setActive}>
              {school.is_active ? "Deactivate" : "Activate"}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit profile
            </Button>
          </>
        }
      />

      <Tabs tabs={TABS} value={tab} onChange={(v) => go({ tab: v })} />

      {school.campuses.length > 1 && tab !== "campuses" && (
        <Select label="Campus" className="mb-4 w-full sm:w-72" value={campusId ?? ""} onChange={(e) => go({ campus: e.target.value })}>
          <option value="">All campuses</option>
          {school.campuses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      )}

      {/* Keyed by campus where a filter or chosen file would no longer fit after switching. */}
      {tab === "today" && <TodayTab school={school} campusId={campusId} />}
      {tab === "classes" && <ClassesTab school={school} campusId={campusId} />}
      {tab === "teachers" && <TeachersTab school={school} campusId={campusId} />}
      {tab === "learners" && <LearnersTab key={campusId} school={school} campusId={campusId} />}
      {tab === "import" && <ImportTab key={campusId} school={school} campusId={campusId} />}
      {tab === "campuses" && <CampusesTab school={school} onChanged={reload} />}

      <SchoolFormModal open={editing} school={school} onClose={() => setEditing(false)} onSaved={reload} />
    </>
  );
}
