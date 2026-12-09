import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  Alert,
  Button,
  RateText,
  Spinner,
  currentMonth,
  cx,
  formatDate,
  monthRange,
  today,
  useApiData,
  weekRange,
  weekdayShort,
} from "@heartsoul/shared";
import { api } from "../api";

type DayMark = "P" | "A" | "E";

interface ClassReport {
  class: { id: number; name: string };
  school_days: string[];
  totals: { rate: number | null };
  learners: {
    learner_id: number;
    name: string;
    days: Record<string, DayMark | null | undefined>;
    present: number;
    absent: number;
    excused: number;
    rate: number | null;
  }[];
}

type View = "week" | "month";
const VIEWS: View[] = ["week", "month"];

const dateInput = "rounded-lg border-0 bg-input px-3 py-1.5 text-sm text-fg ring-1 ring-inset ring-input-line focus:outline-none focus:ring-2 focus:ring-focus";

const tone: Record<DayMark, string> = { P: "bg-success-bg text-success-fg", A: "bg-danger-bg text-danger-fg", E: "bg-warning-bg text-warning-fg" };

export default function ClassReportPage() {
  const { classId } = useParams();
  const [view, setView] = useState<View>("week");
  const [week, setWeek] = useState(today());
  const [month, setMonth] = useState(currentMonth());
  const range = view === "week" ? weekRange(week) : monthRange(month);
  const { data, loading, error } = useApiData(() => api.get<ClassReport>(`/reports/classes/${classId}`, range), [classId, range.from, range.to]);

  const download = () => api.download(`/reports/classes/${classId}`, { ...range, format: "csv" }, "class-attendance.csv");

  return (
    <>
      <Link to="/" className="text-sm text-fg-secondary hover:text-fg">
        ← My classes
      </Link>
      <h1 className="mt-2 font-display text-2xl font-semibold text-fg">{data?.class.name || "Attendance"}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg bg-secondary p-1">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cx("rounded-md px-4 py-1.5 text-sm font-medium capitalize", view === v ? "bg-surface text-fg shadow-sm ring-1 ring-line dark:shadow-none" : "text-fg-secondary hover:text-fg")}
            >
              {v}
            </button>
          ))}
        </div>
        {view === "week" ? (
          <input type="date" value={week} max={today()} onChange={(e) => e.target.value && setWeek(e.target.value)} className={dateInput} />
        ) : (
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className={dateInput} />
        )}
        <Button variant="secondary" size="sm" className="ml-auto" onClick={download}>
          Download
        </Button>
      </div>
      <p className="mt-2 text-sm text-fg-secondary">
        {formatDate(range.from)} – {formatDate(range.to)}
        {data && (
          <>
            {" "}
            · class rate <RateText rate={data.totals.rate} />
          </>
        )}
      </p>

      <Alert className="mt-4">{error?.message}</Alert>
      {loading && !data && (
        <div className="flex justify-center py-16 text-primary">
          <Spinner className="h-7 w-7" />
        </div>
      )}

      {data && (
        <div className="mt-4 overflow-x-auto rounded-xl bg-surface shadow-sm ring-1 ring-line dark:shadow-none">
          <table className="min-w-full text-sm">
            <thead className="bg-background-secondary text-xs uppercase tracking-wide text-fg-secondary">
              <tr>
                <th className="sticky left-0 bg-background-secondary px-3 py-2 text-left">Learner</th>
                {view === "week" &&
                  data.school_days.map((d) => (
                    <th key={d} className="px-2 py-2 text-center font-semibold">
                      {weekdayShort(d)}
                    </th>
                  ))}
                <th className="px-2 py-2 text-right">P</th>
                <th className="px-2 py-2 text-right">A</th>
                <th className="px-2 py-2 text-right">E</th>
                <th className="px-3 py-2 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.learners.map((l) => (
                <tr key={l.learner_id}>
                  <td className="sticky left-0 bg-surface px-3 py-2 font-medium text-fg">{l.name}</td>
                  {view === "week" &&
                    data.school_days.map((d) => (
                      <td key={d} className="px-1 py-2 text-center">
                        {l.days[d] ? <span className={cx("inline-flex h-6 w-6 items-center justify-center rounded text-xs font-bold", tone[l.days[d]!])}>{l.days[d]}</span> : <span className="text-fg-muted">·</span>}
                      </td>
                    ))}
                  <td className="px-2 py-2 text-right tabular-nums">{l.present}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{l.absent}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{l.excused}</td>
                  <td className="px-3 py-2 text-right">
                    <RateText rate={l.rate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
