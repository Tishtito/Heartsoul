/** Home page slideshow: upload, caption, show/hide, reorder and delete photos. */
import { useRef, useState, type ChangeEvent } from "react";
import { Alert, Badge, Button, Card, Checkbox, EmptyState, LogoFull, Modal, Spinner, cx, errorMessage, useApiData } from "@heartsoul/shared";
import { api } from "../../api";
import type { AdminSlide } from "../../types";
import { ICONS, IconButton, LIMITS } from "./fields";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

const arrowLeft = "M19 12H5m6-6-6 6 6 6";
const arrowRight = "M5 12h14m-6-6 6 6-6 6";

type UploadStatus = "waiting" | "uploading" | "done" | "failed";

interface Upload {
  key: string;
  name: string;
  status: UploadStatus;
  message?: string;
}

/** Why a file can't be uploaded, or null if it's fine. */
function checkFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Not a JPG, PNG or WebP image.";
  if (file.size > MAX_BYTES) return `Too large (${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is 5 MB).`;
  return null;
}

const statusLabel: Record<UploadStatus, string> = {
  waiting: "Waiting",
  uploading: "Uploading…",
  done: "Uploaded",
  failed: "Failed",
};

export default function SlidesTab() {
  const { data: slides, loading, error: loadError, reload, setData } = useApiData(() => api.get<AdminSlide[]>("/website/slides"), []);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  const [deleting, setDeleting] = useState<AdminSlide | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const list = slides ?? [];
  const replace = (slide: AdminSlide) => setData(list.map((s) => (s.id === slide.id ? slide : s)));

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    setError(null);

    const queue: (Upload & { file: File })[] = files.map((file, i) => {
      const problem = checkFile(file);
      return { key: `${Date.now()}-${i}`, name: file.name, file, status: problem ? "failed" : "waiting", message: problem ?? undefined };
    });
    setUploads(queue.map(({ file: _file, ...u }) => u));
    const patch = (key: string, next: Partial<Upload>) => setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, ...next } : u)));

    setUploading(true);
    let current = list;
    for (const item of queue) {
      if (item.status === "failed") continue;
      patch(item.key, { status: "uploading" });
      try {
        const fd = new FormData();
        fd.append("image", item.file);
        const slide = await api.post<AdminSlide>("/website/slides", fd);
        current = [...current, slide];
        setData(current);
        patch(item.key, { status: "done" });
      } catch (err) {
        patch(item.key, { status: "failed", message: errorMessage(err, "image", "caption") });
      }
    }
    setUploading(false);
    // Resync with the server in case something else changed while uploading.
    reload();
    // Clear the list once everything went through; keep it if something needs the user's attention.
    setUploads((prev) => (prev.every((u) => u.status === "done") ? [] : prev));
  };

  const update = async (slide: AdminSlide, body: { caption?: string | null; is_active?: boolean }) => {
    setBusyId(slide.id);
    setError(null);
    try {
      replace(await api.put<AdminSlide>(`/website/slides/${slide.id}`, body));
      return true;
    } catch (err) {
      setError(errorMessage(err, "caption", "is_active"));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const moveSlide = async (index: number, to: number) => {
    if (to < 0 || to >= list.length) return;
    const previous = list;
    const next = [...list];
    const [row] = next.splice(index, 1);
    next.splice(to, 0, row);
    setData(next);
    setReordering(true);
    setError(null);
    try {
      setData(await api.post<AdminSlide[]>("/website/slides/order", { ids: next.map((s) => s.id) }));
    } catch (err) {
      setData(previous);
      setError(errorMessage(err, "ids"));
    } finally {
      setReordering(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setError(null);
    try {
      await api.del(`/website/slides/${deleting.id}`);
      setData(list.filter((s) => s.id !== deleting.id));
      setDeleting(null);
    } catch (err) {
      setError(errorMessage(err));
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-semibold text-fg">Home page slideshow</h2>
            <p className="mt-1 text-sm text-fg-secondary">
              The logo artwork is always the first slide. Your photos follow in the order below, changing every few seconds (set under Site details).
            </p>
            <p className="mt-2 text-xs text-fg-muted">Use landscape photos at least 1920 × 1080 pixels. JPG, PNG or WebP, up to 5 MB each. Photos are cropped to fill the screen, so keep the subject near the middle.</p>
          </div>
          <Button onClick={() => fileInput.current?.click()} loading={uploading}>
            {uploading ? "Uploading…" : "Upload photos"}
          </Button>
          <input ref={fileInput} type="file" accept={ACCEPTED_TYPES.join(",")} multiple className="hidden" onChange={onFiles} />
        </div>

        {uploads.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-lg bg-background-secondary text-sm ring-1 ring-line">
            {uploads.map((u) => (
              <li key={u.key} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2">
                <span className="min-w-0 truncate text-fg">{u.name}</span>
                <span className={cx("flex items-center gap-2 text-xs", u.status === "failed" ? "text-danger-fg" : u.status === "done" ? "text-success-fg" : "text-fg-secondary")}>
                  {u.status === "uploading" && <Spinner className="h-3.5 w-3.5" />}
                  {u.status === "failed" && u.message ? u.message : statusLabel[u.status]}
                </span>
              </li>
            ))}
            {!uploading && (
              <li className="px-3 py-2 text-right">
                <button type="button" className="text-xs text-fg-secondary hover:text-fg hover:underline" onClick={() => setUploads([])}>
                  Clear list
                </button>
              </li>
            )}
          </ul>
        )}
      </Card>

      <Alert>{error}</Alert>
      {loadError && (
        <Alert>
          {loadError.message}{" "}
          <button type="button" className="font-medium underline" onClick={reload}>
            Try again
          </button>
        </Alert>
      )}

      {loading && !slides ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : (
        slides && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {/* The built-in first slide, for orientation; it can't be moved or removed. */}
            <Card className="overflow-hidden">
              <div className="flex aspect-video items-center justify-center bg-background-secondary p-6">
                <LogoFull className="h-full max-h-28" />
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-fg">Logo artwork</p>
                  <Badge tone="brand">Always first</Badge>
                </div>
                <p className="mt-1 text-xs text-fg-secondary">Built into the website. It can't be moved or removed.</p>
              </div>
            </Card>

            {list.map((slide, i) => (
              <SlideCard
                key={slide.id}
                slide={slide}
                index={i}
                count={list.length}
                busy={busyId === slide.id}
                locked={reordering || uploading}
                onCaption={(caption) => update(slide, { caption })}
                onActive={(is_active) => update(slide, { is_active })}
                onMove={(to) => moveSlide(i, to)}
                onDelete={() => setDeleting(slide)}
              />
            ))}
          </div>
        )
      )}

      {slides && list.length === 0 && (
        <EmptyState title="No photos yet" action={<Button onClick={() => fileInput.current?.click()}>Upload photos</Button>}>
          Until you add some, the home page shows only the logo artwork.
        </EmptyState>
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => !deleteBusy && setDeleting(null)}
        title="Delete this photo?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={deleteBusy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleteBusy}>
              Delete photo
            </Button>
          </>
        }
      >
        {deleting && (
          <div className="space-y-3">
            <img src={deleting.image_url} alt="" className="aspect-video w-full rounded-lg object-cover" />
            <p className="text-sm text-fg-secondary">The photo is removed from the website and deleted for good. To take it off the website for now, untick "Show on website" instead.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

interface SlideCardProps {
  slide: AdminSlide;
  index: number;
  count: number;
  busy: boolean;
  locked: boolean;
  onCaption: (caption: string | null) => Promise<boolean>;
  onActive: (active: boolean) => void;
  onMove: (to: number) => void;
  onDelete: () => void;
}

function SlideCard({ slide, index, count, busy, locked, onCaption, onActive, onMove, onDelete }: SlideCardProps) {
  const [caption, setCaption] = useState(slide.caption ?? "");
  const [savedCaption, setSavedCaption] = useState(slide.caption ?? "");
  const changed = caption.trim() !== savedCaption;

  // Pick up a caption changed elsewhere (e.g. the server trimmed it).
  if ((slide.caption ?? "") !== savedCaption && !changed) {
    setSavedCaption(slide.caption ?? "");
    setCaption(slide.caption ?? "");
  }

  const saveCaption = async () => {
    if (!changed || busy) return;
    const value = caption.trim();
    if (await onCaption(value === "" ? null : value)) setSavedCaption(value);
  };

  return (
    <Card className={cx("overflow-hidden transition-opacity", !slide.is_active && "opacity-70")}>
      <div className="relative">
        <img src={slide.image_url} alt={slide.caption ?? ""} loading="lazy" className={cx("aspect-video w-full bg-background-secondary object-cover", !slide.is_active && "grayscale")} />
        <div className="absolute left-2 top-2 flex gap-1.5">
          <Badge tone="gray" className="bg-surface/90">
            Photo {index + 1}
          </Badge>
          {!slide.is_active && <Badge tone="amber">Hidden</Badge>}
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <label htmlFor={`caption-${slide.id}`} className="mb-1 block text-sm font-medium text-fg-secondary">
            Caption <span className="font-normal text-fg-muted">(optional)</span>
          </label>
          <div className="flex gap-2">
            <input
              id={`caption-${slide.id}`}
              value={caption}
              maxLength={LIMITS.short}
              placeholder="Shown over the photo"
              onChange={(e) => setCaption(e.target.value)}
              onBlur={saveCaption}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveCaption();
                }
              }}
              className="block w-full min-w-0 rounded-lg border-0 bg-input px-3 py-2 text-sm text-fg shadow-sm ring-1 ring-inset ring-input-line placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-focus dark:shadow-none"
            />
            {changed && (
              <Button size="sm" onMouseDown={(e) => e.preventDefault()} onClick={saveCaption} loading={busy}>
                Save
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox label="Show on website" checked={slide.is_active} disabled={busy || locked} onChange={(e) => onActive(e.target.checked)} />
          <div className="flex items-center gap-0.5">
            <IconButton label="Move earlier" path={arrowLeft} onClick={() => onMove(index - 1)} disabled={locked || index === 0} />
            <IconButton label="Move later" path={arrowRight} onClick={() => onMove(index + 1)} disabled={locked || index === count - 1} />
            <IconButton label="Delete photo" path={ICONS.trash} tone="danger" onClick={onDelete} disabled={busy || locked} />
          </div>
        </div>
      </div>
    </Card>
  );
}
