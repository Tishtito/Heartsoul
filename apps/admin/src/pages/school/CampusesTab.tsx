import { useEffect, useState, type FormEvent } from "react";
import { Alert, Button, EmptyState, Modal, Spinner, Table, Td, Th, errorMessage, toApiError, useApiData, type ApiError } from "@heartsoul/shared";
import { api } from "../../api";
import { campusBody, campusDraft, emptyCampus, type CampusDraft } from "../../campuses";
import CampusFields from "../../components/CampusFields";
import type { Campus, CampusWithCounts, Lookups, School } from "../../types";

interface CampusFormModalProps {
  open: boolean;
  campus: Campus | null;
  school: School;
  onClose: () => void;
  onSaved: () => void;
}

function CampusFormModal({ open, campus, school, onClose, onSaved }: CampusFormModalProps) {
  const { data: lookups } = useApiData(() => (open ? api.get<Lookups>("/lookups") : null), [open]);
  const [form, setForm] = useState<CampusDraft>(emptyCampus);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const isFirst = !campus && school.campuses.length === 0;

  useEffect(() => {
    if (!open) return;
    setError(null);
    // The first campus takes over the school's classes, so start from the school's curricula.
    setForm(campus ? campusDraft(campus) : { ...emptyCampus, curriculum_ids: isFirst ? school.curricula.map((c) => c.id) : [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, campus]);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (campus) await api.put(`/campuses/${campus.id}`, campusBody(form));
      else await api.post(`/schools/${school.id}/campuses`, campusBody(form));
      onSaved();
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
      title={campus ? `Edit ${campus.name}` : "Add a campus"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="campus-form" loading={busy}>
            Save campus
          </Button>
        </>
      }
    >
      <form id="campus-form" onSubmit={save} className="space-y-4">
        {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
        {isFirst && (school.class_count > 0 || school.teacher_count > 0) && (
          <Alert tone="amber">
            This is the first campus, so all existing classes, teachers and learners of {school.name} will move into it. You can move them to other campuses afterwards.
          </Alert>
        )}
        <CampusFields value={form} onChange={setForm} curricula={lookups?.curricula} error={(f) => error?.field(f)} />
      </form>
    </Modal>
  );
}

/** `onChanged` reloads the school, whose campuses and curricula come from here. */
export default function CampusesTab({ school, onChanged }: { school: School; onChanged: () => void }) {
  const { data: campuses, loading, error, reload } = useApiData(() => api.get<CampusWithCounts[]>(`/schools/${school.id}/campuses`), [school.id]);
  const [editing, setEditing] = useState<Campus | "new" | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const changed = () => {
    setFailed(null);
    reload();
    onChanged();
  };

  const remove = async (c: Campus) => {
    if (!window.confirm(`Delete ${c.name}?`)) return;
    try {
      await api.del(`/campuses/${c.id}`);
      changed();
    } catch (err) {
      setFailed(errorMessage(err, "campus"));
    }
  };

  return (
    <div className="space-y-4">
      {school.can_manage && (
        <div className="flex justify-end">
          <Button onClick={() => setEditing("new")}>Add campus</Button>
        </div>
      )}
      <Alert>{error?.message || failed}</Alert>

      {loading && !campuses ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : campuses?.length === 0 ? (
        <EmptyState title="This school has no campuses">If it runs on more than one site, add each campus here with its own curriculum, classes and teachers.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Campus</Th>
              <Th>Curriculum</Th>
              <Th>Head teacher</Th>
              <Th>Contact</Th>
              <Th className="text-right">Classes</Th>
              <Th className="text-right">Teachers</Th>
              <Th className="text-right">Learners</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {campuses?.map((c) => (
              <tr key={c.id}>
                <Td>
                  <div className="font-medium text-fg">{c.name}</div>
                  <div className="text-xs text-fg-secondary">{c.address}</div>
                </Td>
                <Td>{c.curricula.map((x) => x.name).join(" / ")}</Td>
                <Td>{c.head_teacher || "–"}</Td>
                <Td>
                  <div>{c.email}</div>
                  <div className="text-xs text-fg-secondary">{c.phone}</div>
                </Td>
                <Td className="text-right tabular-nums">{c.class_count}</Td>
                <Td className="text-right tabular-nums">{c.teacher_count}</Td>
                <Td className="text-right tabular-nums">{c.learner_count}</Td>
                <Td className="space-x-3 text-right">
                  {school.can_manage && (
                    <>
                      <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setEditing(c)}>
                        Edit
                      </button>
                      {c.class_count === 0 && c.teacher_count === 0 && (
                        <button type="button" className="text-sm font-medium text-danger-fg hover:underline" onClick={() => remove(c)}>
                          Delete
                        </button>
                      )}
                    </>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <CampusFormModal open={Boolean(editing)} campus={editing === "new" ? null : editing} school={school} onClose={() => setEditing(null)} onSaved={changed} />
    </div>
  );
}
