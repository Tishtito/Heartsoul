import { useEffect, useState } from "react";
import { Alert, Badge, Button, Checkbox, Input, Modal, PageHeader, Select, Spinner, Table, Td, Th, formatDateTime, useApiData } from "@heartsoul/shared";
import { api } from "../api.js";
import TempPasswordModal from "../components/TempPasswordModal.jsx";

function AdminFormModal({ open, admin, schools, onClose, onSaved }) {
  const [form, setForm] = useState({});
  const [error, setError] = useState(null);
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
    });
  }, [open, admin]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = admin ? await api.put(`/admins/${admin.id}`, form) : await api.post("/admins", form);
      onSaved(res);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const toggleSchool = (id) =>
    setForm({ ...form, school_ids: form.school_ids.includes(id) ? form.school_ids.filter((x) => x !== id) : [...form.school_ids, id] });
  const fe = (n) => error?.field?.(n);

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
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="admin">Admin (assigned schools only)</option>
            <option value="super_admin">Super Admin (everything)</option>
          </Select>
        </div>
        {form.role === "admin" && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-700">Schools this admin manages</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {schools?.map((s) => (
                <Checkbox key={s.id} label={s.name} checked={form.school_ids?.includes(s.id)} onChange={() => toggleSchool(s.id)} />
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
  const { data: admins, loading, error, reload } = useApiData(() => api.get("/admins"), []);
  const { data: schools } = useApiData(() => api.get("/schools", { include_inactive: 1 }), []);
  const [editing, setEditing] = useState(null);
  const [password, setPassword] = useState(null);

  const onSaved = (res) => {
    reload();
    if (res?.temporary_password) setPassword({ name: res.user.name, login: res.user.email, password: res.temporary_password });
  };

  const reset = async (a) => {
    if (!window.confirm(`Reset the password for ${a.name}?`)) return;
    const res = await api.post(`/admins/${a.id}/reset-password`);
    setPassword({ name: a.name, login: a.email, password: res.temporary_password });
  };

  return (
    <>
      <PageHeader title="Administrators" subtitle="Admins only see and manage the schools assigned to them." actions={<Button onClick={() => setEditing("new")}>Add administrator</Button>} />
      <Alert>{error?.message}</Alert>
      {loading && !admins ? (
        <div className="flex justify-center py-10 text-brand-600">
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
          <tbody className="divide-y divide-stone-100">
            {admins?.map((a) => (
              <tr key={a.id}>
                <Td>
                  <div className="font-medium text-stone-900">{a.name}</div>
                  <div className="text-xs text-stone-500">{a.email}</div>
                </Td>
                <Td>{a.role === "super_admin" ? <Badge tone="brand">Super Admin</Badge> : <Badge>Admin</Badge>}</Td>
                <Td className="whitespace-normal">{a.role === "super_admin" ? "All schools" : a.schools.map((s) => s.name).join(", ") || "–"}</Td>
                <Td>{a.last_login_at ? formatDateTime(a.last_login_at) : "Never"}</Td>
                <Td>{a.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}</Td>
                <Td className="space-x-3 text-right">
                  <button type="button" className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setEditing(a)}>
                    Edit
                  </button>
                  <button type="button" className="text-sm font-medium text-stone-600 hover:underline" onClick={() => reset(a)}>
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
