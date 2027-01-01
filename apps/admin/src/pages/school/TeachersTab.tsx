import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Alert, Badge, Button, Checkbox, EmptyState, Input, Modal, Select, Spinner, Table, Td, Th, toApiError, useApiData, useDebounced, type ApiError } from "@heartsoul/shared";
import { api } from "../../api";
import TempPasswordModal from "../../components/TempPasswordModal";
import type { School, SchoolClass, Teacher, TempPasswordInfo } from "../../types";

/** Create/update response; `temporary_password` only when a new account was made. */
interface TeacherSaved {
  teacher: Teacher;
  temporary_password?: string;
}

interface TeacherForm {
  campus_id?: string | number;
  name?: string;
  email?: string | null;
  phone?: string | null;
  staff_no?: string;
  gender?: string | null;
  class_id?: string;
  is_active?: boolean;
}

interface TeacherFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (res: TeacherSaved) => void;
  school: School;
  /** Campus picked on the page, used for a new teacher. */
  campusId: number | null;
  teacher: Teacher | null;
  classes: SchoolClass[] | null;
}

function TeacherFormModal({ open, onClose, onSaved, school, campusId, teacher, classes }: TeacherFormModalProps) {
  const [form, setForm] = useState<TeacherForm>({});
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      campus_id: teacher?.campus_id ?? campusId ?? "",
      name: teacher?.user.name ?? "",
      email: teacher?.user.email ?? "",
      phone: teacher?.user.phone ?? "",
      staff_no: teacher?.staff_no ?? "",
      gender: teacher?.gender ?? "",
      class_id: "",
      is_active: teacher?.user.is_active ?? true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, teacher]);

  const set = (key: keyof TeacherForm) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...form,
      campus_id: school.campuses.length ? Number(form.campus_id) : undefined,
      email: form.email || null,
      phone: form.phone || null,
      gender: form.gender || null,
      class_id: form.class_id ? Number(form.class_id) : null,
    };
    try {
      const res = teacher ? await api.put<TeacherSaved>(`/teachers/${teacher.id}`, body) : await api.post<TeacherSaved>(`/schools/${school.id}/teachers`, body);
      onSaved(res);
      onClose();
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const hasCampuses = school.campuses.length > 0;
  const campusClasses = hasCampuses ? classes?.filter((c) => c.campus_id === Number(form.campus_id)) : classes;
  const fe = (name: string) => error?.field(name);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={teacher ? `Edit ${teacher.user.name}` : "Add a teacher"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="teacher-form" loading={busy}>
            Save teacher
          </Button>
        </>
      }
    >
      <form id="teacher-form" onSubmit={save} className="space-y-4">
        {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          {hasCampuses && (
            <Select
              className="sm:col-span-2"
              label="Campus"
              required
              value={form.campus_id || ""}
              onChange={(e) => setForm({ ...form, campus_id: e.target.value, class_id: "" })}
              error={fe("campus_id")}
            >
              <option value="">Choose a campus</option>
              {school.campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          <Input label="Full name" required value={form.name || ""} onChange={set("name")} error={fe("name")} />
          <Input label="Staff number" required value={form.staff_no || ""} onChange={set("staff_no")} error={fe("staff_no")} />
          <Input label="Email" type="email" value={form.email || ""} onChange={set("email")} error={fe("email")} />
          <Input label="Phone" value={form.phone || ""} onChange={set("phone")} error={fe("phone")} hint="Email or phone is needed to sign in." />
          <Select label="Gender" value={form.gender || ""} onChange={set("gender")}>
            <option value="">–</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </Select>
          {!teacher && (
            <Select label="Class teacher of" value={form.class_id || ""} onChange={set("class_id")} error={fe("class_id")}>
              <option value="">No class yet</option>
              {campusClasses?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.class_teacher ? ` (now ${c.class_teacher.user.name})` : ""}
                </option>
              ))}
            </Select>
          )}
        </div>
        {teacher && (
          <Checkbox label="Account active (can sign in)" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
        )}
      </form>
    </Modal>
  );
}

export default function TeachersTab({ school, campusId }: { school: School; campusId: number | null }) {
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const { data: teachers, loading, error, reload } = useApiData(() => api.get<Teacher[]>(`/schools/${school.id}/teachers`, { search: q, campus_id: campusId }), [school.id, q, campusId]);
  const { data: classes } = useApiData(() => api.get<SchoolClass[]>(`/schools/${school.id}/classes`), [school.id]);
  const [editing, setEditing] = useState<Teacher | "new" | null>(null);
  const [password, setPassword] = useState<TempPasswordInfo | null>(null);

  const onSaved = (res: TeacherSaved) => {
    reload();
    if (res?.temporary_password) {
      const u = res.teacher.user;
      setPassword({ name: u.name, login: u.email || u.phone, password: res.temporary_password });
    }
  };

  const resetPassword = async (t: Teacher) => {
    if (!window.confirm(`Reset the password for ${t.user.name}? They will be signed out and given a new temporary password.`)) return;
    const res = await api.post<{ temporary_password: string }>(`/teachers/${t.id}/reset-password`);
    setPassword({ name: t.user.name, login: t.user.email || t.user.phone, password: res.temporary_password });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <Input className="w-full sm:w-72" placeholder="Search name, staff no, phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button onClick={() => setEditing("new")}>Add teacher</Button>
      </div>
      <Alert>{error?.message}</Alert>

      {loading && !teachers ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : teachers?.length === 0 ? (
        <EmptyState title={q ? "No teachers match your search" : "No teachers yet"}>Add teachers one by one, or upload many at once in Bulk upload.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              {school.campuses.length > 0 && <Th>Campus</Th>}
              <Th>Staff no</Th>
              <Th>Contact</Th>
              <Th>Class teacher of</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {teachers?.map((t) => (
              <tr key={t.id}>
                <Td className="font-medium text-fg">{t.user.name}</Td>
                {school.campuses.length > 0 && <Td>{t.campus?.name}</Td>}
                <Td>{t.staff_no}</Td>
                <Td>
                  <div>{t.user.email}</div>
                  <div className="text-xs text-fg-secondary">{t.user.phone}</div>
                </Td>
                <Td>{t.classes.map((c) => c.name).join(", ") || <span className="text-fg-muted">–</span>}</Td>
                <Td>{t.user.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}</Td>
                <Td className="space-x-3 text-right">
                  <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setEditing(t)}>
                    Edit
                  </button>
                  <button type="button" className="text-sm font-medium text-fg-secondary hover:underline" onClick={() => resetPassword(t)}>
                    Reset password
                  </button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <TeacherFormModal
        open={Boolean(editing)}
        teacher={editing === "new" ? null : editing}
        school={school}
        campusId={campusId}
        classes={classes}
        onClose={() => setEditing(null)}
        onSaved={onSaved}
      />
      <TempPasswordModal info={password} onClose={() => setPassword(null)} />
    </div>
  );
}
