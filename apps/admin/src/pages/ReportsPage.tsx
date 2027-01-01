import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  RateText,
  Select,
  Spinner,
  Table,
  Td,
  Th,
  currentMonth,
  errorMessage,
  formatDate,
  monthRange,
  today,
  useApiData,
  weekRange,
  weekdayShort,
  type DateRange,
  type Query,
} from "@heartsoul/shared";
import { api } from "../api";
import { atCampus, classLabel } from "../campuses";
import type { AbsenceReport, ClassReport, DayMark, School, SchoolClass, SchoolReport } from "../types";

type ReportType = "class-week" | "class-month" | "school" | "absence";

/** The report on screen, tagged with its type so each table gets the right data. */
type ShownReport =
  | { type: "class-week" | "class-month"; data: ClassReport }
  | { type: "school"; data: SchoolReport }
  | { type: "absence"; data: AbsenceReport };

interface Options {
  type: ReportType;
  schoolId: string;
  campusId: string;
  classId: string;
  week: string;
  month: string;
  threshold: number | string;
}

const REPORTS: { value: ReportType; label: string }[] = [
  { value: "class-week", label: "Weekly class report" },
  { value: "class-month", label: "Monthly class report" },
  { value: "school", label: "School summary" },
  { value: "absence", label: "Frequent absence list" },
];

const cellTone: Record<DayMark, string> = { P: "bg-success-bg text-success-fg", A: "bg-danger-bg text-danger-fg", E: "bg-warning-bg text-warning-fg" };

