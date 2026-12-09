import { createApi } from "@heartsoul/shared";

export const api = createApi({
  baseUrl: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  tokenKey: "heartsoul.portal.token",
});
