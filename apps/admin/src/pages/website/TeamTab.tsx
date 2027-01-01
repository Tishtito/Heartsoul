/** Team page: the heading, and the people with their photo, role and bio. */
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Alert, Badge, Button, Card, Checkbox, EmptyState, Modal, Spinner, cx, errorMessage, toApiError, useApiData, type ApiError } from "@heartsoul/shared";
import { api } from "../../api";
import type { AdminTeamMember } from "../../types";
import { TeamForm } from "./SectionForms";
import { ICONS, IconButton, LIMITS, PARAGRAPH_HINT, TextField, type SectionFormProps } from "./fields";
import { ACCEPTED_TYPES, checkFile } from "./photos";

const pencil = "M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4";

export default function TeamTab(props: SectionFormProps<"team">) {
  const { data: members, loading, error: loadError, reload, setData } = useApiData(() => api.get<AdminTeamMember[]>("/website/team-members"), []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<AdminTeamMember | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminTeamMember | null>(null);

  const list = members ?? [];

  /** Add the person, or replace the copy already in the list. */
  const keep = (member: AdminTeamMember) => setData(list.some((m) => m.id === member.id) ? list.map((m) => (m.id === member.id ? member : m)) : [...list, member]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err, "ids", "is_active"));
    } finally {
      setBusy(false);
    }
  };

  const setActive = (member: AdminTeamMember, is_active: boolean) =>
    run(async () => keep(await api.put<AdminTeamMember>(`/website/team-members/${member.id}`, { is_active })));

  const moveMember = (from: number, to: number) =>
    run(async () => {
      const ids = list.map((m) => m.id);
      const [id] = ids.splice(from, 1);
      ids.splice(to, 0, id);
      setData(await api.post<AdminTeamMember[]>("/website/team-members/order", { ids }));
    });

  const confirmDelete = async () => {
    if (!deleting) return;
    await run(async () => {
      await api.del(`/website/team-members/${deleting.id}`);
      setData(list.filter((m) => m.id !== deleting.id));
    });
    setDeleting(null);
  };

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-semibold text-fg">People</h2>
            <p className="mt-1 text-sm text-fg-secondary">Shown on the Team page in this order. Without a photo, the website shows the person's initials.</p>
          </div>
          <Button onClick={() => setEditing("new")} disabled={!members}>
            Add person
          </Button>
        </div>

        <Alert className="mt-4">{error}</Alert>
        {loadError && (
          <Alert className="mt-4">
            {loadError.message}{" "}
            <button type="button" className="font-medium underline" onClick={reload}>
              Try again
            </button>
          </Alert>
        )}
        {loading && !members && (
          <div className="flex justify-center py-10 text-primary">
            <Spinner />
          </div>
        )}
        {members && list.length === 0 && <EmptyState title="No people yet">Add someone to show them on the Team page.</EmptyState>}

        {list.length > 0 && (
          <ul className="mt-5 divide-y divide-line rounded-lg ring-1 ring-line">
            {list.map((m, i) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:p-4">
                <div className={cx("flex min-w-0 flex-1 basis-56 items-center gap-4", !m.is_active && "opacity-60")}>
                  <Photo url={m.photo_url} className="w-14" />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
                      {m.name} {!m.is_active && <Badge tone="amber">Hidden</Badge>}
                    </p>
                    <p className="text-sm text-fg-secondary">{m.role}</p>
                    {!m.bio && <p className="text-xs text-fg-muted">No bio yet</p>}
                  </div>
                </div>
                <Checkbox label="Show on website" checked={m.is_active} disabled={busy} onChange={(e) => setActive(m, e.target.checked)} />
                <div className="flex items-center gap-0.5">
                  <IconButton label={`Edit ${m.name}`} path={pencil} onClick={() => setEditing(m)} disabled={busy} />
                  <IconButton label={`Move ${m.name} up`} path={ICONS.arrowUp} onClick={() => moveMember(i, i - 1)} disabled={busy || i === 0} />
                  <IconButton label={`Move ${m.name} down`} path={ICONS.arrowDown} onClick={() => moveMember(i, i + 1)} disabled={busy || i === list.length - 1} />
                  <IconButton label={`Delete ${m.name}`} path={ICONS.trash} tone="danger" onClick={() => setDeleting(m)} disabled={busy} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <TeamForm {...props} />

      {editing && <MemberModal member={editing === "new" ? null : editing} onSaved={keep} onClose={() => setEditing(null)} />}

      <Modal
        open={Boolean(deleting)}
        onClose={() => !busy && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ""}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={busy}>
              Delete person
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-secondary">Their details and photo are deleted for good. To take them off the website for now, untick "Show on website" instead.</p>
      </Modal>
    </div>
  );
}

function Photo({ url, className }: { url: string | null; className?: string }) {
  const shape = cx("aspect-[4/5] shrink-0 rounded-lg bg-background-secondary ring-1 ring-line", className);
  return url ? (
    <img src={url} alt="" className={cx(shape, "object-cover object-top")} />
  ) : (
    <div className={cx(shape, "flex items-center justify-center text-center text-[10px] text-fg-muted")}>No photo</div>
  );
}

/** Add a person (`member` null) or edit one. The photo is only uploaded or removed on Save. */
function MemberModal({ member, onSaved, onClose }: { member: AdminTeamMember | null; onSaved: (member: AdminTeamMember) => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: member?.name ?? "", role: member?.role ?? "", bio: member?.bio ?? "" });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview ?? (removed ? null : (member?.photo_url ?? null));

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    const problem = checkFile(picked);
    setFileProblem(problem);
    if (!problem) setFile(picked);
  };

  const removePhoto = () => {
    setFile(null);
    setRemoved(true);
    setFileProblem(null);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!member) {
        const fd = new FormData();
        fd.append("name", form.name);
        fd.append("role", form.role);
        fd.append("bio", form.bio);
        if (file) fd.append("photo", file);
        onSaved(await api.post<AdminTeamMember>("/website/team-members", fd));
      } else {
        const url = `/website/team-members/${member.id}`;
        onSaved(await api.put<AdminTeamMember>(url, { ...form, bio: form.bio.trim() || null }));
        if (file) {
          const fd = new FormData();
          fd.append("photo", file);
          onSaved(await api.post<AdminTeamMember>(`${url}/photo`, fd));
        } else if (removed && member.photo_url) {
          onSaved(await api.del<AdminTeamMember>(`${url}/photo`));
        }
      }
      onClose();
    } catch (err) {
      setError(toApiError(err));
      setBusy(false);
    }
  };

  const photoError = fileProblem ?? error?.field("photo");

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={member ? `Edit ${member.name}` : "Add person"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="team-member-form" loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <form id="team-member-form" onSubmit={submit} className="space-y-4">
        {error && !Object.keys(error.errors || {}).length && <Alert>{error.message}</Alert>}
        <div className="flex items-center gap-4">
          <Photo url={shown} className="w-24" />
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()} disabled={busy}>
                {shown ? "Change photo" : "Choose photo"}
              </Button>
              {shown && (
                <Button variant="ghost" size="sm" onClick={removePhoto} disabled={busy}>
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-fg-muted">Upright portrait, at least 800 × 1000 pixels. JPG, PNG or WebP, up to 5 MB.</p>
            {photoError && <p className="text-xs text-danger-fg">{photoError}</p>}
          </div>
          <input ref={fileInput} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden" aria-label="Photo" onChange={onFile} />
        </div>
        <TextField label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} max={LIMITS.short} error={error?.field("name")} />
        <TextField label="Role" value={form.role} onChange={(role) => setForm({ ...form, role })} max={LIMITS.short} error={error?.field("role")} />
        <TextField label="Bio (optional)" required={false} value={form.bio} onChange={(bio) => setForm({ ...form, bio })} max={LIMITS.long} rows={5} hint={PARAGRAPH_HINT} error={error?.field("bio")} />
      </form>
    </Modal>
  );
}
