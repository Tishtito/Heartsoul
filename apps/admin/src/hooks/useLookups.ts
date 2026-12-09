import { useApiData } from "@heartsoul/shared";
import { api } from "../api";
import type { Lookups } from "../types";

/** Curricula, levels, grades (preset + this school's custom ones) and academic years. */
export function useLookups(schoolId: number) {
  return useApiData(() => api.get<Lookups>("/lookups", { school_id: schoolId }), [schoolId]);
}
