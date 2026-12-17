import { paragraphs } from "../content";

/** Plain text from the admin, with blank lines turned into paragraphs. */
export default function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-5 ${className}`}>
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
