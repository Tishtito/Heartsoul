import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Alert, Button, EmptyState, Input, Modal, Select, Spinner, Table, Td, Th, errorMessage, toApiError, useApiData, type ApiError } from "@heartsoul/shared";
import { api } from "../../api";
import { atCampus, classLabel } from "../../campuses";
import { useLookups } from "../../hooks/useLookups";
import type { Grade, Lookups, School, SchoolClass, Teacher } from "../../types";

interface ClassFormModalProps {
  open: boolean;
  onClose: () => void;
  /** "lookups" when a custom grade was added, so the grade list reloads. */
  onSaved?: (what?: "lookups") => void;
  school: School;
  /** Campus picked on the page, used for a new class. */
  campusId: number | null;
  klass: SchoolClass | null;
  lookups: Lookups | null;
  teachers: Teacher[] | null;
}

interface ClassForm {
  campus_id: string | number;
  grade_id: string | number;
  stream: string;
  class_teacher_id: string | number;
  academic_year_id: string | number;
}

function ClassFormModal({ open, onClose, onSaved, school, campusId, klass, lookups, teachers }: ClassFormModalProps) {
  const [form, setForm] = useState<ClassForm>({ campus_id: "", grade_id: "", stream: "", class_teacher_id: "", academic_year_id: "" });
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [customGrade, setCustomGrade] = useState<{ curriculum_id: number | undefined; name: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCustomGrade(null);
    setForm({
      campus_id: klass?.campus_id ?? campusId ?? "",
      grade_id: klass?.grade_id ?? "",
      stream: klass?.stream ?? "",
      class_teacher_id: klass?.class_teacher_id ?? "",
      academic_year_id: klass?.academic_year_id ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, klass]);

  // Default a new class to the current academic year once the list has loaded.
  useEffect(() => {
    const current = lookups?.academic_years.find((y) => y.is_current)?.id;
    if (open && current) setForm((f) => (f.academic_year_id ? f : { ...f, academic_year_id: current }));
  }, [open, lookups]);

  const hasCampuses = school.campuses.length > 0;
  const campus = school.campuses.find((c) => c.id === Number(form.campus_id));
  // Only the curricula followed by the campus, or by the school when it has none.
  const curricula = hasCampuses ? (campus?.curricula ?? []) : school.curricula;
  const curriculumIds = curricula.map((c) => c.id);
  const grades = (lookups?.grades || []).filter((g) => curriculumIds.includes(g.curriculum_id));
  const byCurriculum = curricula.map((c) => ({ ...c, grades: grades.filter((g) => g.curriculum_id === c.id) }));

  // A class that changes campus can bring its class teacher along.
  const movingTeacherId = klass && campus && klass.campus_id !== campus.id ? klass.class_teacher_id : null;
  const campusTeachers = teachers?.filter((t) => !hasCampuses || t.campus_id === campus?.id || t.id === movingTeacherId);

  const changeCampus = (value: string) => {
    const next = school.campuses.find((c) => c.id === Number(value));
    const grade = lookups?.grades.find((g) => g.id === Number(form.grade_id));
    setCustomGrade(null);
    setForm({
      ...form,
      campus_id: value,
      grade_id: next?.curricula.some((c) => c.id === grade?.curriculum_id) ? form.grade_id : "",
      class_teacher_id: klass?.class_teacher_id ?? "",
    });
  };

  const addGrade = async () => {
    try {
      const g = await api.post<Grade>("/grades", { ...customGrade, school_id: school.id });
      onSaved?.("lookups");
      setForm({ ...form, grade_id: g.id });
      setCustomGrade(null);
    } catch (err) {
      setError(toApiError(err));
    }
  };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...(hasCampuses && { campus_id: Number(form.campus_id) }),
      grade_id: Number(form.grade_id),
      stream: form.stream || null,
      class_teacher_id: form.class_teacher_id ? Number(form.class_teacher_id) : null,
      academic_year_id: form.academic_year_id ? Number(form.academic_year_id) : null,
    };
    try {
      if (klass) await api.put(`/classes/${klass.id}`, body);
      else await api.post(`/schools/${school.id}/classes`, body);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={klass ? `Edit ${klass.name}` : "Add a class"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="class-form" loading={busy}>
            Save class
          </Button>
        </>
      }
    >
      <form id="class-form" onSubmit={save} className="space-y-4">
        {error && !error.field("grade_id") && <Alert>{error.field("name") || error.message}</Alert>}
        {hasCampuses && (
          <Select label="Campus" required value={form.campus_id} onChange={(e) => changeCampus(e.target.value)} error={error?.field("campus_id")}>
            <option value="">Choose a campus</option>
            {school.campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Grade" required disabled={hasCampuses && !campus} value={form.grade_id} onChange={(e) => setForm({ ...form, grade_id: e.target.value })} error={error?.field("grade_id")}>
            <option value="">Choose a grade</option>
            {byCurriculum.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {c.grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                    {g.is_custom ? " (custom)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
          <Input label="Stream" placeholder="e.g. Blue" value={form.stream} onChange={(e) => setForm({ ...form, stream: e.target.value })} />
        </div>

        {customGrade ? (
          <div className="rounded-lg bg-background-secondary p-3">
            <p className="mb-2 text-sm font-medium">New custom grade</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={customGrade.curriculum_id ?? ""} onChange={(e) => setCustomGrade({ ...customGrade, curriculum_id: Number(e.target.value) })}>
                {curricula.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Input placeholder="Grade name, e.g. Playgroup" value={customGrade.name} onChange={(e) => setCustomGrade({ ...customGrade, name: e.target.value })} />
              <Button variant="secondary" onClick={addGrade} disabled={!customGrade.name.trim()}>
                Add
              </Button>
            </div>
          </div>
        ) : (
          school.can_manage && curricula.length > 0 && <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setCustomGrade({ curriculum_id: curricula[0]?.id, name: "" })}>
            + Add a custom grade name
          </button>
        )}

        <Select label="Class teacher" value={form.class_teacher_id} onChange={(e) => setForm({ ...form, class_teacher_id: e.target.value })} error={error?.field("class_teacher_id")}>
          <option value="">Not assigned yet</option>
          {campusTeachers?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.user.name} ({t.staff_no}){t.id === movingTeacherId ? " – moves with the class" : ""}
            </option>
          ))}
        </Select>

        <Select label="Academic year" value={form.academic_year_id} onChange={(e) => setForm({ ...form, academic_year_id: e.target.value })}>
          <option value="">–</option>
          {lookups?.academic_years.map((y) => (
            <option key={y.id} value={y.id}>
              {y.name}
              {y.is_current ? " (current)" : ""}
            </option>
          ))}
        </Select>
      </form>
    </Modal>
  );
}

interface PromoteModalProps {
  school: School;
  klass: SchoolClass | null;
  classes: SchoolClass[];
  onClose: () => void;
  onDone: () => void;
}

function PromoteModal({ school, klass, classes, onClose, onDone }: PromoteModalProps) {
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!klass) return null;

  const promote = async () => {
    setBusy(true);
    try {
      const res = await api.post<{ moved: number }>(`/classes/${klass.id}/promote`, { target_class_id: Number(target) });
      window.alert(`${res.moved} learner(s) moved.`);
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err, "target_class_id"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Move up ${klass.name}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={promote} loading={busy} disabled={!target}>
            Move learners
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-fg-secondary">All {klass.learner_count} active learners in {klass.name} will move to the class you choose. Their attendance history stays with them.</p>
      <Select label="Move to" value={target} onChange={(e) => setTarget(e.target.value)} error={error}>
        <option value="">Choose a class</option>
        {classes
          .filter((c) => c.id !== klass.id)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {classLabel(c, school)}
            </option>
          ))}
      </Select>
    </Modal>
  );
}

export default function ClassesTab({ school, campusId }: { school: School; campusId: number | null }) {
  const { data: classes, loading, error, reload } = useApiData(() => api.get<SchoolClass[]>(`/schools/${school.id}/classes`), [school.id]);
  const { data: teachers, reload: reloadTeachers } = useApiData(() => api.get<Teacher[]>(`/schools/${school.id}/teachers`), [school.id]);
  const lookups = useLookups(school.id);
  const [editing, setEditing] = useState<SchoolClass | "new" | null>(null);
  const [promoting, setPromoting] = useState<SchoolClass | null>(null);

  const sorted = useMemo(() => (classes || []).filter(atCampus(campusId)), [classes, campusId]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>Add class</Button>
      </div>
      <Alert>{error?.message}</Alert>

      {loading && !classes ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState title="No classes yet">Add classes such as PP1 Blue or Grade 4 East, then give each one a class teacher.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Class</Th>
              {school.campuses.length > 0 && <Th>Campus</Th>}
              <Th>Curriculum</Th>
              <Th>Class teacher</Th>
              <Th className="text-right">Learners</Th>
              <Th>Year</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sorted.map((c) => (
              <tr key={c.id}>
                <Td className="font-medium text-fg">{c.name}</Td>
                {school.campuses.length > 0 && <Td>{c.campus?.name}</Td>}
                <Td>{c.grade?.curriculum?.name}</Td>
                <Td>{c.class_teacher?.user?.name || <span className="text-fg-muted">Not assigned</span>}</Td>
                <Td className="text-right tabular-nums">{c.learner_count}</Td>
                <Td>{c.academic_year?.name}</Td>
                <Td className="space-x-3 text-right">
                  <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setEditing(c)}>
                    Edit
                  </button>
                  <button type="button" className="text-sm font-medium text-fg-secondary hover:underline" onClick={() => setPromoting(c)}>
                    Move up
                  </button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <ClassFormModal
        open={Boolean(editing)}
        klass={editing === "new" ? null : editing}
        school={school}
        campusId={campusId}
        lookups={lookups.data}
        teachers={teachers}
        onClose={() => setEditing(null)}
        onSaved={(what) => {
          if (what === "lookups") lookups.reload();
          else {
            reload();
            reloadTeachers(); // one may have moved campus with the class
          }
        }}
      />
      <PromoteModal school={school} klass={promoting} classes={classes || []} onClose={() => setPromoting(null)} onDone={reload} />
    </div>
  );
}
