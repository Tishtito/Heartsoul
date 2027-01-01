import type { Campus, School, SchoolClass } from "./types";

/** "Grade 1 Blue", or "Grade 1 Blue · Karen Campus" when the user sees several campuses and the name alone is ambiguous. */
export function classLabel(c: SchoolClass, school: Pick<School, "campuses">): string {
  return school.campuses.length > 1 && c.campus ? `${c.name} · ${c.campus.name}` : c.name;
}

export const atCampus = (campusId: number | null) => (x: { campus_id: number | null }) => !campusId || x.campus_id === campusId;

/** The editable part of a campus, as the forms hold it. */
export interface CampusDraft {
  name: string;
  curriculum_ids: number[];
  head_teacher: string;
  phone: string;
  email: string;
  address: string;
}

export const emptyCampus: CampusDraft = { name: "", curriculum_ids: [], head_teacher: "", phone: "", email: "", address: "" };

export const campusDraft = (c: Campus): CampusDraft => ({
  name: c.name,
  curriculum_ids: c.curricula.map((x) => x.id),
  head_teacher: c.head_teacher ?? "",
  phone: c.phone ?? "",
  email: c.email ?? "",
  address: c.address ?? "",
});

export const campusBody = (d: CampusDraft) => ({
  ...d,
  head_teacher: d.head_teacher || null,
  phone: d.phone || null,
  email: d.email || null,
  address: d.address || null,
});
