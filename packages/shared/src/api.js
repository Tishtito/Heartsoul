/**
 * Small fetch wrapper for the Laravel API.
 * Sends the bearer token, parses JSON and turns Laravel errors into ApiError.
 */

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors; // { field: ["message", ...] } from Laravel validation
  }

  /** First message for a field, e.g. err.field("email"). */
  field(name) {
    return this.errors?.[name]?.[0];
  }
}

export function createApi({ baseUrl, tokenKey }) {
  const getToken = () => {
    try {
      return localStorage.getItem(tokenKey);
    } catch {
      return null;
    }
  };

  const setToken = (token) => {
    try {
      if (token) localStorage.setItem(tokenKey, token);
      else localStorage.removeItem(tokenKey);
    } catch {
      /* storage unavailable: token lives for this page only */
    }
  };

  let onUnauthorized = () => {};

  async function request(method, path, { body, query, raw = false } = {}) {
    const url = new URL(baseUrl.replace(/\/$/, "") + path);
    Object.entries(query || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
    });

    const headers = { Accept: "application/json" };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    let payload;
    if (body instanceof FormData) {
      payload = body;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }

    let res;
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
      let data = {};
      try {
        data = await res.json();
      } catch {
        /* not JSON */
      }
      throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data.errors || {});
    }

    if (raw) return res;
    if (res.status === 204) return null;
    return res.json();
  }

  /** Download a file (CSV export, template) and save it with the server's filename. */
  async function download(path, query, fallbackName = "download.csv") {
    const res = await request("GET", path, { query, raw: true });
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    const name = match ? decodeURIComponent(match[1]) : fallbackName;
    const blob = await res.blob();
    saveBlob(blob, name);
  }

  return {
    get: (path, query) => request("GET", path, { query }),
    post: (path, body) => request("POST", path, { body }),
    put: (path, body) => request("PUT", path, { body }),
    patch: (path, body) => request("PATCH", path, { body }),
    del: (path) => request("DELETE", path),
    download,
    getToken,
    setToken,
    setUnauthorizedHandler: (fn) => {
      onUnauthorized = fn;
    },
  };
}

export function saveBlob(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Build and save a CSV file in the browser (e.g. teacher login details after an import). */
export function downloadCsv(name, rows) {
  const escape = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = "﻿" + rows.map((r) => r.map(escape).join(",")).join("\r\n");
  saveBlob(new Blob([text], { type: "text/csv;charset=utf-8" }), name);
}
