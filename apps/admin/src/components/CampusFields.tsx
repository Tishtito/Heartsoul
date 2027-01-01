import { Checkbox, Input, type NamedItem } from "@heartsoul/shared";
import type { CampusDraft } from "../campuses";

interface CampusFieldsProps {
  value: CampusDraft;
  onChange: (value: CampusDraft) => void;
  curricula: NamedItem[] | undefined;
  /** Validation message for a field of this campus. */
  error: (field: keyof CampusDraft) => string | undefined;
}

/** Name, curricula and contacts of one campus. Used when adding a school and in the Campuses tab. */
export default function CampusFields({ value, onChange, curricula, error }: CampusFieldsProps) {
  const text = (key: Exclude<keyof CampusDraft, "curriculum_ids">) => ({
    value: value[key],
    onChange: (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value }),
    error: error(key),
  });
  const toggle = (id: number) =>
    onChange({
      ...value,
      curriculum_ids: value.curriculum_ids.includes(id) ? value.curriculum_ids.filter((x) => x !== id) : [...value.curriculum_ids, id],
    });

  return (
    <div className="space-y-3">
      <Input label="Campus name" placeholder="e.g. Karen Campus" required {...text("name")} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-fg-secondary">Curriculum at this campus</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {curricula?.map((c) => (
            <Checkbox key={c.id} label={c.name} checked={value.curriculum_ids.includes(c.id)} onChange={() => toggle(c.id)} />
          ))}
        </div>
        {error("curriculum_ids") && <p className="mt-1 text-xs text-danger-fg">{error("curriculum_ids")}</p>}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Head teacher" {...text("head_teacher")} />
        <Input label="Phone" {...text("phone")} />
        <Input label="Email" type="email" {...text("email")} />
        <Input label="Address" {...text("address")} />
      </div>
    </div>
  );
}
