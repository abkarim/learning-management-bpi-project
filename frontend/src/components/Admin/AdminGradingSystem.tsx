import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Calculator,
  Download,
  Search,
  SearchX,
  TrendingUp,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { anim } from "@/components/Instructor/animations";

/* =========================================================
   Types & data
   ========================================================= */
interface GradeRow {
  grade: string;
  min: number;
  max: number;
  points: number;
  pass: boolean;
}

interface Student {
  id: number;
  name: string;
  theory: number;
  practical: number;
  coop: number;
}

type StatusFilter = "all" | "pass" | "fail";

const gradeScale: GradeRow[] = [
  { grade: "A+", min: 95, max: 100, points: 4.0, pass: true },
  { grade: "A", min: 90, max: 94, points: 4.0, pass: true },
  { grade: "A-", min: 85, max: 89, points: 3.7, pass: true },
  { grade: "B+", min: 80, max: 84, points: 3.3, pass: true },
  { grade: "B", min: 75, max: 79, points: 3.0, pass: true },
  { grade: "C", min: 74, max: 74, points: 2.0, pass: true },
  { grade: "F", min: 0, max: 73, points: 0.0, pass: false },
];

const components = [
  { key: "theory", label: "Theoretical", percent: 30, points: 30, text: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200", bar: "bg-blue-500" },
  { key: "practical", label: "Practical", percent: 40, points: 40, text: "text-green-600", bg: "bg-green-50", border: "border-green-200", bar: "bg-green-500" },
  { key: "coop", label: "Cooperative", percent: 30, points: 30, text: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200", bar: "bg-purple-500" },
] as const;

const students: Student[] = [
  { id: 1, name: "Mike Johnson", theory: 28, practical: 36, coop: 27 },
  { id: 2, name: "Emily Davis", theory: 25, practical: 38, coop: 28 },
  { id: 3, name: "Robert Wilson", theory: 22, practical: 30, coop: 20 },
  { id: 4, name: "Sarah Ahmed", theory: 29, practical: 39, coop: 29 },
  { id: 5, name: "Tanvir Hasan", theory: 26, practical: 33, coop: 22 },
  { id: 6, name: "Nusrat Jahan", theory: 24, practical: 32, coop: 24 },
  { id: 7, name: "Imran Khan", theory: 27, practical: 35, coop: 26 },
  { id: 8, name: "Farhana Akter", theory: 23, practical: 31, coop: 21 },
  { id: 9, name: "Rafi Chowdhury", theory: 21, practical: 29, coop: 24 },
  { id: 10, name: "Mahin Islam", theory: 18, practical: 25, coop: 15 },
];

/* =========================================================
   Helpers
   ========================================================= */
const total = (s: Student) => s.theory + s.practical + s.coop;
const gradeFor = (score: number) => gradeScale.find((g) => score >= g.min && score <= g.max) ?? gradeScale[gradeScale.length - 1];

const gradeStyle = (g: string) =>
  g.startsWith("A")
    ? "bg-green-100 text-green-700"
    : g.startsWith("B")
    ? "bg-blue-100 text-blue-700"
    : g === "C"
    ? "bg-amber-100 text-amber-700"
    : "bg-red-100 text-red-600";

function GradeBadge({ grade }: { grade: string }) {
  return (
    <span className={`inline-flex min-w-9 items-center justify-center rounded-md px-2.5 py-1 text-sm font-medium ${gradeStyle(grade)}`}>
      {grade}
    </span>
  );
}

function CountUp({ to, decimals = 0, suffix = "", duration = 1200 }: { to: number; decimals?: number; suffix?: string; duration?: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);

  return (
    <>
      {value.toFixed(decimals)}
      {suffix}
    </>
  );
}

/* =========================================================
   Page
   ========================================================= */
export default function AdminGradingSystem() {
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 150);
    return () => clearTimeout(t);
  }, []);

  /* ----- stats (student list theke calculate hoy) ----- */
  const stats = useMemo(() => {
    const totals = students.map(total);
    const avg = totals.reduce((a, b) => a + b, 0) / totals.length;
    const passed = totals.filter((t) => gradeFor(t).pass).length;
    return {
      count: students.length,
      passRate: (passed / students.length) * 100,
      avgScore: avg,
      avgGrade: gradeFor(Math.round(avg)).grade,
    };
  }, []);

  const filtered = useMemo(
    () =>
      students.filter((s) => {
        const g = gradeFor(total(s));
        if (status === "pass" && !g.pass) return false;
        if (status === "fail" && g.pass) return false;
        return s.name.toLowerCase().includes(query.trim().toLowerCase());
      }),
    [query, status]
  );

  const exportGrades = () => {
    const header = "Student,Theoretical (30),Practical (40),Cooperative (30),Total (100),Grade,Status";
    const lines = filtered.map((s) => {
      const g = gradeFor(total(s));
      return `"${s.name}",${s.theory},${s.practical},${s.coop},${total(s)},${g.grade},${g.pass ? "Pass" : "Fail"}`;
    });
    const url = URL.createObjectURL(new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "student_grades.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} student grade(s)`);
  };

  const statCards = [
    { label: "Total Students", icon: Users, color: "text-blue-600", bg: "bg-blue-100", value: <CountUp to={stats.count} /> },
    { label: "Pass Rate", icon: Award, color: "text-green-600", bg: "bg-green-100", value: <CountUp to={stats.passRate} suffix="%" /> },
    { label: "Average Grade", icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-100", value: stats.avgGrade },
    { label: "Average Score", icon: Calculator, color: "text-orange-600", bg: "bg-orange-100", value: <CountUp to={stats.avgScore} decimals={1} /> },
  ];

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes ags-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes ags-pop { 0% { opacity: 0; transform: scale(.6) } 70% { transform: scale(1.12) } 100% { opacity: 1; transform: scale(1) } }
        @media (prefers-reduced-motion: reduce) { [style*="ags-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div style={anim("ags-fade-up", 0)}>
        <h3 className="text-lg text-gray-900">Grading System</h3>
        <p className="mt-1 text-sm text-gray-600">Configure grading scales and manage student assessments</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={anim("ags-fade-up", 80 + i * 80)}>
              <Card className="group gap-0 overflow-hidden py-0 transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10">
                <CardContent className="flex items-center gap-4 p-5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${s.bg} ${s.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{s.label}</p>
                    <p className={`mt-0.5 text-2xl font-semibold ${s.color}`}>{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Grade scale */}
      <div style={anim("ags-fade-up", 400)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-6">
            <h4 className="mb-4 text-[17px] text-gray-900">Grade Scale Configuration</h4>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-700">
                  <tr>
                    <th className="rounded-l-lg px-4 py-3 font-semibold">Grade</th>
                    <th className="px-4 py-3 font-semibold">Range</th>
                    <th className="px-4 py-3 font-semibold">Scale</th>
                    <th className="px-4 py-3 font-semibold">Grade Points</th>
                    <th className="rounded-r-lg px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {gradeScale.map((g, i) => (
                    <tr
                      key={g.grade}
                      style={anim("ags-fade-up", 500 + i * 70)}
                      className="border-b transition-colors last:border-0 hover:bg-blue-50/50"
                    >
                      <td className="px-4 py-3.5">
                        <GradeBadge grade={g.grade} />
                      </td>
                      <td className="px-4 py-3.5 text-gray-800">
                        {g.min === g.max ? `${g.min}%` : `${g.min}% - ${g.max}%`}
                      </td>
                      <td className="w-56 px-4 py-3.5">
                        <div className="relative h-2 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className={`absolute inset-y-0 rounded-full transition-all duration-1000 ease-out ${
                              g.pass ? "bg-gradient-to-r from-blue-400 to-indigo-500" : "bg-gradient-to-r from-red-400 to-rose-500"
                            }`}
                            style={{
                              left: `${g.min}%`,
                              width: ready ? `${Math.max(g.max - g.min + 1, 2)}%` : "0%",
                              transitionDelay: `${700 + i * 90}ms`,
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-gray-800">{g.points.toFixed(1)}</td>
                      <td className={`px-4 py-3.5 font-medium ${g.pass ? "text-green-600" : "text-red-600"}`}>
                        {g.pass ? "Pass" : "Fail"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assessment components */}
      <div style={anim("ags-fade-up", 500)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-6">
            <h4 className="mb-4 text-[17px] text-gray-900">Assessment Components</h4>

            {/* stacked distribution bar */}
            <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-gray-100">
              {components.map((c, i) => (
                <div
                  key={c.key}
                  className={`h-full transition-all duration-1000 ease-out ${c.bar}`}
                  style={{ width: ready ? `${c.percent}%` : "0%", transitionDelay: `${i * 200}ms` }}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {components.map((c, i) => (
                <div
                  key={c.key}
                  style={anim("ags-fade-up", 650 + i * 100)}
                  className={`group rounded-xl border p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg ${c.bg} ${c.border}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${c.text}`}>
                      <Calculator className="h-5 w-5" />
                    </div>
                    <div>
                      <p className={`text-[16px] ${c.text}`}>{c.label}</p>
                      <p className={`text-sm opacity-80 ${c.text}`}>{c.percent}%</p>
                    </div>
                  </div>
                  <div className="mt-5 text-center">
                    <p className={`text-4xl font-bold ${c.text}`}>
                      <CountUp to={c.points} />
                    </p>
                    <p className={`mt-1 text-sm ${c.text}`}>Total Points</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-gray-50 px-5 py-4">
              <span className="text-[15px] font-medium text-gray-900">Total Assessment Points</span>
              <span className="text-2xl font-bold text-gray-900">
                <CountUp to={components.reduce((s, c) => s + c.points, 0)} />
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Student grades */}
      <div style={anim("ags-fade-up", 650)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-6">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <h4 className="text-[17px] text-gray-900">Student Grades</h4>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search student..."
                    className="h-10 w-full pl-9 sm:w-56"
                  />
                </div>
                <Select value={status} onValueChange={(v) => setStatus((v ?? "all") as StatusFilter)}>
                  <SelectTrigger className="h-10 w-full sm:w-36">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="pass">Pass</SelectItem>
                    <SelectItem value="fail">Fail</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={exportGrades}
                  disabled={filtered.length === 0}
                  className="group h-10 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700"
                >
                  <Download className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" />
                  Export Grades
                </Button>
              </div>
            </div>

            {filtered.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-700">
                    <tr>
                      <th className="rounded-l-lg px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 text-center font-semibold">Theoretical<br /><span className="text-xs font-normal text-gray-500">(30)</span></th>
                      <th className="px-4 py-3 text-center font-semibold">Practical<br /><span className="text-xs font-normal text-gray-500">(40)</span></th>
                      <th className="px-4 py-3 text-center font-semibold">Cooperative<br /><span className="text-xs font-normal text-gray-500">(30)</span></th>
                      <th className="px-4 py-3 text-center font-semibold">Total<br /><span className="text-xs font-normal text-gray-500">(100)</span></th>
                      <th className="px-4 py-3 text-center font-semibold">Grade</th>
                      <th className="rounded-r-lg px-4 py-3 text-center font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, i) => {
                      const t = total(s);
                      const g = gradeFor(t);
                      return (
                        <tr
                          key={s.id}
                          style={anim("ags-fade-up", i * 60, 450)}
                          className="group border-b transition-colors last:border-0 hover:bg-blue-50/50"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm text-blue-600 transition-transform duration-300 group-hover:scale-110">
                                {s.name[0]}
                              </div>
                              <span className="text-gray-900">{s.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center text-gray-800">{s.theory}</td>
                          <td className="px-4 py-3.5 text-center text-gray-800">{s.practical}</td>
                          <td className="px-4 py-3.5 text-center text-gray-800">{s.coop}</td>
                          <td className="px-4 py-3.5">
                            <div className="mx-auto w-24">
                              <p className="text-center font-semibold text-gray-900">{t}</p>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                                <div
                                  className={`h-full rounded-full transition-all duration-1000 ease-out ${
                                    g.pass ? "bg-gradient-to-r from-blue-400 to-indigo-500" : "bg-gradient-to-r from-red-400 to-rose-500"
                                  }`}
                                  style={{ width: ready ? `${t}%` : "0%", transitionDelay: `${800 + i * 60}ms` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span style={anim("ags-pop", 700 + i * 60, 500)} className="inline-block">
                              <GradeBadge grade={g.grade} />
                            </span>
                          </td>
                          <td className={`px-4 py-3.5 text-center font-medium ${g.pass ? "text-green-600" : "text-red-600"}`}>
                            {g.pass ? "Pass" : "Fail"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={anim("ags-fade-up", 0)} className="flex flex-col items-center py-14 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                  <SearchX className="h-8 w-8" />
                </div>
                <h4 className="text-lg font-medium text-gray-900">No students found</h4>
                <p className="mt-1 text-sm text-gray-500">Try a different name or status filter.</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setStatus("all");
                  }}
                  className="mt-5 cursor-pointer"
                >
                  Clear filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}