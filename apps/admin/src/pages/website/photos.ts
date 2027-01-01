/** Photo upload limits, mirrored from the backend validation. */
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

/** Why a file can't be uploaded, or null if it's fine. */
export function checkFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Not a JPG, PNG or WebP image.";
  if (file.size > MAX_BYTES) return `Too large (${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is 5 MB).`;
  return null;
}
