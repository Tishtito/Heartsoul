import { useRef, useState } from "react";
import { Alert, Button, Card, Table, Td, Th, downloadCsv, formatDateTime, errorMessage, useApiData } from "@heartsoul/shared";
import { api } from "../../api";
import type { ImportBatch, ImportResult, School } from "../../types";

type ImportType = "learners" | "teachers";

const TYPES: Record<ImportType, { label: string; help: string }> = {
  learners: {
    label: "Learners",
    help: "One row per learner with their class (grade + stream) and one parent or guardian. Re-uploading an admission number updates that learner.",
  },
  teachers: {
    label: "Class teachers",
    help: "One row per teacher. Fill in grade and stream to make them class teacher of that class. New teachers get a temporary password.",
  },
};

export default function ImportTab({ school, campusId }: { school: School; campusId: number | null }) {
  const [type, setType] = useState<ImportType>("learners");
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<ImportResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useApiData(() => api.get<ImportBatch[]>(`/schools/${school.id}/imports`, { campus_id: campusId }), [school.id, campusId]);

  const campus = school.campuses.find((c) => c.id === campusId);
  const needsCampus = school.campuses.length > 0 && !campus;

  const reset = (nextType: ImportType = type) => {
    setType(nextType);
    setFile(null);
    setCheck(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const send = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    if (campusId) fd.append("campus_id", String(campusId));
    if (dryRun) fd.append("dry_run", "1");
    try {
      const res = await api.post<ImportResult>(`/schools/${school.id}/imports/${type}`, fd);
      if (dryRun) setCheck(res);
      else {
        setResult(res);
        setCheck(null);
        history.reload();
      }
    } catch (err) {
      setError(errorMessage(err, "file"));
    } finally {
      setBusy(false);
    }
  };

  const errors = (result || check)?.errors || [];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="p-5">
          <div className="mb-4 inline-flex rounded-lg bg-secondary p-1">
            {(Object.entries(TYPES) as [ImportType, (typeof TYPES)[ImportType]][]).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => reset(key)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${type === key ? "bg-surface text-fg shadow-sm ring-1 ring-line dark:shadow-none" : "text-fg-secondary hover:text-fg"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {needsCampus && <Alert tone="amber" className="mb-4">Choose a campus above first. Each file is uploaded for one campus.</Alert>}
          <ol className="space-y-5 text-sm">
            <li>
              <p className="font-medium text-fg">1. Download the template</p>
              <p className="mb-2 text-fg-secondary">{TYPES[type].help}</p>
              <Button variant="secondary" size="sm" onClick={() => api.download(`/imports/templates/${type}`, {}, `${type}-template.csv`)}>
                Download {TYPES[type].label.toLowerCase()} template
              </Button>
            </li>
            <li>
              <p className="font-medium text-fg">2. Fill it in and save as CSV</p>
              <p className="text-fg-secondary">In Excel choose File → Save As → “CSV UTF-8”. Classes must already exist in the Classes tab.</p>
            </li>
            <li>
              <p className="mb-2 font-medium text-fg">3. Upload and check{campus ? ` for ${campus.name}` : ""}</p>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setCheck(null);
                  setResult(null);
                }}
                className="block w-full text-sm text-fg-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-text hover:file:bg-primary-soft"
              />
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" disabled={!file || needsCampus} loading={busy && !check} onClick={() => send(true)}>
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

        {result?.credentials && result.credentials.length > 0 && (
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="font-medium">Login details for new teachers</p>
                <p className="text-sm text-fg-secondary">Download and share these now. Passwords will not be shown again.</p>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  downloadCsv(`teacher-logins-${school.code}.csv`, [
                    ["Staff no", "Name", "Login", "Temporary password"],
                    ...result.credentials!.map((c) => [c.staff_no, c.name, c.login, c.temporary_password]),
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
              <tbody className="divide-y divide-line">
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
            <ul className="divide-y divide-line text-sm">
              {errors.map((e) => (
                <li key={e.line} className="py-2">
                  <span className="font-medium">Row {e.line}</span>
                  {e.reference && <span className="text-fg-secondary"> · {e.reference}</span>}
                  <ul className="mt-0.5 list-disc pl-5 text-danger-fg">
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
                <p className="font-medium capitalize text-fg">
                  {b.type} · {b.success_rows} imported
                  {b.failed_rows > 0 && <span className="text-danger-fg"> · {b.failed_rows} failed</span>}
                </p>
                <p className="text-xs text-fg-secondary">
                  {b.campus && `${b.campus.name} · `}
                  {b.file_name} · {b.uploader?.name} · {formatDateTime(b.created_at)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-secondary">No uploads yet.</p>
        )}
      </Card>
    </div>
  );
}
