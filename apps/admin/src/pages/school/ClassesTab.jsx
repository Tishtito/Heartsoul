import { useEffect, useMemo, useState } from "react";
import { Alert, Button, EmptyState, Input, Modal, Select, Spinner, Table, Td, Th, useApiData } from "@heartsoul/shared";
import { api } from "../../api.js";
import { useLookups } from "../../hooks/useLookups.js";

function ClassFormModal({ open, onClose, onSaved, school, klass, lookups, teachers }) {
  const [form, setForm] = useState({ grade_id: "", stream: "", class_teacher_id: "", academic_year_id: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [customGrade, setCustomGrade] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCustomGrade(null);
    setForm({
      grade_id: klass?.grade_id ?? "",
      stream: klass?.stream ?? "",
      class_teacher_id: klass?.class_teacher_id ?? "",
      academic_year_id: klass?.academic_year_id ?? "",
    });
  }, [open, klass]);

  // Default a new class to the current academic year once the list has loaded.
  useEffect(() => {
    const current = lookups?.academic_years.find((y) => y.is_current)?.id;
    if (open && current) setForm((f) => (f.academic_year_id ? f : { ...f, academic_year_id: current }));
  }, [open, lookups]);

  // Only the grades of the curricula this school follows.
  const curriculumIds = school.curricula.map((c) => c.id);
  const grades = (lookups?.grades || []).filter((g) => curriculumIds.includes(g.curriculum_id));
  const byCurriculum = school.curricula.map((c) => ({ ...c, grades: grades.filter((g) => g.curriculum_id === c.id) }));

  const addGrade = async () => {
    try {
      const g = await api.post("/grades", { ...customGrade, school_id: school.id });
      onSaved?.("lookups");
      setForm({ ...form, grade_id: g.id });
      setCustomGrade(null);
    } catch (err) {
      setError(err);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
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
      setError(err);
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
        {error && !error.errors?.grade_id && <Alert>{error.field?.("name") || error.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Grade" required value={form.grade_id} onChange={(e) => setForm({ ...form, grade_id: e.target.value })} error={error?.field?.("grade_id")}>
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
          <div className="rounded-lg bg-stone-50 p-3">
            <p className="mb-2 text-sm font-medium">New custom grade</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={customGrade.curriculum_id} onChange={(e) => setCustomGrade({ ...customGrade, curriculum_id: Number(e.target.value) })}>
                {school.curricula.map((c) => (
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
          <button type="button" className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setCustomGrade({ curriculum_id: school.curricula[0]?.id, name: "" })}>
            + Add a custom grade name
          </button>
        )}

        <Select label="Class teacher" value={form.class_teacher_id} onChange={(e) => setForm({ ...form, class_teacher_id: e.target.value })} error={error?.field?.("class_teacher_id")}>
          <option value="">Not assigned yet</option>
          {teachers?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.user.name} ({t.staff_no})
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

function PromoteModal({ klass, classes, onClose, onDone }) {
  const [target, setTarget] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!klass) return null;

  const promote = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/classes/${klass.id}/promote`, { target_class_id: Number(target) });
      window.alert(`${res.moved} learner(s) moved.`);
      onDone();
      onClose();
    } catch (err) {
      setError(err.field?.("target_class_id") || err.message);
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
      <p className="mb-4 text-sm text-stone-600">All {klass.learner_count} active learners in {klass.name} will move to the class you choose. Their attendance history stays with them.</p>
      <Select label="Move to" value={target} onChange={(e) => setTarget(e.target.value)} error={error}>
        <option value="">Choose a class</option>
        {classes
          .filter((c) => c.id !== klass.id)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
      </Select>
    </Modal>
  );
}

export default function ClassesTab({ school }) {
  const { data: classes, loading, error, reload } = useApiData(() => api.get(`/schools/${school.id}/classes`), [school.id]);
  const { data: teachers } = useApiData(() => api.get(`/schools/${school.id}/teachers`), [school.id]);
  const lookups = useLookups(school.id);
  const [editing, setEditing] = useState(null); // null | "new" | class
  const [promoting, setPromoting] = useState(null);

  const sorted = useMemo(() => classes || [], [classes]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>Add class</Button>
      </div>
      <Alert>{error?.message}</Alert>

      {loading && !classes ? (
        <div className="flex justify-center py-10 text-brand-600">
          <Spinner />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState title="No classes yet">Add classes such as PP1 Blue or Grade 4 East, then give each one a class teacher.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Class</Th>
              <Th>Curriculum</Th>
              <Th>Class teacher</Th>
              <Th className="text-right">Learners</Th>
              <Th>Year</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {sorted.map((c) => (
              <tr key={c.id}>
                <Td className="font-medium text-stone-900">{c.name}</Td>
                <Td>{c.grade?.curriculum?.name}</Td>
                <Td>{c.class_teacher?.user?.name || <span className="text-stone-400">Not assigned</span>}</Td>
                <Td className="text-right tabular-nums">{c.learner_count}</Td>
                <Td>{c.academic_year?.name}</Td>
                <Td className="space-x-3 text-right">
                  <button type="button" className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setEditing(c)}>
                    Edit
                  </button>
                  <button type="button" className="text-sm font-medium text-stone-600 hover:underline" onClick={() => setPromoting(c)}>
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
        lookups={lookups.data}
        teachers={teachers}
        onClose={() => setEditing(null)}
        onSaved={(what) => (what === "lookups" ? lookups.reload() : reload())}
      />
      <PromoteModal klass={promoting} classes={sorted} onClose={() => setPromoting(null)} onDone={reload} />
    </div>
  );
}
