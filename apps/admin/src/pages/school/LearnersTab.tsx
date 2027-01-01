import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  RateText,
  Select,
  Spinner,
  Table,
  Td,
  Th,
  errorMessage,
  formatDate,
  toApiError,
  today,
  useApiData,
  useDebounced,
  type ApiError,
} from "@heartsoul/shared";
import { api } from "../../api";
import { atCampus, classLabel } from "../../campuses";
import type { Learner, LearnerDetail, LearnerStatus, Paginated, School, SchoolClass } from "../../types";

interface GuardianForm {
  name: string;
  phone: string;
  email: string;
  relationship: string;
  is_primary: boolean;
}

interface LearnerForm {
  admission_no: string;
  first_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  school_class_id: string | number;
  guardians: GuardianForm[];
}

type LearnerTextKey = Exclude<keyof LearnerForm, "guardians">;
type SelectOrInput = ChangeEvent<HTMLInputElement | HTMLSelectElement>;

interface LearnerFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  school: School;
  /** Campus picked on the page: a new learner joins a class there. */
  campusId: number | null;
  learner: Learner | null;
  classes: SchoolClass[] | null;
}

const emptyGuardian: GuardianForm = { name: "", phone: "", email: "", relationship: "", is_primary: true };

function LearnerFormModal({ open, onClose, onSaved, school, campusId, learner, classes }: LearnerFormModalProps) {
  const [form, setForm] = useState<LearnerForm | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      admission_no: learner?.admission_no ?? "",
      first_name: learner?.first_name ?? "",
      last_name: learner?.last_name ?? "",
      gender: learner?.gender ?? "",
      date_of_birth: learner?.date_of_birth ?? "",
      school_class_id: learner?.school_class_id ?? "",
      guardians: learner?.guardians?.length
        ? learner.guardians.map((g) => ({
            name: g.name,
            phone: g.phone,
            email: g.email ?? "",
            relationship: g.pivot?.relationship ?? "",
            is_primary: Boolean(g.pivot?.is_primary),
          }))
        : [{ ...emptyGuardian }],
    });
  }, [open, learner]);

  if (!form) return null;

  const set = (key: LearnerTextKey) => (e: SelectOrInput) => setForm({ ...form, [key]: e.target.value });
  const setGuardian = <K extends keyof GuardianForm>(i: number, key: K, value: GuardianForm[K]) =>
    setForm({ ...form, guardians: form.guardians.map((g, j) => (j === i ? { ...g, [key]: value } : key === "is_primary" && value ? { ...g, is_primary: false } : g)) });

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...form,
      gender: form.gender || null,
      date_of_birth: form.date_of_birth || null,
      school_class_id: Number(form.school_class_id),
      guardians: form.guardians.map((g) => ({ ...g, email: g.email || null, relationship: g.relationship || null })),
    };
    try {
      if (learner) await api.put(`/learners/${learner.id}`, body);
      else await api.post(`/schools/${school.id}/learners`, body);
      onSaved();
      onClose();
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const fe = (name: string) => error?.field(name);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={learner ? `Edit ${learner.full_name}` : "Add a learner"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="learner-form" loading={busy}>
            Save learner
          </Button>
        </>
      }
    >
      <form id="learner-form" onSubmit={save} className="space-y-5">
        {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="First name" required value={form.first_name} onChange={set("first_name")} error={fe("first_name")} />
          <Input label="Last name" required value={form.last_name} onChange={set("last_name")} error={fe("last_name")} />
          <Input label="Admission no" required value={form.admission_no} onChange={set("admission_no")} error={fe("admission_no")} />
          <Select label="Class (PP1 / PP2 / Grade)" required value={form.school_class_id} onChange={set("school_class_id")} error={fe("school_class_id")}>
            <option value="">Choose a class</option>
            {classes?.filter(atCampus(learner ? null : campusId)).map((c) => (
              <option key={c.id} value={c.id}>
                {classLabel(c, school)}
              </option>
            ))}
          </Select>
          <Select label="Gender" value={form.gender} onChange={set("gender")}>
            <option value="">–</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </Select>
          <Input label="Date of birth" type="date" max={today()} value={form.date_of_birth} onChange={set("date_of_birth")} error={fe("date_of_birth")} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-fg">Parents / guardians</h3>
            {form.guardians.length < 2 && (
              <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setForm({ ...form, guardians: [...form.guardians, { ...emptyGuardian, is_primary: false }] })}>
                + Add second guardian
              </button>
            )}
          </div>
          <div className="space-y-3">
            {form.guardians.map((g, i) => (
              <div key={i} className="rounded-lg bg-background-secondary p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Name" required value={g.name} onChange={(e) => setGuardian(i, "name", e.target.value)} error={fe(`guardians.${i}.name`)} />
                  <Input label="Relationship" placeholder="Mother, Father, Guardian…" value={g.relationship} onChange={(e) => setGuardian(i, "relationship", e.target.value)} />
                  <Input label="Phone (contact)" required value={g.phone} onChange={(e) => setGuardian(i, "phone", e.target.value)} error={fe(`guardians.${i}.phone`)} />
                  <Input label="Email" type="email" value={g.email} onChange={(e) => setGuardian(i, "email", e.target.value)} error={fe(`guardians.${i}.email`)} />
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <Checkbox label="Primary contact" checked={g.is_primary} onChange={(e) => setGuardian(i, "is_primary", e.target.checked)} />
                  {i > 0 && (
                    <button type="button" className="text-xs text-danger-fg hover:underline" onClick={() => setForm({ ...form, guardians: form.guardians.filter((_, j) => j !== i) })}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}

interface LearnerDetailModalProps {
  school: School;
  learnerId: number | null;
  classes: SchoolClass[] | null;
  onClose: () => void;
  onEdit: (learner: Learner) => void;
  onChanged: () => void;
}

interface MoveForm {
  school_class_id?: string;
  left_date?: string;
  left_reason?: string;
  status?: string;
}

function LearnerDetailModal({ school, learnerId, classes, onClose, onEdit, onChanged }: LearnerDetailModalProps) {
  const { data, loading, reload } = useApiData(() => (learnerId ? api.get<LearnerDetail>(`/learners/${learnerId}`) : null), [learnerId]);
  const [action, setAction] = useState<"transfer" | "left" | null>(null);
  const [form, setForm] = useState<MoveForm>({});
  const [error, setError] = useState<string | null>(null);

  if (!learnerId) return null;
  const l = data?.learner;
  const att = data?.attendance;

  const submit = async () => {
    if (!l) return;
    setError(null);
    try {
      if (action === "transfer") await api.post(`/learners/${l.id}/transfer`, { school_class_id: Number(form.school_class_id) });
      else await api.post(`/learners/${l.id}/left`, { left_date: form.left_date || today(), left_reason: form.left_reason || null, status: form.status || "left" });
      setAction(null);
      reload();
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal open onClose={onClose} size="lg" title={l ? l.full_name : "Learner"}>
      {loading && !l ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : (
        l && (
          <div className="space-y-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-fg-secondary">Admission no</dt>
                <dd className="font-medium">{l.admission_no}</dd>
              </div>
              <div>
                <dt className="text-fg-secondary">Class</dt>
                <dd className="font-medium">{l.school_class?.name || "–"}</dd>
              </div>
              {l.school_class?.campus && (
                <div>
                  <dt className="text-fg-secondary">Campus</dt>
                  <dd className="font-medium">{l.school_class.campus.name}</dd>
                </div>
              )}
              <div>
                <dt className="text-fg-secondary">Status</dt>
                <dd>
                  <Badge tone={l.status === "active" ? "green" : "gray"}>{l.status}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-fg-secondary">Date of birth</dt>
                <dd className="font-medium">{formatDate(l.date_of_birth) || "–"}</dd>
              </div>
              <div>
                <dt className="text-fg-secondary">Gender</dt>
                <dd className="font-medium capitalize">{l.gender || "–"}</dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Parents / guardians</h3>
              <ul className="space-y-2">
                {l.guardians.map((g) => (
                  <li key={g.id} className="flex items-center justify-between rounded-lg bg-background-secondary px-3 py-2 text-sm">
                    <span>
                      <span className="font-medium">{g.name}</span>
                      {g.pivot?.relationship && <span className="text-fg-secondary"> · {g.pivot.relationship}</span>}
                      {g.pivot?.is_primary ? <Badge tone="brand" className="ml-2">Primary</Badge> : null}
                    </span>
                    <a href={`tel:+${g.phone}`} className="font-medium text-primary-text hover:underline">
                      +{g.phone}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {att && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">
                  This month: <RateText rate={att.rate} />
                  <span className="ml-2 font-normal text-fg-secondary">
                    {att.present} present · {att.absent} absent · {att.excused} excused
                  </span>
                </h3>
                <div className="flex flex-wrap gap-1">
                  {[...att.entries].reverse().map((e) => (
                    <span
                      key={e.date}
                      title={`${formatDate(e.date)}${e.reason ? ` · ${e.reason}` : ""}`}
                      className={`flex h-7 w-7 items-center justify-center rounded text-xs font-semibold text-white ${
                        e.status === "present" ? "bg-present" : e.status === "absent" ? "bg-absent" : "bg-excused"
                      }`}
                    >
                      {e.status[0].toUpperCase()}
                    </span>
                  ))}
                  {att.entries.length === 0 && <p className="text-sm text-fg-secondary">No registers recorded yet this month.</p>}
                </div>
              </div>
            )}

            {action ? (
              <div className="rounded-lg ring-1 ring-line p-4">
                {error && <Alert className="mb-3">{error}</Alert>}
                {action === "transfer" ? (
                  <Select label="Move to class" value={form.school_class_id || ""} onChange={(e) => setForm({ ...form, school_class_id: e.target.value })}>
                    <option value="">Choose a class</option>
                    {classes?.filter((c) => c.id !== l.school_class_id).map((c) => (
                      <option key={c.id} value={c.id}>
                        {classLabel(c, school)}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Select label="Reason" value={form.status || "left"} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="left">Left the school</option>
                      <option value="transferred">Transferred to another school</option>
                    </Select>
                    <Input label="Date" type="date" value={form.left_date || today()} onChange={(e) => setForm({ ...form, left_date: e.target.value })} />
                    <Input label="Note" value={form.left_reason || ""} onChange={(e) => setForm({ ...form, left_reason: e.target.value })} />
                  </div>
                )}
                <div className="mt-3 flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setAction(null)}>
                    Cancel
                  </Button>
                  <Button onClick={submit} variant={action === "left" ? "danger" : "primary"}>
                    Confirm
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                <Button variant="secondary" onClick={() => onEdit(l)}>
                  Edit details
                </Button>
                <Button variant="secondary" onClick={() => { setForm({}); setAction("transfer"); }}>
                  Change class
                </Button>
                {l.status === "active" && (
                  <Button variant="secondary" onClick={() => { setForm({}); setAction("left"); }}>
                    Mark as left
                  </Button>
                )}
              </div>
            )}
          </div>
        )
      )}
    </Modal>
  );
}

interface Filters {
  search: string;
  class_id: string;
  status: LearnerStatus;
  page: number;
}

export default function LearnersTab({ school, campusId }: { school: School; campusId: number | null }) {
  const [filters, setFilters] = useState<Filters>({ search: "", class_id: "", status: "active", page: 1 });
  const search = useDebounced(filters.search);
  const { data: classes } = useApiData(() => api.get<SchoolClass[]>(`/schools/${school.id}/classes`), [school.id]);
  const { data, loading, error, reload } = useApiData(
    () => api.get<Paginated<Learner>>(`/schools/${school.id}/learners`, { search, campus_id: campusId, class_id: filters.class_id, status: filters.status, page: filters.page }),
    [school.id, campusId, search, filters.class_id, filters.status, filters.page],
  );
  const [editing, setEditing] = useState<Learner | "new" | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);

  const setFilter = (key: "search" | "class_id" | "status") => (e: SelectOrInput) => setFilters({ ...filters, [key]: e.target.value, page: 1 });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Input className="w-full sm:w-72" placeholder="Search name, adm no, parent phone…" value={filters.search} onChange={setFilter("search")} />
        <Select value={filters.class_id} onChange={setFilter("class_id")} className="w-44">
          <option value="">All classes</option>
          {classes?.filter(atCampus(campusId)).map((c) => (
            <option key={c.id} value={c.id}>
              {classLabel(c, school)}
            </option>
          ))}
        </Select>
        <Select value={filters.status} onChange={setFilter("status")} className="w-36">
          <option value="active">Active</option>
          <option value="left">Left</option>
          <option value="transferred">Transferred</option>
        </Select>
        <Button className="ml-auto" onClick={() => setEditing("new")} disabled={!classes?.length}>
          Add learner
        </Button>
      </div>
      {classes?.length === 0 && <Alert tone="amber">Create a class first, then add learners to it.</Alert>}
      <Alert>{error?.message}</Alert>

      {loading && !data ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : data?.data.length === 0 ? (
        <EmptyState title="No learners found">Add learners one by one, or upload a class list in Bulk upload.</EmptyState>
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Adm no</Th>
                <Th>Class</Th>
                {school.campuses.length > 0 && <Th>Campus</Th>}
                <Th>Parent / guardian</Th>
                <Th>Contact</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.data.map((l) => {
                const g = [...l.guardians].sort((a, b) => Number(b.pivot?.is_primary) - Number(a.pivot?.is_primary))[0];
                return (
                  <tr key={l.id} className="cursor-pointer hover:bg-surface-hover" onClick={() => setViewing(l.id)}>
                    <Td className="font-medium text-fg">{l.full_name}</Td>
                    <Td>{l.admission_no}</Td>
                    <Td>{l.school_class?.name}</Td>
                    {school.campuses.length > 0 && <Td>{l.school_class?.campus?.name}</Td>}
                    <Td>{g ? `${g.name}${g.pivot?.relationship ? ` (${g.pivot.relationship})` : ""}` : "–"}</Td>
                    <Td>{g ? `+${g.phone}` : "–"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {data && data.last_page > 1 && (
            <div className="flex items-center justify-between text-sm text-fg-secondary">
              <span>
                {data.from}–{data.to} of {data.total}
              </span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={data.current_page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>
                  Previous
                </Button>
                <Button variant="secondary" size="sm" disabled={data.current_page >= data.last_page} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <LearnerFormModal
        open={Boolean(editing)}
        campusId={campusId}
        learner={editing === "new" ? null : editing}
        school={school}
        classes={classes}
        onClose={() => setEditing(null)}
        onSaved={reload}
      />
      <LearnerDetailModal
        school={school}
        learnerId={viewing}
        classes={classes}
        onClose={() => setViewing(null)}
        onChanged={reload}
        onEdit={(l) => {
          setViewing(null);
          setEditing(l);
        }}
      />
    </div>
  );
}
