import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  RotateCcw,
  Upload,
  UserCog,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { anim, wait } from "@/components/Instructor/animations";

/* =========================================================
   Types & config
   ========================================================= */
type ImportType = "students" | "instructors" | "courses";
type Phase = "idle" | "ready" | "importing" | "done";

interface TypeConfig {
  label: string;
  icon: typeof Users;
  iconColor: string;
  iconBg: string;
  columns: string[];
  sample: string[];
}

const typeConfig: Record<ImportType, TypeConfig> = {
  students: {
    label: "Students",
    icon: Users,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-100",
    columns: ["student_id", "full_name", "email", "program", "semester"],
    sample: ["S2024001", "Rahim Uddin", "rahim@university.edu", "BSc in Computer Science", "Year 1 · Semester 1"],
  },
  instructors: {
    label: "Instructors",
    icon: UserCog,
    iconColor: "text-purple-600",
    iconBg: "bg-purple-100",
    columns: ["employee_id", "full_name", "email", "department", "designation"],
    sample: ["E1001", "Dr. Karim Hossain", "karim@university.edu", "Computer Science", "Associate Professor"],
  },
  courses: {
    label: "Courses",
    icon: FileText,
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
    columns: ["course_code", "course_name", "credits", "department", "semester"],
    sample: ["CS301", "Operating Systems", "3", "Computer Science", "Year 2 · Semester 1"],
  },
};

interface ParsedRow {
  line: number;
  values: string[];
  errors: string[];
}

interface ParsedFile {
  rows: ParsedRow[];
  fileError: string;
  previewable: boolean;
}

interface HistoryItem {
  id: number;
  type: ImportType;
  file: string;
  imported: number;
  failed: number;
  when: string;
}

const MAX_SIZE = 5 * 1024 * 1024;

const initialHistory: HistoryItem[] = [
  { id: 1, type: "students", file: "cs_batch_2024.csv", imported: 118, failed: 2, when: "Yesterday, 4:20 PM" },
  { id: 2, type: "courses", file: "spring_courses.csv", imported: 24, failed: 0, when: "3 days ago" },
  { id: 3, type: "instructors", file: "new_faculty.xlsx", imported: 9, failed: 1, when: "Last week" },
];

/* =========================================================
   Helpers
   ========================================================= */
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function validateFile(text: string, type: ImportType): ParsedFile {
  const cfg = typeConfig[type];
  const table = parseCSV(text);

  if (table.length === 0) return { rows: [], fileError: "The file is empty.", previewable: true };

  const headers = table[0].map((h) => h.trim().toLowerCase());
  const missing = cfg.columns.filter((c) => !headers.includes(c));
  if (missing.length)
    return { rows: [], fileError: `Missing column(s): ${missing.join(", ")}. Download the template to see the format.`, previewable: true };

  const idx = cfg.columns.map((c) => headers.indexOf(c));

  const rows: ParsedRow[] = table.slice(1).map((r, i) => {
    const values = idx.map((j) => (r[j] ?? "").trim());
    const errors: string[] = [];

    cfg.columns.forEach((col, k) => {
      if (!values[k]) errors.push(`${col} is required`);
    });

    const emailIdx = cfg.columns.indexOf("email");
    if (emailIdx >= 0 && values[emailIdx] && !/^\S+@\S+\.\S+$/.test(values[emailIdx])) errors.push("Invalid email");

    const creditsIdx = cfg.columns.indexOf("credits");
    if (creditsIdx >= 0 && values[creditsIdx] && !(Number(values[creditsIdx]) >= 1)) errors.push("Credits must be a number ≥ 1");

    return { line: i + 2, values, errors };
  });

  return {
    rows,
    fileError: rows.length === 0 ? "No data rows found below the header." : "",
    previewable: true,
  };
}

