import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Alert, Button, Checkbox, Input, Modal, formatDate, toApiError, type ApiError } from "@heartsoul/shared";
import { api } from "../api";
import type { AcademicYear, Term } from "../types";

interface DatedForm {
  name: string;
  start_date: string;
  end_date: string;
}

/** Shared state for the edit modals: the form, busy flag and the last API error. */
function useEditForm<F extends DatedForm>(open: boolean, initial: F | null) {
  const [form, setForm] = useState<F | null>(initial);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial);
    setError(null);
    // Reset only when the modal opens or the record changes (compared by value, since `initial` is rebuilt each render).
  }, [open, JSON.stringify(initial)]);

  const set = (key: keyof DatedForm) => (e: ChangeEvent<HTMLInputElement>) => form && setForm({ ...form, [key]: e.target.value });

  const submit = async (send: (body: F) => Promise<unknown>, done: () => void) => {
    if (!form) return;
    setBusy(true);
    setError(null);
    try {
      await send(form);
      done();
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return { form, setForm, set, error, busy, submit, fe: (name: string) => error?.field(name) };
}

function EditModal({ open, onClose, title, formId, busy, children }: { open: boolean; onClose: () => void; title: ReactNode; formId: string; busy: boolean; children: ReactNode }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={busy}>
            Save changes
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}

interface YearEditModalProps {
  year: AcademicYear | null;
  onClose: () => void;
  onSaved: () => void;
}

export function YearEditModal({ year, onClose, onSaved }: YearEditModalProps) {
  const open = !!year;
  const initial = year ? { name: year.name, start_date: year.start_date, end_date: year.end_date, is_current: year.is_current } : null;
  const { form, setForm, set, error, busy, submit, fe } = useEditForm(open, initial);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!year) return;
    submit(
      (body) => api.put(`/academic-years/${year.id}`, body),
      () => {
        onSaved();
        onClose();
      },
    );
  };

  return (
    <EditModal open={open} onClose={onClose} title={year ? `Edit academic year ${year.name}` : ""} formId="year-edit-form" busy={busy}>
      {form && (
        <form id="year-edit-form" onSubmit={save} className="space-y-4">
          {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
          <Input label="Name" required placeholder="2027" value={form.name} onChange={set("name")} error={fe("name")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Starts" type="date" required value={form.start_date} onChange={set("start_date")} error={fe("start_date")} />
            <Input label="Ends" type="date" required value={form.end_date} onChange={set("end_date")} error={fe("end_date")} />
          </div>
          <Checkbox label="Current academic year" checked={form.is_current} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} />
          <p className="text-xs text-fg-secondary">The year's dates must still cover all of its terms. Changing dates changes which days need a register.</p>
        </form>
      )}
    </EditModal>
  );
}

interface TermEditModalProps {
  term: Term | null;
  year: AcademicYear | null;
  onClose: () => void;
  onSaved: () => void;
}

export function TermEditModal({ term, year, onClose, onSaved }: TermEditModalProps) {
  const open = !!term;
  const initial = term ? { name: term.name, start_date: term.start_date, end_date: term.end_date } : null;
  const { form, set, error, busy, submit, fe } = useEditForm(open, initial);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!term) return;
    submit(
      (body) => api.put(`/terms/${term.id}`, body),
      () => {
        onSaved();
        onClose();
      },
    );
  };

  return (
    <EditModal open={open} onClose={onClose} title={term ? `Edit ${term.name}${year ? ` (${year.name})` : ""}` : ""} formId="term-edit-form" busy={busy}>
      {form && (
        <form id="term-edit-form" onSubmit={save} className="space-y-4">
          {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
          <Input label="Term" required placeholder="Term 1" value={form.name} onChange={set("name")} error={fe("name")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Starts"
              type="date"
              required
              min={year?.start_date}
              max={year?.end_date}
              value={form.start_date}
              onChange={set("start_date")}
              error={fe("start_date")}
            />
            <Input
              label="Ends"
              type="date"
              required
              min={form.start_date || year?.start_date}
              max={year?.end_date}
              value={form.end_date}
              onChange={set("end_date")}
              error={fe("end_date")}
            />
          </div>
          {year && (
            <p className="text-xs text-fg-secondary">
              Must fall within {year.name} ({formatDate(year.start_date)} – {formatDate(year.end_date)}) and not overlap another term.
            </p>
          )}
        </form>
      )}
    </EditModal>
  );
}
