/**
 * Small fetch wrapper for the Laravel API.
 * Sends the bearer token, parses JSON and turns Laravel errors into ApiError.
 */

/** Laravel validation errors: { field: ["message", ...] }. */
export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  errors: FieldErrors;

  constructor(message: string, status: number, errors: FieldErrors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }

  /** First message for a field, e.g. err.field("email"). */
  field(name: string): string | undefined {
    return this.errors?.[name]?.[0];
  }
}

/** Any thrown value as an ApiError, so forms can always call `error.field(...)`. */
export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  return new ApiError(err instanceof Error ? err.message : "Something went wrong. Please try again.", 0);
}

/**
 * Message to show for a failed request: the first validation message for one of `fields`,
 * otherwise the error's own message.
 */
export function errorMessage(err: unknown, ...fields: string[]): string {
  if (err instanceof ApiError) {
    for (const f of fields) {
      const message = err.field(f);
      if (message) return message;
    }
  }
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

export interface ApiOptions {
  baseUrl: string;
  tokenKey: string;
}

interface RequestOptions {
  body?: unknown;
  query?: Query;
  raw?: boolean;
}

export function createApi({ baseUrl, tokenKey }: ApiOptions) {
  const getToken = (): string | null => {
    try {
      return localStorage.getItem(tokenKey);
    } catch {
      return null;
    }
  };

  const setToken = (token: string | null): void => {
    try {
      if (token) localStorage.setItem(tokenKey, token);
      else localStorage.removeItem(tokenKey);
    } catch {
      /* storage unavailable: token lives for this page only */
    }
  };

  let onUnauthorized: () => void = () => {};

  async function send(method: string, path: string, { body, query }: RequestOptions = {}): Promise<Response> {
    const url = new URL(baseUrl.replace(/\/$/, "") + path);
    Object.entries(query || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    });

    const headers: Record<string, string> = { Accept: "application/json" };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    let payload: BodyInit | undefined;
    if (body instanceof FormData) {
      payload = body;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }

    let res: Response;
    try {
      res = await fetch(url, { method, headers, body: payload });
    } catch {
      throw new ApiError("Could not reach the server. Check your internet connection and try again.", 0);
    }

    if (res.status === 401) {
      setToken(null);
      onUnauthorized();
    }

    if (!res.ok) {
      let data: { message?: string; errors?: FieldErrors } = {};
      try {
        data = await res.json();
      } catch {
        /* not JSON */
      }
      throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data.errors || {});
    }

    return res;
  }

  // The default `any` keeps untyped call sites working; pass a type, e.g. api.get<School[]>("/schools").
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function request<T = any>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const res = await send(method, path, options);
    if (res.status === 204) return null as T;
    return (await res.json()) as T;
  }

  /** Download a file (CSV export, template) and save it with the server's filename. */
  async function download(path: string, query?: Query, fallbackName = "download.csv"): Promise<void> {
    const res = await send("GET", path, { query });
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    const name = match ? decodeURIComponent(match[1]) : fallbackName;
    const blob = await res.blob();
    saveBlob(blob, name);
  }

  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    get: <T = any>(path: string, query?: Query) => request<T>("GET", path, { query }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    post: <T = any>(path: string, body?: unknown) => request<T>("POST", path, { body }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    put: <T = any>(path: string, body?: unknown) => request<T>("PUT", path, { body }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    patch: <T = any>(path: string, body?: unknown) => request<T>("PATCH", path, { body }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    del: <T = any>(path: string) => request<T>("DELETE", path),
    download,
    getToken,
    setToken,
    setUnauthorizedHandler: (fn: () => void) => {
      onUnauthorized = fn;
    },
  };
}

export type Api = ReturnType<typeof createApi>;

export function saveBlob(blob: Blob, name: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export type CsvCell = string | number | boolean | null | undefined;

/** Build and save a CSV file in the browser (e.g. teacher login details after an import). */
export function downloadCsv(name: string, rows: CsvCell[][]): void {
  const escape = (v: CsvCell) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = "﻿" + rows.map((r) => r.map(escape).join(",")).join("\r\n");
  saveBlob(new Blob([text], { type: "text/csv;charset=utf-8" }), name);
}
