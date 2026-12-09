import { useEffect, useState } from "react";
import { Alert, Button, Checkbox, Input, Modal, useApiData } from "@heartsoul/shared";
import { api } from "../api.js";

const empty = {
  name: "",
  code: "",
  address: "",
  phone: "",
  email: "",
  head_teacher: "",
  backfill_limit_days: "",
  curriculum_ids: [],
  level_ids: [],
};

export default function SchoolFormModal({ open, onClose, onSaved, school }) {
  const { data: lookups } = useApiData(() => (open ? api.get("/lookups") : null), [open]);
  const [form, setForm] = useState(empty);
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setLogo(null);
    setForm(
      school
        ? {
            ...empty,
            ...Object.fromEntries(Object.keys(empty).map((k) => [k, school[k] ?? empty[k]])),
            backfill_limit_days: school.backfill_limit_days ?? "",
            curriculum_ids: school.curricula.map((c) => c.id),
            level_ids: school.levels.map((l) => l.id),
          }
        : empty,
    );
  }, [open, school]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const toggle = (key, id) =>
    setForm({ ...form, [key]: form[key].includes(id) ? form[key].filter((x) => x !== id) : [...form[key], id] });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = { ...form, backfill_limit_days: form.backfill_limit_days === "" ? null : Number(form.backfill_limit_days) };
      const saved = school ? await api.put(`/schools/${school.id}`, body) : await api.post("/schools", body);
      if (logo) {
        const fd = new FormData();
        fd.append("logo", logo);
        await api.post(`/schools/${saved.id}/logo`, fd);
      }
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fe = (name) => error?.field?.(name);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={school ? `Edit ${school.name}` : "Add a school"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="school-form" loading={busy}>
            Save school
          </Button>
        </>
      }
    >
      <form id="school-form" onSubmit={save} className="space-y-4">
        {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-3">
          <Input className="sm:col-span-2" label="School name" required value={form.name} onChange={set("name")} error={fe("name")} />
          <Input label="Code" required value={form.code} onChange={set("code")} error={fe("code")} hint="Short unique code, e.g. SCH-A" />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-stone-700">Curriculum</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {lookups?.curricula.map((c) => (
              <Checkbox key={c.id} label={c.name} checked={form.curriculum_ids.includes(c.id)} onChange={() => toggle("curriculum_ids", c.id)} />
            ))}
          </div>
          {fe("curriculum_ids") && <p className="mt-1 text-xs text-red-600">{fe("curriculum_ids")}</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-stone-700">Levels offered</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {lookups?.levels.map((l) => (
              <Checkbox key={l.id} label={l.name} checked={form.level_ids.includes(l.id)} onChange={() => toggle("level_ids", l.id)} />
            ))}
          </div>
          {fe("level_ids") && <p className="mt-1 text-xs text-red-600">{fe("level_ids")}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Head teacher" value={form.head_teacher} onChange={set("head_teacher")} />
          <Input label="Phone" value={form.phone} onChange={set("phone")} error={fe("phone")} />
          <Input label="Email" type="email" value={form.email} onChange={set("email")} error={fe("email")} />
          <Input label="Address" value={form.address} onChange={set("address")} />
        </div>

        <Input
          label="Back-fill limit (days)"
          type="number"
          min="0"
          value={form.backfill_limit_days}
          onChange={set("backfill_limit_days")}
          error={fe("backfill_limit_days")}
          hint="How many days back a teacher may fill in a missed register. Leave empty for no limit."
        />

        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">Logo</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setLogo(e.target.files?.[0] || null)}
            className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
          />
        </div>
      </form>
    </Modal>
  );
}
