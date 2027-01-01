import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Alert, Button, Checkbox, Input, Modal, toApiError, useApiData, type ApiError } from "@heartsoul/shared";
import { api } from "../api";
import { campusBody, emptyCampus, type CampusDraft } from "../campuses";
import CampusFields from "./CampusFields";
import type { Lookups, School } from "../types";

interface SchoolForm {
  name: string;
  address: string;
  phone: string;
  email: string;
  head_teacher: string;
  backfill_limit_days: string | number;
  curriculum_ids: number[];
  level_ids: number[];
}

type TextKey = Exclude<keyof SchoolForm, "curriculum_ids" | "level_ids">;
type IdListKey = "curriculum_ids" | "level_ids";

const empty: SchoolForm = {
  name: "",
  address: "",
  phone: "",
  email: "",
  head_teacher: "",
  backfill_limit_days: "",
  curriculum_ids: [],
  level_ids: [],
};

interface SchoolFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (school: School) => void;
  school?: School | null;
}

export default function SchoolFormModal({ open, onClose, onSaved, school }: SchoolFormModalProps) {
  const { data: lookups } = useApiData(() => (open ? api.get<Lookups>("/lookups") : null), [open]);
  const [form, setForm] = useState<SchoolForm>(empty);
  /** New schools only; null = no campuses. Later changes are made in the Campuses tab. */
  const [campuses, setCampuses] = useState<CampusDraft[] | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setLogo(null);
    setCampuses(null);
    setForm(
      school
        ? {
            ...empty,
            ...Object.fromEntries((Object.keys(empty) as TextKey[]).map((k) => [k, school[k as keyof School] ?? empty[k]])),
            backfill_limit_days: school.backfill_limit_days ?? "",
            curriculum_ids: school.curricula.map((c) => c.id),
            level_ids: school.levels.map((l) => l.id),
          }
        : empty,
    );
  }, [open, school]);

  const set = (key: TextKey) => (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });
  const toggle = (key: IdListKey, id: number) =>
    setForm({ ...form, [key]: form[key].includes(id) ? form[key].filter((x) => x !== id) : [...form[key], id] });

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const perCampus = campuses !== null || Boolean(school?.campuses.length);
      const body = {
        ...form,
        curriculum_ids: perCampus ? undefined : form.curriculum_ids,
        campuses: campuses?.map(campusBody),
        backfill_limit_days: form.backfill_limit_days === "" ? null : Number(form.backfill_limit_days),
      };
      const saved = school ? await api.put<School>(`/schools/${school.id}`, body) : await api.post<School>("/schools", body);
      if (logo) {
        const fd = new FormData();
        fd.append("logo", logo);
        await api.post(`/schools/${saved.id}/logo`, fd);
      }
      onSaved?.(saved);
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
          <Input
            className={school ? "sm:col-span-2" : "sm:col-span-3"}
            label="School name"
            required
            value={form.name}
            onChange={set("name")}
            error={fe("name")}
          />
          {/* The code is assigned by the system (HS-0001 ...) and can't be edited. */}
          {school && <Input label="Code" value={school.code} readOnly disabled hint="Assigned automatically" />}
        </div>

        {!school && <Checkbox label="This school has campuses" checked={campuses !== null} onChange={(e) => setCampuses(e.target.checked ? [emptyCampus] : null)} />}

        {school?.campuses.length ? (
          <p className="text-sm text-fg-secondary">
            <span className="font-medium">Curriculum:</span> {school.curricula.map((c) => c.name).join(" / ")}. Set for each campus in the Campuses tab.
          </p>
        ) : campuses ? (
          <div className="space-y-3">
            {campuses.map((c, i) => (
              <div key={i} className="rounded-lg bg-background-secondary p-3">
                <CampusFields
                  value={c}
                  onChange={(next) => setCampuses(campuses.map((x, j) => (j === i ? next : x)))}
                  curricula={lookups?.curricula}
                  error={(f) => fe(`campuses.${i}.${f}`)}
                />
                {campuses.length > 1 && (
                  <button type="button" className="mt-2 text-xs text-danger-fg hover:underline" onClick={() => setCampuses(campuses.filter((_, j) => j !== i))}>
                    Remove campus
                  </button>
                )}
              </div>
            ))}
            <button type="button" className="text-sm font-medium text-primary-text hover:underline" onClick={() => setCampuses([...campuses, emptyCampus])}>
              + Add another campus
            </button>
          </div>
        ) : (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fg-secondary">Curriculum</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {lookups?.curricula.map((c) => (
                <Checkbox key={c.id} label={c.name} checked={form.curriculum_ids.includes(c.id)} onChange={() => toggle("curriculum_ids", c.id)} />
              ))}
            </div>
            {fe("curriculum_ids") && <p className="mt-1 text-xs text-danger-fg">{fe("curriculum_ids")}</p>}
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-fg-secondary">Levels offered</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {lookups?.levels.map((l) => (
              <Checkbox key={l.id} label={l.name} checked={form.level_ids.includes(l.id)} onChange={() => toggle("level_ids", l.id)} />
            ))}
          </div>
          {fe("level_ids") && <p className="mt-1 text-xs text-danger-fg">{fe("level_ids")}</p>}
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
          <label className="mb-1 block text-sm font-medium text-fg-secondary">Logo</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setLogo(e.target.files?.[0] || null)}
            className="block w-full text-sm text-fg-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-text hover:file:bg-primary-soft"
          />
        </div>
      </form>
    </Modal>
  );
}
