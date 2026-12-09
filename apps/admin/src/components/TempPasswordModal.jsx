import { useState } from "react";
import { Button, Modal } from "@heartsoul/shared";

/** Shows a temporary password once, so the admin can pass it on. */
export default function TempPasswordModal({ info, onClose }) {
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
      <p className="text-sm text-stone-600">
        Share these details with <strong>{info.name}</strong>. They will be asked to choose their own password the first time they sign in.
      </p>
      <dl className="mt-4 space-y-2 rounded-lg bg-stone-50 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-stone-500">Login</dt>
          <dd className="font-medium">{info.login}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-stone-500">Temporary password</dt>
          <dd className="font-mono text-base font-semibold tracking-wider text-brand-700">{info.password}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-stone-500">This password will not be shown again.</p>
    </Modal>
  );
}
