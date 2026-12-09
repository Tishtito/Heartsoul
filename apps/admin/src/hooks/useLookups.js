import { useApiData } from "@heartsoul/shared";
import { api } from "../api.js";

/** Curricula, levels, grades (preset + this school's custom ones) and academic years. */
export function useLookups(schoolId) {
  return useApiData(() => api.get("/lookups", { school_id: schoolId }), [schoolId]);
}