function ClassWeekTable({ data }: { data: ClassReport }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Learner</Th>
          {data.school_days.map((d) => (
            <Th key={d} className="text-center">
              {weekdayShort(d)}
              <div className="font-normal normal-case text-fg-muted">{formatDate(d, { day: "numeric", month: "short" })}</div>
            </Th>
          ))}
          <Th className="text-right">Present</Th>
          <Th className="text-right">Absent</Th>
          <Th className="text-right">Excused</Th>
          <Th className="text-right">Rate</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {data.learners.map((l) => (
          <tr key={l.learner_id}>
            <Td>
              <div className="font-medium text-fg">{l.name}</div>
              <div className="text-xs text-fg-secondary">{l.admission_no}</div>
            </Td>
            {data.school_days.map((d) => (
              <Td key={d} className="text-center">
                {l.days[d] ? (
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold ${cellTone[l.days[d]!]}`}>{l.days[d]}</span>
                ) : (
                  <span className="text-fg-muted">·</span>
                )}
              </Td>
            ))}
            <Td className="text-right tabular-nums">{l.present}</Td>
            <Td className="text-right tabular-nums">{l.absent}</Td>
            <Td className="text-right tabular-nums">{l.excused}</Td>
            <Td className="text-right">
              <RateText rate={l.rate} />
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function ClassMonthTable({ data }: { data: ClassReport }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Learner</Th>
          <Th>Adm no</Th>
          <Th className="text-right">Days present</Th>
          <Th className="text-right">Days absent</Th>
          <Th className="text-right">Days excused</Th>
          <Th className="text-right">Rate</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {data.learners.map((l) => (
          <tr key={l.learner_id}>
            <Td className="font-medium text-fg">{l.name}</Td>
            <Td>{l.admission_no}</Td>
            <Td className="text-right tabular-nums">{l.present}</Td>
            <Td className="text-right tabular-nums">{l.absent}</Td>
            <Td className="text-right tabular-nums">{l.excused}</Td>
            <Td className="text-right">
              <RateText rate={l.rate} />
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function SchoolTable({ data }: { data: SchoolReport }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Class</Th>
          <Th>Class teacher</Th>
          <Th className="text-right">Learners</Th>
          <Th className="text-right">Present</Th>
          <Th className="text-right">Absent</Th>
          <Th className="text-right">Excused</Th>
          <Th className="text-right">Rate</Th>
          <Th className="text-right">Registers signed</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {data.classes.map((c) => (
          <tr key={c.class_id}>
            <Td className="font-medium text-fg">{[c.class, c.campus].filter(Boolean).join(" · ")}</Td>
            <Td>{c.class_teacher || "–"}</Td>
            <Td className="text-right tabular-nums">{c.learners}</Td>
            <Td className="text-right tabular-nums">{c.present}</Td>
            <Td className="text-right tabular-nums">{c.absent}</Td>
            <Td className="text-right tabular-nums">{c.excused}</Td>
            <Td className="text-right">
              <RateText rate={c.rate} />
            </Td>
            <Td className={`text-right tabular-nums ${c.registers_signed < c.registers_expected ? "text-warning-fg" : ""}`}>
              {c.registers_signed} / {c.registers_expected}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function AbsenceTable({ data }: { data: AbsenceReport }) {
  if (!data.learners.length) return <EmptyState title={`No learners below ${data.threshold}% in this period`} />;
  return (
    <Table>
      <thead>
        <tr>
          <Th>Learner</Th>
          <Th>Class</Th>
          <Th className="text-right">Present</Th>
          <Th className="text-right">Absent</Th>
          <Th className="text-right">Excused</Th>
          <Th className="text-right">Rate</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {data.learners.map((l) => (
          <tr key={l.learner_id}>
            <Td>
              <div className="font-medium text-fg">{l.name}</div>
              <div className="text-xs text-fg-secondary">{l.admission_no}</div>
            </Td>
            <Td>{[l.class, l.campus].filter(Boolean).join(" · ")}</Td>
            <Td className="text-right tabular-nums">{l.present}</Td>
            <Td className="text-right tabular-nums">{l.absent}</Td>
            <Td className="text-right tabular-nums">{l.excused}</Td>
            <Td className="text-right">
              <RateText rate={l.rate} />
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export default function ReportsPage() {
  const { data: schools } = useApiData(() => api.get<School[]>("/schools"), []);
  const [opts, setOpts] = useState<Options>({ type: "class-week", schoolId: "", campusId: "", classId: "", week: today(), month: currentMonth(), threshold: 80 });
  const { data: classes } = useApiData(() => (opts.schoolId ? api.get<SchoolClass[]>(`/schools/${opts.schoolId}/classes`) : []), [opts.schoolId]);
  const [report, setReport] = useState<ShownReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opts.schoolId && schools?.length) setOpts((o) => ({ ...o, schoolId: String(schools[0].id) }));
  }, [schools, opts.schoolId]);

  const school = schools?.find((s) => String(s.id) === opts.schoolId);
  const needsClass = opts.type.startsWith("class");
  const range = useMemo<DateRange>(() => (opts.type === "class-week" ? weekRange(opts.week) : monthRange(opts.month)), [opts.type, opts.week, opts.month]);

  const request = (): [string, Query] => {
    if (needsClass) return [`/reports/classes/${opts.classId}`, range];
    if (opts.type === "school") return [`/reports/schools/${opts.schoolId}`, { ...range, campus_id: opts.campusId }];
    return [`/reports/schools/${opts.schoolId}/frequent-absence`, { ...range, campus_id: opts.campusId, threshold: opts.threshold }];
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const [path, query] = request();
      setReport({ type: opts.type, data: await api.get(path, query) } as ShownReport);
    } catch (err) {
      setError(errorMessage(err));
      setReport(null);
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const [path, query] = request();
    api.download(path, { ...query, format: "csv" }, "attendance-report.csv").catch((err: unknown) => setError(errorMessage(err)));
  };

  const set = (key: keyof Options) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setOpts({ ...opts, [key]: e.target.value, ...(key === "schoolId" ? { campusId: "", classId: "" } : key === "campusId" ? { classId: "" } : {}) });
    setReport(null);
  };
  const ready = opts.schoolId && (!needsClass || opts.classId);

  return (
    <>
      <PageHeader title="Reports" subtitle="Weekly and monthly attendance, by class or by school" />

      <Card className="mb-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Select label="Report" value={opts.type} onChange={set("type")}>
            {REPORTS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
          <Select label="School" value={opts.schoolId} onChange={set("schoolId")}>
            {schools?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          {school && school.campuses.length > 1 && (
            <Select label="Campus" value={opts.campusId} onChange={set("campusId")}>
              <option value="">All campuses</option>
              {school.campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          {needsClass && (
            <Select label="Class" value={opts.classId} onChange={set("classId")}>
              <option value="">Choose a class</option>
              {classes?.filter(atCampus(Number(opts.campusId) || null)).map((c) => (
                <option key={c.id} value={c.id}>
                  {school ? classLabel(c, school) : c.name}
                </option>
              ))}
            </Select>
          )}
          {opts.type === "class-week" ? (
            <Input label="Week of" type="date" value={opts.week} onChange={set("week")} hint={`${formatDate(range.from)} – ${formatDate(range.to)}`} />
          ) : (
            <Input label="Month" type="month" value={opts.month} onChange={set("month")} />
          )}
          {opts.type === "absence" && <Input label="Below (%)" type="number" min="1" max="100" value={opts.threshold} onChange={set("threshold")} />}
        </div>
        <div className="mt-4 flex gap-2">
          <Button onClick={run} loading={busy} disabled={!ready}>
            Show report
          </Button>
          <Button variant="secondary" onClick={exportCsv} disabled={!ready}>
            Download for Excel
          </Button>
        </div>
      </Card>

      <Alert className="mb-4">{error}</Alert>

      {busy && !report && (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      )}

      {report && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">
              {report.data.class?.name || report.data.school?.name} · {formatDate(report.data.from)} – {formatDate(report.data.to)}
            </h2>
            {report.data.totals && (
              <p className="text-sm text-fg-secondary">
                Overall <RateText rate={report.data.totals.rate} /> · {report.data.totals.present} present · {report.data.totals.absent} absent ·{" "}
                {report.data.totals.excused} excused
              </p>
            )}
          </div>
          {report.type === "class-week" && <ClassWeekTable data={report.data} />}
          {report.type === "class-month" && <ClassMonthTable data={report.data} />}
          {report.type === "school" && <SchoolTable data={report.data} />}
          {report.type === "absence" && <AbsenceTable data={report.data} />}
          <p className="text-xs text-fg-secondary">Rate = days present ÷ days with a register. Excused days count against the rate.</p>
        </div>
      )}
    </>
  );
}
