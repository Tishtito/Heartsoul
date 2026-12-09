import { useRef, useState } from "react";
import { Alert, Button, Card, Table, Td, Th, downloadCsv, formatDateTime, useApiData } from "@heartsoul/shared";
import { api } from "../../api.js";

const TYPES = {
  learners: {
    label: "Learners",
    help: "One row per learner with their class (grade + stream) and one parent or guardian. Re-uploading an admission number updates that learner.",
  },
  teachers: {
    label: "Class teachers",
    help: "One row per teacher. Fill in grade and stream to make them class teacher of that class. New teachers get a temporary password.",
  },
};

export default function ImportTab({ school }) {
  const [type, setType] = useState("learners");
  const [file, setFile] = useState(null);
  const [check, setCheck] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const history = useApiData(() => api.get(`/schools/${school.id}/imports`), [school.id]);

  const reset = (nextType = type) => {
    setType(nextType);
    setFile(null);
    setCheck(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const send = async (dryRun) => {
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    if (dryRun) fd.append("dry_run", "1");
    try {
      const res = await api.post(`/schools/${school.id}/imports/${type}`, fd);
      if (dryRun) setCheck(res);
      else {
        setResult(res);
        setCheck(null);
        history.reload();
      }
    } catch (err) {
      setError(err.field?.("file") || err.message);
    } finally {
      setBusy(false);
    }
  };

  const errors = (result || check)?.errors || [];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="p-5">
          <div className="mb-4 inline-flex rounded-lg bg-stone-100 p-1">
            {Object.entries(TYPES).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => reset(key)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium ${type === key ? "bg-white shadow-sm text-stone-900" : "text-stone-600"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <ol className="space-y-5 text-sm">
            <li>
              <p className="font-medium text-stone-900">1. Download the template</p>
              <p className="mb-2 text-stone-500">{TYPES[type].help}</p>
              <Button variant="secondary" size="sm" onClick={() => api.download(`/imports/templates/${type}`, {}, `${type}-template.csv`)}>
                Download {TYPES[type].label.toLowerCase()} template
              </Button>
            </li>
            <li>
              <p className="font-medium text-stone-900">2. Fill it in and save as CSV</p>
              <p className="text-stone-500">In Excel choose File → Save As → “CSV UTF-8”. Classes must already exist in the Classes tab.</p>
            </li>
            <li>
              <p className="mb-2 font-medium text-stone-900">3. Upload and check</p>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setCheck(null);
                  setResult(null);
                }}
                className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
              />
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" disabled={!file} loading={busy && !check} onClick={() => send(true)}>
                  Check file
                </Button>
                {check && check.valid_rows > 0 && (
                  <Button loading={busy} onClick={() => send(false)}>
                    Import {check.valid_rows} valid row{check.valid_rows === 1 ? "" : "s"}
                  </Button>
                )}
              </div>
            </li>
          </ol>
        </Card>

        <Alert>{error}</Alert>

        {check && (
          <Alert tone={check.failed_rows ? "amber" : "green"}>
            {check.total_rows} rows checked: {check.valid_rows} ready to import, {check.failed_rows} with problems.
            {check.failed_rows > 0 && " Fix them in your file and check again, or import the valid rows now."}
          </Alert>
        )}

        {result && (
          <Alert tone="green">
            Imported {result.valid_rows} of {result.total_rows} rows.
            {result.failed_rows > 0 && ` ${result.failed_rows} rows were skipped.`}
          </Alert>
        )}

        {result?.credentials?.length > 0 && (
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="font-medium">Login details for new teachers</p>
                <p className="text-sm text-stone-500">Download and share these now. Passwords will not be shown again.</p>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  downloadCsv(`teacher-logins-${school.code}.csv`, [
                    ["Staff no", "Name", "Login", "Temporary password"],
                    ...result.credentials.map((c) => [c.staff_no, c.name, c.login, c.temporary_password]),
                  ])
                }
              >
                Download logins
              </Button>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Staff no</Th>
                  <Th>Name</Th>
                  <Th>Login</Th>
                  <Th>Temporary password</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {result.credentials.map((c) => (
                  <tr key={c.staff_no}>
                    <Td>{c.staff_no}</Td>
                    <Td>{c.name}</Td>
                    <Td>{c.login}</Td>
                    <Td className="font-mono">{c.temporary_password}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        )}

        {errors.length > 0 && (
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium">Rows with problems</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => downloadCsv(`${type}-import-errors.csv`, [["Row", "Reference", "Problem"], ...errors.map((e) => [e.line, e.reference, e.messages.join("; ")])])}
              >
                Download error list
              </Button>
            </div>
            <ul className="divide-y divide-stone-100 text-sm">
              {errors.map((e) => (
                <li key={e.line} className="py-2">
                  <span className="font-medium">Row {e.line}</span>
                  {e.reference && <span className="text-stone-500"> · {e.reference}</span>}
                  <ul className="mt-0.5 list-disc pl-5 text-red-700">
                    {e.messages.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <Card className="h-fit p-5">
        <p className="mb-3 font-medium">Recent uploads</p>
        {history.data?.length ? (
          <ul className="space-y-3 text-sm">
            {history.data.map((b) => (
              <li key={b.id}>
                <p className="font-medium capitalize text-stone-800">
                  {b.type} · {b.success_rows} imported
                  {b.failed_rows > 0 && <span className="text-red-600"> · {b.failed_rows} failed</span>}
                </p>
                <p className="text-xs text-stone-500">
                  {b.file_name} · {b.uploader?.name} · {formatDateTime(b.created_at)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone-500">No uploads yet.</p>
        )}
      </Card>
    </div>
  );
}
