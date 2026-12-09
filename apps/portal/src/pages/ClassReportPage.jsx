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
import { api } from "../api.js";

const tone = { P: "bg-accent-50 text-accent-700", A: "bg-red-50 text-red-700", E: "bg-amber-50 text-amber-800" };

export default function ClassReportPage() {
  const { classId } = useParams();
  const [view, setView] = useState("week");
  const [week, setWeek] = useState(today());
  const [month, setMonth] = useState(currentMonth());
  const range = view === "week" ? weekRange(week) : monthRange(month);
  const { data, loading, error } = useApiData(() => api.get(`/reports/classes/${classId}`, range), [classId, range.from, range.to]);

  const download = () => api.download(`/reports/classes/${classId}`, { ...range, format: "csv" }, "class-attendance.csv");

  return (
    <>
      <Link to="/" className="text-sm text-stone-500 hover:text-stone-800">
        ← My classes
      </Link>
      <h1 className="mt-2 font-display text-2xl font-semibold text-stone-900">{data?.class.name || "Attendance"}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg bg-stone-100 p-1">
          {["week", "month"].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cx("rounded-md px-4 py-1.5 text-sm font-medium capitalize", view === v ? "bg-white text-stone-900 shadow-sm" : "text-stone-600")}
            >
              {v}
            </button>
          ))}
        </div>
        {view === "week" ? (
          <input type="date" value={week} max={today()} onChange={(e) => e.target.value && setWeek(e.target.value)} className="rounded-lg border-0 px-3 py-1.5 text-sm ring-1 ring-stone-300" />
        ) : (
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="rounded-lg border-0 px-3 py-1.5 text-sm ring-1 ring-stone-300" />
        )}
        <Button variant="secondary" size="sm" className="ml-auto" onClick={download}>
          Download
        </Button>
      </div>
      <p className="mt-2 text-sm text-stone-500">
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
        <div className="flex justify-center py-16 text-brand-600">
          <Spinner className="h-7 w-7" />
        </div>
      )}

      {data && (
        <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
          <table className="min-w-full text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="sticky left-0 bg-stone-50 px-3 py-2 text-left">Learner</th>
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
            <tbody className="divide-y divide-stone-100">
              {data.learners.map((l) => (
                <tr key={l.learner_id}>
                  <td className="sticky left-0 bg-white px-3 py-2 font-medium text-stone-900">{l.name}</td>
                  {view === "week" &&
                    data.school_days.map((d) => (
                      <td key={d} className="px-1 py-2 text-center">
                        {l.days[d] ? <span className={cx("inline-flex h-6 w-6 items-center justify-center rounded text-xs font-bold", tone[l.days[d]])}>{l.days[d]}</span> : <span className="text-stone-300">·</span>}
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
