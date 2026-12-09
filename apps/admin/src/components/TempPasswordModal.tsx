import { useState } from "react";
import { Button, Modal } from "@heartsoul/shared";
import type { TempPasswordInfo } from "../types";

/** Shows a temporary password once, so the admin can pass it on. */
export default function TempPasswordModal({ info, onClose }: { info: TempPasswordInfo | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  if (!info) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Login: ${info.login}\nTemporary password: ${info.password}`);
      setCopied(true);
    } catch {
      /* clipboard not allowed */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Account ready"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={copy}>
            {copied ? "Copied" : "Copy details"}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <p className="text-sm text-fg-secondary">
        Share these details with <strong>{info.name}</strong>. They will be asked to choose their own password the first time they sign in.
      </p>
      <dl className="mt-4 space-y-2 rounded-lg bg-background-secondary p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-fg-secondary">Login</dt>
          <dd className="font-medium">{info.login}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-fg-secondary">Temporary password</dt>
          <dd className="font-mono text-base font-semibold tracking-wider text-primary-text">{info.password}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-fg-secondary">This password will not be shown again.</p>
    </Modal>
  );
}
