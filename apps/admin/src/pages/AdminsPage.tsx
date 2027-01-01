import { useEffect, useState, type FormEvent } from "react";
import { Alert, Badge, Button, Checkbox, Input, Modal, PageHeader, Select, Spinner, Table, Td, Th, formatDateTime, toApiError, useApiData, type ApiError } from "@heartsoul/shared";
import { api } from "../api";
import TempPasswordModal from "../components/TempPasswordModal";
import type { Admin, School, TempPasswordInfo } from "../types";

interface AdminForm {
  name?: string;
  email?: string;
  phone?: string | null;
  role?: Admin["role"];
  is_active?: boolean;
  school_ids?: number[];
  campus_ids?: number[];
}

/** Create/update response; `temporary_password` only when a new account was made. */
interface AdminSaved {
  user: Admin;
  temporary_password?: string;
}

interface AdminFormModalProps {
  open: boolean;
  admin: Admin | null;
  schools: School[] | null;
  onClose: () => void;
  onSaved: (res: AdminSaved) => void;
}

function AdminFormModal({ open, admin, schools, onClose, onSaved }: AdminFormModalProps) {
  const [form, setForm] = useState<AdminForm>({});
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      name: admin?.name ?? "",
      email: admin?.email ?? "",
      phone: admin?.phone ?? "",
      role: admin?.role ?? "admin",
      is_active: admin?.is_active ?? true,
      school_ids: admin?.schools?.map((s) => s.id) ?? [],
      campus_ids: admin?.campuses?.map((c) => c.id) ?? [],
    });
  }, [open, admin]);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = admin ? await api.put<AdminSaved>(`/admins/${admin.id}`, form) : await api.post<AdminSaved>("/admins", form);
      onSaved(res);
      onClose();
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (key: "school_ids" | "campus_ids", id: number) => {
    const ids = form[key] ?? [];
    setForm({ ...form, [key]: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  };
  const fe = (n: string) => error?.field(n);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={admin ? `Edit ${admin.name}` : "Add an administrator"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="admin-form" loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <form id="admin-form" onSubmit={save} className="space-y-4">
        {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fe("name")} />
          <Input label="Email" type="email" required value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} error={fe("email")} />
          <Input label="Phone" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={fe("phone")} />
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Admin["role"] })}>
            <option value="admin">Admin (assigned schools or campuses only)</option>
            <option value="super_admin">Super Admin (everything)</option>
          </Select>
        </div>
        {form.role === "admin" && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fg-secondary">Schools this admin manages</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {schools?.map((s) => (
                <div key={s.id}>
                  <Checkbox label={s.campuses.length ? `${s.name} (whole school)` : s.name} checked={form.school_ids?.includes(s.id)} onChange={() => toggle("school_ids", s.id)} />
                  {s.campuses.length > 0 && !form.school_ids?.includes(s.id) && (
                    <div className="mt-2 space-y-2 border-l border-line pl-4">
                      {s.campuses.map((c) => (
                        <Checkbox key={c.id} label={`${c.name} only`} checked={form.campus_ids?.includes(c.id)} onChange={() => toggle("campus_ids", c.id)} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </fieldset>
        )}
        {admin && <Checkbox label="Account active" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />}
      </form>
    </Modal>
  );
}

export default function AdminsPage() {
  const { data: admins, loading, error, reload } = useApiData(() => api.get<Admin[]>("/admins"), []);
  const { data: schools } = useApiData(() => api.get<School[]>("/schools", { include_inactive: 1 }), []);
  const [editing, setEditing] = useState<Admin | "new" | null>(null);
  const [password, setPassword] = useState<TempPasswordInfo | null>(null);

  const onSaved = (res: AdminSaved) => {
    reload();
    if (res?.temporary_password) setPassword({ name: res.user.name, login: res.user.email, password: res.temporary_password });
  };

  const reset = async (a: Admin) => {
    if (!window.confirm(`Reset the password for ${a.name}?`)) return;
    const res = await api.post<{ temporary_password: string }>(`/admins/${a.id}/reset-password`);
    setPassword({ name: a.name, login: a.email, password: res.temporary_password });
  };

  return (
    <>
      <PageHeader title="Administrators" subtitle="Admins only see and manage the schools or campuses assigned to them." actions={<Button onClick={() => setEditing("new")}>Add administrator</Button>} />
      <Alert>{error?.message}</Alert>
      {loading && !admins ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Role</Th>
              <Th>Schools</Th>
              <Th>Last sign-in</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {admins?.map((a) => (
              <tr key={a.id}>
                <Td>
                  <div className="font-medium text-fg">{a.name}</div>
                  <div className="text-xs text-fg-secondary">{a.email}</div>
                </Td>
                <Td>{a.role === "super_admin" ? <Badge tone="brand">Super Admin</Badge> : <Badge>Admin</Badge>}</Td>
                <Td className="whitespace-normal">{a.role === "super_admin" ? "All schools" : [...a.schools.map((s) => s.name), ...a.campuses.map((c) => `${c.school?.name}: ${c.name}`)].join(", ") || "–"}</Td>
                <Td>{a.last_login_at ? formatDateTime(a.last_login_at) : "Never"}</Td>
                <Td>{a.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}</Td>
                <Td className="space-x-3 text-right">
                  <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setEditing(a)}>
                    Edit
                  </button>
                  <button type="button" className="text-sm font-medium text-fg-secondary hover:underline" onClick={() => reset(a)}>
                    Reset password
                  </button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <AdminFormModal open={Boolean(editing)} admin={editing === "new" ? null : editing} schools={schools} onClose={() => setEditing(null)} onSaved={onSaved} />
      <TempPasswordModal info={password} onClose={() => setPassword(null)} />
    </>
  );
}
