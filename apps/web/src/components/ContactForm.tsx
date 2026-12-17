import { useState, type ChangeEvent, type FormEvent } from "react";
import { API_URL } from "../api";
import { useSiteContent } from "../useSiteContent";

const fieldClass =
  "mt-1.5 block w-full rounded-xl border-0 bg-white px-4 py-3 text-base text-ink ring-1 ring-ink/15 placeholder:text-ink-soft/60 focus:ring-2 focus:ring-ink focus:outline-none";

interface ContactFields {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  /** Honeypot: hidden from people, filled in by bots. */
  website: string;
}

type Status = "idle" | "sending" | "sent" | "failed";

export default function ContactForm() {
  const { site, contact } = useSiteContent().content;
  const subjects = contact.subjects.length > 0 ? contact.subjects : ["General enquiry"];
  const empty: ContactFields = { name: "", email: "", phone: "", subject: subjects[0], message: "", website: "" };
  const [form, setForm] = useState<ContactFields>(empty);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState("");

  const set = (key: keyof ContactFields) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  /** The chosen subject, or the first one if the list changed (e.g. content arrived from the API). */
  const subject = subjects.includes(form.subject) ? form.subject : subjects[0];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...form, subject }),
      });
      const data: { errors?: Record<string, string[]> } = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("sent");
        return;
      }
      if (res.status === 422) setErrors(data.errors || {});
      setFailure(
        res.status === 429
          ? "Too many messages from this connection. Please wait a minute and send again."
          : res.status === 422
            ? "Check the highlighted fields."
            : `Your message was not sent. Email us at ${site.email} instead.`,
      );
      setStatus("failed");
    } catch {
      setFailure(`Your message was not sent because the connection failed. Try again, or email us at ${site.email}.`);
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <div className="rounded-3xl bg-white p-8 ring-1 ring-ink/10" role="status">
        <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
          <circle cx="24" cy="24" r="24" className="fill-ink" />
          <path d="m15 24.5 6 6 12-13" fill="none" stroke="#FDD908" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h3 className="mt-5 font-display text-3xl">Message sent</h3>
        <p className="mt-2 text-ink-soft">
          Thank you, {form.name.split(" ")[0]}. Your message has gone to {site.email} and our office will reply to {form.email}.
        </p>
        <button
          type="button"
          onClick={() => {
            setForm(empty);
            setStatus("idle");
          }}
          className="mt-6 font-semibold text-ink underline decoration-sun decoration-4 underline-offset-4"
        >
          Send another message
        </button>
      </div>
    );
  }

  const err = (k: keyof ContactFields) => errors[k]?.[0];

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl bg-white p-6 ring-1 ring-ink/10 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold">Your name</span>
          <input required autoComplete="name" value={form.name} onChange={set("name")} className={fieldClass} aria-invalid={Boolean(err("name"))} />
          {err("name") && <span className="mt-1 block text-sm text-error">{err("name")}</span>}
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Email</span>
          <input required type="email" autoComplete="email" value={form.email} onChange={set("email")} className={fieldClass} aria-invalid={Boolean(err("email"))} />
          {err("email") && <span className="mt-1 block text-sm text-error">{err("email")}</span>}
        </label>
        <label className="block">
          <span className="text-sm font-semibold">
            Phone <span className="font-normal text-ink-soft">(optional)</span>
          </span>
          <input type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} className={fieldClass} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold">What is it about?</span>
          <select value={subject} onChange={set("subject")} className={fieldClass}>
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold">Message</span>
          <textarea
            required
            rows={5}
            value={form.message}
            onChange={set("message")}
            placeholder="How can we help?"
            className={fieldClass}
            aria-invalid={Boolean(err("message"))}
          />
          {err("message") && <span className="mt-1 block text-sm text-error">{err("message")}</span>}
        </label>
        {/* Hidden from people; bots that fill it in are ignored. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} className="hidden" aria-hidden="true" />
      </div>

      {status === "failed" && (
        <p className="mt-5 rounded-xl bg-error/10 px-4 py-3 text-sm text-error" role="alert">
          {failure}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-6 w-full rounded-full bg-sun px-7 py-3.5 text-lg font-bold text-ink transition-colors hover:bg-sun-deep disabled:opacity-60 sm:w-auto"
      >
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