function downloadTemplate(type: ImportType) {
  const cfg = typeConfig[type];
  const csv = `${cfg.columns.join(",")}\n${cfg.sample.map((s) => `"${s}"`).join(",")}\n`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${type}_import_template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const formatSize = (b: number) => (b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/* =========================================================
   Page
   ========================================================= */
export default function AdminBulkImport() {
  const [type, setType] = useState<ImportType>("students");
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedFile | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ imported: number; failed: number } | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(initialHistory);
  const inputRef = useRef<HTMLInputElement>(null);

  const cfg = typeConfig[type];

  const reset = () => {
    setFile(null);
    setParsed(null);
    setPhase("idle");
    setProgress(0);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const changeType = (t: ImportType) => {
    if (phase === "importing") return;
    setType(t);
    reset();
  };

  const handleFile = async (f: File | undefined) => {
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";

    if (!["csv", "xlsx", "xls"].includes(ext)) {
      toast.error("Only CSV or Excel files are supported");
      return;
    }
    if (f.size > MAX_SIZE) {
      toast.error("File is too large (max 5 MB)");
      return;
    }

    setFile(f);
    setResult(null);

    if (ext === "csv") {
      setParsed(validateFile(await f.text(), type));
    } else {
      // Excel preview-er jonno `xlsx` package lagbe. Ekhon file ta server-e validate hobe dhore nicchi.
      setParsed({ rows: [], fileError: "", previewable: false });
    }
    setPhase("ready");
  };

  const validRows = parsed?.rows.filter((r) => r.errors.length === 0) ?? [];
  const invalidRows = parsed?.rows.filter((r) => r.errors.length > 0) ?? [];
  const canImport = !!parsed && !parsed.fileError && (parsed.previewable ? validRows.length > 0 : true);

  const startImport = async () => {
    if (!file || !parsed) return;
    setPhase("importing");
    setProgress(0);

    for (let i = 1; i <= 10; i++) {
      await wait(220);
      setProgress(i * 10);
    }

    const imported = parsed.previewable ? validRows.length : 0;
    const failed = parsed.previewable ? invalidRows.length : 0;
    setResult({ imported, failed });
    setHistory((h) => [{ id: Date.now(), type, file: file.name, imported, failed, when: "Just now" }, ...h]);
    setPhase("done");
    toast.success(parsed.previewable ? `${imported} ${cfg.label.toLowerCase()} imported` : "File uploaded for processing");
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes abi-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="abi-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div style={anim("abi-fade-up", 0)}>
        <h3 className="text-lg text-gray-900">Bulk Import</h3>
        <p className="mt-1 text-sm text-gray-600">Import students, instructors, or courses using CSV/Excel files</p>
      </div>

      {/* Step 1 – type */}
      <div style={anim("abi-fade-up", 80)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-6">
            <h4 className="mb-4 text-[17px] text-gray-900">Select Import Type</h4>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {(Object.keys(typeConfig) as ImportType[]).map((k) => {
                const c = typeConfig[k];
                const Icon = c.icon;
                const active = type === k;
                return (
                  <button
                    key={k}
                    onClick={() => changeType(k)}
                    disabled={phase === "importing"}
                    className={`group flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 px-4 py-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 ${
                      active
                        ? "border-blue-500 bg-blue-50/60 shadow-md shadow-blue-600/10"
                        : "border-gray-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${c.iconBg} ${c.iconColor}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className={`text-[15px] ${active ? "font-medium text-blue-700" : "text-gray-800"}`}>{c.label}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Step 2 – template */}
      <div style={anim("abi-fade-up", 160)}>
        <div className="flex flex-col gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[15px] text-gray-900">Download Template</p>
              <p className="mt-0.5 text-sm text-blue-700">Use our template to ensure your data is formatted correctly</p>
              <p className="mt-2 flex flex-wrap gap-1.5">
                {cfg.columns.map((c) => (
                  <Badge key={c} variant="outline" className="border-blue-200 bg-white font-mono text-[11px] font-normal text-blue-700">
                    {c}
                  </Badge>
                ))}
              </p>
            </div>
          </div>
          <Button
            onClick={() => downloadTemplate(type)}
            className="h-11 shrink-0 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700"
          >
            <Download className="mr-2 h-4 w-4" />
            Download Template
          </Button>
        </div>
      </div>

      {/* Step 3 – upload / preview / result */}
      <div style={anim("abi-fade-up", 240)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-6">
            <h4 className="mb-4 text-[17px] text-gray-900">Upload File</h4>

            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />

            {/* idle: dropzone */}
            {phase === "idle" && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-all duration-300 ${
                  dragging ? "scale-[1.01] border-blue-500 bg-blue-50" : "border-gray-300 bg-gray-50/50"
                }`}
              >
                <div
                  className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl transition-all duration-300 ${
                    dragging ? "-translate-y-1 bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  <Upload className="h-8 w-8" />
                </div>
                <p className="text-[15px] text-gray-900">
                  {dragging ? "Release to upload" : "Drop your CSV or Excel file here"}
                </p>
                <p className="mt-1 text-sm text-gray-500">or click to browse · max 5 MB</p>
                <Button
                  onClick={() => inputRef.current?.click()}
                  className="mt-5 h-11 cursor-pointer bg-blue-600 px-6 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700"
                >
                  Select File
                </Button>
              </div>
            )}

            {/* ready / importing: file + preview */}
            {(phase === "ready" || phase === "importing") && file && parsed && (
              <div className="space-y-5">
                {/* file chip */}
                <div className="flex items-center gap-3 rounded-xl border bg-gray-50 px-4 py-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${cfg.iconBg} ${cfg.iconColor}`}>
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-gray-900">{file.name}</p>
                    <p className="text-xs text-gray-500">{formatSize(file.size)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={phase === "importing"}
                    onClick={reset}
                    aria-label="Remove file"
                    className="cursor-pointer text-gray-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* file-level error */}
                {parsed.fileError && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {parsed.fileError}
                  </div>
                )}

                {/* excel – no preview */}
                {!parsed.previewable && (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    Preview is available for CSV files only. This Excel file will be validated while importing.
                  </div>
                )}

                {/* CSV preview */}
                {parsed.previewable && !parsed.fileError && (
                  <>
                    <div className="flex flex-wrap gap-3">
                      <Badge variant="outline" className="h-8 border-gray-200 px-3 text-gray-700">
                        {parsed.rows.length} rows
                      </Badge>
                      <Badge className="h-8 bg-green-100 px-3 text-green-700 hover:bg-green-100">
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        {validRows.length} valid
                      </Badge>
                      {invalidRows.length > 0 && (
                        <Badge className="h-8 bg-red-100 px-3 text-red-700 hover:bg-red-100">
                          <AlertCircle className="mr-1.5 h-3.5 w-3.5" />
                          {invalidRows.length} with errors
                        </Badge>
                      )}
                    </div>

                    <div className="overflow-x-auto rounded-xl border">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                          <tr>
                            <th className="px-4 py-3 font-medium">#</th>
                            {cfg.columns.map((c) => (
                              <th key={c} className="px-4 py-3 font-medium">
                                {c.replace("_", " ")}
                              </th>
                            ))}
                            <th className="px-4 py-3 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {parsed.rows.slice(0, 5).map((r) => (
                            <tr key={r.line} className={r.errors.length ? "bg-red-50/50" : "hover:bg-gray-50"}>
                              <td className="px-4 py-3 text-gray-400">{r.line}</td>
                              {r.values.map((v, i) => (
                                <td key={i} className="max-w-[180px] truncate px-4 py-3 text-gray-800">
                                  {v || <span className="text-red-400">—</span>}
                                </td>
                              ))}
                              <td className="px-4 py-3">
                                {r.errors.length ? (
                                  <span className="text-xs text-red-600">{r.errors[0]}</span>
                                ) : (
                                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {parsed.rows.length > 5 && (
                        <p className="border-t bg-gray-50 px-4 py-2 text-xs text-gray-500">
                          Showing first 5 of {parsed.rows.length} rows
                        </p>
                      )}
                    </div>

                    {invalidRows.length > 0 && (
                      <div className="rounded-xl border border-red-200 bg-red-50/60 p-4">
                        <p className="mb-2 text-sm font-medium text-red-700">Rows with errors will be skipped</p>
                        <ul className="max-h-32 space-y-1 overflow-y-auto text-xs text-red-600">
                          {invalidRows.slice(0, 20).map((r) => (
                            <li key={r.line}>
                              Line {r.line}: {r.errors.join(", ")}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {/* progress */}
                {phase === "importing" && (
                  <div>
                    <div className="mb-2 flex justify-between text-sm text-gray-600">
                      <span>Importing {cfg.label.toLowerCase()}...</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-all duration-200"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* actions */}
                <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                  <Button variant="outline" disabled={phase === "importing"} onClick={reset} className="h-11 cursor-pointer">
                    Cancel
                  </Button>
                  <Button
                    disabled={!canImport || phase === "importing"}
                    onClick={startImport}
                    className="h-11 cursor-pointer bg-blue-600 px-6 text-white shadow-md shadow-blue-600/20 hover:bg-blue-700"
                  >
                    {phase === "importing" ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Importing...
                      </>
                    ) : parsed.previewable ? (
                      `Import ${validRows.length} ${cfg.label}`
                    ) : (
                      `Import ${cfg.label}`
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* done */}
            {phase === "done" && result && (
              <div className="flex flex-col items-center py-10 text-center" style={anim("abi-fade-up", 0)}>
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-green-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h4 className="text-lg text-gray-900">Import complete</h4>
                <p className="mt-1 text-sm text-gray-500">
                  {parsed?.previewable
                    ? `${result.imported} ${cfg.label.toLowerCase()} imported${result.failed ? `, ${result.failed} skipped due to errors` : ""}.`
                    : "Your file was uploaded and is being processed."}
                </p>
                <Button
                  onClick={reset}
                  className="mt-5 h-11 cursor-pointer bg-blue-600 px-6 text-white hover:bg-blue-700"
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Import another file
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent imports */}
      <div style={anim("abi-fade-up", 320)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <History className="h-5 w-5 text-gray-500" />
              <h4 className="text-[17px] text-gray-900">Recent Imports</h4>
            </div>
            <div className="divide-y">
              {history.slice(0, 5).map((h) => {
                const c = typeConfig[h.type];
                const Icon = c.icon;
                return (
                  <div key={h.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${c.iconBg} ${c.iconColor}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-gray-900">{h.file}</p>
                      <p className="text-xs text-gray-500">
                        {c.label} · {h.when}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Badge className="bg-green-100 text-green-700 hover:bg-green-100">{h.imported} imported</Badge>
                      {h.failed > 0 && <Badge className="bg-red-100 text-red-700 hover:bg-red-100">{h.failed} failed</Badge>}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}