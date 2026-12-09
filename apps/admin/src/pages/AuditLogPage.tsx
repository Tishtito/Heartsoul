import { useState } from "react";
import { Alert, Button, PageHeader, Spinner, Table, Td, Th, formatDateTime, useApiData } from "@heartsoul/shared";
import { api } from "../api";
import type { AuditLog, AuditValues, Paginated } from "../types";

const label = (action: string) => action.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function summarise(values: AuditValues | null): string {
  if (!values) return "";
  if (values.changes) return values.changes.map((c) => `learner #${c.learner_id}: ${c.from} → ${c.to}`).join(", ");
  return Object.entries(values)
    .filter(([, v]) => v !== null && typeof v !== "object")
    .slice(0, 4)
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
    .join(" · ");
}

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApiData(() => api.get<Paginated<AuditLog>>("/audit-logs", { page }), [page]);

  return (
    <>
      <PageHeader title="Audit log" subtitle="Every sign-in, upload, sign-off and change, with who did it and when." />
      <Alert>{error?.message}</Alert>
      {loading && !data ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Details</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.data.map((log) => (
                <tr key={log.id}>
                  <Td>{formatDateTime(log.created_at)}</Td>
                  <Td>{log.user?.name || "System"}</Td>
                  <Td className="font-medium">{label(log.action)}</Td>
                  <Td className="max-w-md truncate text-fg-secondary" title={summarise(log.new_values)}>
                    {summarise(log.new_values)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {data && data.last_page > 1 && (
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Newer
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>
                Older
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
