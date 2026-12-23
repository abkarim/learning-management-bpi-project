import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Check,
  Loader2,
  Pencil,
  Plus,
  Target,
  Trash2,
  TrendingUp,
  Users,
  Award,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { anim, wait } from "@/components/Instructor/animations";

/* =========================================================
   Types & data
   ========================================================= */
type Category = "Technical" | "Professional" | "Cognitive";
type CatFilter = "all" | Category;

interface Competency {
  id: number;
  name: string;
  short: string;
  category: Category;
  description: string;
  target: number;
  attained: number;
  /** Beginner, Developing, Proficient, Expert */
  dist: [number, number, number, number];
}

interface FormValues {
  name: string;
  category: Category;
  description: string;
  target: number;
}

interface AtRisk {
  id: number;
  name: string;
  program: string;
  competency: string;
  score: number;
}

const catStyle: Record<Category, string> = {
  Technical: "bg-blue-100 text-blue-700",
  Professional: "bg-purple-100 text-purple-700",
  Cognitive: "bg-orange-100 text-orange-700",
};

const levels = [
  { label: "Beginner", bar: "bg-gray-300" },
  { label: "Developing", bar: "bg-amber-400" },
  { label: "Proficient", bar: "bg-blue-500" },
  { label: "Expert", bar: "bg-green-500" },
];

const initialCompetencies: Competency[] = [
  { id: 1, name: "Programming Fundamentals", short: "Programming", category: "Technical", description: "Syntax, control flow, functions and basic problem decomposition", target: 75, attained: 82, dist: [10, 34, 68, 44] },
  { id: 2, name: "Web Development", short: "Web Dev", category: "Technical", description: "Building responsive, accessible front-end and back-end applications", target: 75, attained: 68, dist: [22, 48, 58, 28] },
  { id: 3, name: "Database Systems", short: "Database", category: "Technical", description: "Relational modeling, normalization and SQL querying", target: 70, attained: 74, dist: [14, 40, 62, 40] },
  { id: 4, name: "Problem Solving", short: "Problem Solving", category: "Cognitive", description: "Analyzing problems and designing efficient algorithmic solutions", target: 80, attained: 71, dist: [20, 52, 56, 28] },
  { id: 5, name: "Critical Thinking", short: "Critical Thinking", category: "Cognitive", description: "Evaluating evidence and making reasoned technical decisions", target: 70, attained: 76, dist: [12, 38, 66, 40] },
  { id: 6, name: "Communication", short: "Communication", category: "Professional", description: "Clear written, verbal and presentation skills", target: 70, attained: 79, dist: [8, 30, 70, 48] },
  { id: 7, name: "Teamwork", short: "Teamwork", category: "Professional", description: "Collaboration, code review and shared ownership of results", target: 75, attained: 84, dist: [6, 22, 66, 62] },
];

const atRisk: AtRisk[] = [
  { id: 1, name: "Mahin Islam", program: "BSc in Computer Science", competency: "Problem Solving", score: 42 },
  { id: 2, name: "Robert Wilson", program: "BSc in Information Technology", competency: "Web Development", score: 48 },
  { id: 3, name: "Rafi Chowdhury", program: "BSc in Computer Science", competency: "Problem Solving", score: 55 },
  { id: 4, name: "Farhana Akter", program: "BSc in Information Technology", competency: "Web Development", score: 58 },
];

/* =========================================================
   Radar chart (SVG)
   ========================================================= */
const CX = 170;
const CY = 150;
const R = 100;

function point(i: number, n: number, value: number): [number, number] {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
  const r = (R * value) / 100;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
}

function Radar({ items, ready }: { items: Competency[]; ready: boolean }) {
  const n = items.length;
  const poly = (vals: number[]) => vals.map((v, i) => point(i, n, v).join(",")).join(" ");

  return (
    <svg viewBox="0 0 340 300" className="mx-auto h-auto w-full max-w-md" role="img" aria-label="Competency radar chart">
      {[25, 50, 75, 100].map((ring) => (
        <polygon key={ring} points={poly(items.map(() => ring))} fill="none" stroke="#e5e7eb" strokeWidth={1} />
      ))}
      {items.map((_, i) => {
        const [x, y] = point(i, n, 100);
        return <line key={i} x1={CX} y1={CY} x2={x} y2={y} stroke="#e5e7eb" strokeWidth={1} />;
      })}

      <g style={{ transformOrigin: `${CX}px ${CY}px`, transform: ready ? "scale(1)" : "scale(0)", transition: "transform 1s cubic-bezier(.2,.8,.2,1)" }}>
        <polygon points={poly(items.map((c) => c.target))} fill="none" stroke="#a855f7" strokeWidth={1.5} strokeDasharray="4 4" />
        <polygon points={poly(items.map((c) => c.attained))} fill="rgba(59,130,246,.22)" stroke="#2563eb" strokeWidth={2} />
        {items.map((c, i) => {
          const [x, y] = point(i, n, c.attained);
          return <circle key={c.id} cx={x} cy={y} r={3.5} fill="#2563eb" />;
        })}
      </g>

      {items.map((c, i) => {
        const [x, y] = point(i, n, 100);
        const dx = x - CX;
        const lx = CX + (dx * (R + 22)) / R;
        const ly = CY + ((y - CY) * (R + 22)) / R;
        const anchor = Math.abs(dx) < 8 ? "middle" : dx > 0 ? "start" : "end";
        return (
          <text key={c.id} x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" fontSize={11} fill="#4b5563">
            {c.short}
          </text>
        );
      })}
    </svg>
  );
}

/* =========================================================
   Competency card
   ========================================================= */
function CompetencyCard({
  c,
  index,
  removing,
  onEdit,
  onDelete,
}: {
  c: Competency;
  index: number;
  removing: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 250 + Math.min(index, 8) * 80);
    return () => clearTimeout(t);
  }, [index]);

  const total = c.dist.reduce((a, b) => a + b, 0);
  const onTrack = c.attained >= c.target;

  return (
    <div style={anim("act-fade-up", 60 + Math.min(index, 8) * 80)}>
      <Card
        className={`group relative gap-0 overflow-hidden py-0 transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10 ${
          removing ? "pointer-events-none scale-90 opacity-0" : ""
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-transform duration-500 group-hover:scale-x-100" />
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="text-[17px] leading-snug text-gray-900 transition-colors group-hover:text-blue-700">{c.name}</h4>
              <span className={`mt-2 inline-block rounded-md px-2.5 py-1 text-xs ${catStyle[c.category]}`}>{c.category}</span>
            </div>
            <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs ${onTrack ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
              {onTrack ? "On track" : "Needs attention"}
            </span>
          </div>
          <p className="mt-3 line-clamp-2 min-h-10 text-sm text-gray-600">{c.description}</p>

          {/* attainment */}
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-gray-600">Attainment</span>
              <span className="font-semibold text-gray-900">
                {c.attained}% <span className="font-normal text-gray-400">/ target {c.target}%</span>
              </span>
            </div>
            <div className="relative h-2.5 rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-out ${onTrack ? "bg-gradient-to-r from-blue-500 to-indigo-500" : "bg-gradient-to-r from-amber-400 to-red-500"}`}
                style={{ width: on ? `${c.attained}%` : "0%" }}
              />
              <div className="absolute -top-1 w-0.5 rounded bg-purple-500" style={{ left: `${c.target}%`, height: "18px" }} title={`Target ${c.target}%`} />
            </div>
          </div>

          {/* distribution */}
          <div className="mt-5">
            <p className="mb-1.5 text-sm text-gray-600">Student levels</p>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-100">
              {c.dist.map((n, i) => (
                <div
                  key={levels[i].label}
                  className={`h-full transition-all duration-1000 ease-out ${levels[i].bar}`}
                  style={{ width: on && total ? `${(n / total) * 100}%` : "0%", transitionDelay: `${i * 120}ms` }}
                  title={`${levels[i].label}: ${n}`}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
              {c.dist.map((n, i) => (
                <span key={levels[i].label} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${levels[i].bar}`} />
                  {levels[i].label} {n}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 flex gap-2 border-t pt-5">
            <Button onClick={onEdit} className="h-10 flex-1 cursor-pointer bg-blue-50 text-blue-600 shadow-none transition-all hover:bg-blue-100">
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onDelete}
              aria-label="Delete"
              className="h-10 w-10 shrink-0 cursor-pointer border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* =========================================================
   Add / Edit dialog
   ========================================================= */
function CompetencyFormDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Competency | null;
  onSave: (v: FormValues) => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [category, setCategory] = useState<Category>(editing?.category ?? "Technical");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [target, setTarget] = useState(String(editing?.target ?? 75));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
    name: name.trim().length < 3 ? "Enter a name (3+ characters)" : "",
    description: description.trim().length < 10 ? "Describe the competency (10+ characters)" : "",
    target: Number(target) < 1 || Number(target) > 100 ? "Target must be 1–100" : "",
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    await wait(800);
    onSave({ name: name.trim(), category, description: description.trim(), target: Number(target) });
    setSaving(false);
  };

  const err = (m: string) => (submitted && m ? <p className="mt-1.5 text-xs text-red-500">{m}</p> : null);

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Competency" : "Add Competency"}</DialogTitle>
            <DialogDescription>Define what students should be able to do and the target attainment.</DialogDescription>
          </DialogHeader>

          <div>
            <Label htmlFor="cp-name" className="mb-2">Name</Label>
            <Input id="cp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cloud Computing" aria-invalid={submitted && !!errors.name} />
            {err(errors.name)}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-2">Category</Label>
              <Select value={category} onValueChange={(v) => setCategory((v ?? "Technical") as Category)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Technical">Technical</SelectItem>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Cognitive">Cognitive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="cp-target" className="mb-2">Target (%)</Label>
              <Input id="cp-target" type="number" min={1} max={100} value={target} onChange={(e) => setTarget(e.target.value)} />
              {err(errors.target)}
            </div>
          </div>

          <div>
            <Label htmlFor="cp-desc" className="mb-2">Description</Label>
            <textarea
              id="cp-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does mastery of this competency look like?"
              className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
            {err(errors.description)}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)} className="cursor-pointer">Cancel</Button>
            <Button type="submit" disabled={saving} className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700">
              {saving ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</>) : editing ? "Save Changes" : "Add Competency"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================
   Page
   ========================================================= */
export default function AdminCompetencyTracker() {
  const [items, setItems] = useState<Competency[]>(initialCompetencies);
  const [cat, setCat] = useState<CatFilter>("all");
  const [ready, setReady] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<Competency | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [notified, setNotified] = useState<number[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 200);
    return () => clearTimeout(t);
  }, []);

  const filtered = useMemo(() => items.filter((c) => cat === "all" || c.category === cat), [items, cat]);

  const stats = useMemo(() => {
    const avg = items.length ? items.reduce((s, c) => s + c.attained, 0) / items.length : 0;
    const onTrack = items.filter((c) => c.attained >= c.target).length;
    return [
      { label: "Average Attainment", value: `${avg.toFixed(1)}%`, color: "text-blue-600", bg: "bg-blue-100", icon: TrendingUp },
      { label: "On Track", value: `${onTrack}/${items.length}`, color: "text-green-600", bg: "bg-green-100", icon: Award },
      { label: "Need Attention", value: String(items.length - onTrack), color: "text-orange-600", bg: "bg-orange-100", icon: AlertTriangle },
      { label: "Students Assessed", value: "156", color: "text-purple-600", bg: "bg-purple-100", icon: Users },
    ];
  }, [items]);

  const cats: { key: CatFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "Technical", label: "Technical" },
    { key: "Professional", label: "Professional" },
    { key: "Cognitive", label: "Cognitive" },
  ];

  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const openEdit = (c: Competency) => {
    setEditing(c);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const handleSave = (v: FormValues) => {
    if (editing) {
      setItems((prev) => prev.map((c) => (c.id === editing.id ? { ...c, ...v } : c)));
      toast.success("Competency updated");
    } else {
      setItems((prev) => [
        { id: Date.now(), short: v.name.split(" ")[0], attained: 0, dist: [0, 0, 0, 0], ...v },
        ...prev,
      ]);
      toast.success("Competency added");
    }
    setFormOpen(false);
  };

  const remove = async (c: Competency) => {
    const snapshot = items;
    setRemovingId(c.id);
    await wait(350);
    setItems((prev) => prev.filter((x) => x.id !== c.id));
    setRemovingId(null);
    toast(`"${c.name}" deleted`, { action: { label: "Undo", onClick: () => setItems(snapshot) } });
  };

  const notify = (s: AtRisk) => {
    setNotified((n) => [...n, s.id]);
    toast.success(`Advisor notified about ${s.name}`);
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes act-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="act-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div style={anim("act-fade-up", 0)} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg text-gray-900">Competency Tracker</h3>
          <p className="mt-1 text-sm text-gray-600">Track institution-wide competency attainment and spot students who need support</p>
        </div>
        <Button
          onClick={openAdd}
          className="group h-11 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700"
        >
          <Plus className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          Add Competency
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={anim("act-fade-up", 60 + i * 80)}>
              <Card className="group gap-0 py-0 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-600/10">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${s.bg} ${s.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{s.label}</p>
                    <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Radar + at-risk */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div style={anim("act-fade-up", 300)} className="lg:col-span-3">
          <Card className="h-full gap-0 py-0">
            <CardContent className="p-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-[17px] text-gray-900">Competency Profile</h4>
                <div className="flex gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />Attained</span>
                  <span className="flex items-center gap-1.5"><Target className="h-3.5 w-3.5 text-purple-500" />Target</span>
                </div>
              </div>
              {items.length >= 3 ? (
                <Radar items={items} ready={ready} />
              ) : (
                <p className="py-16 text-center text-sm text-gray-500">Add at least 3 competencies to see the radar chart.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div style={anim("act-fade-up", 380)} className="lg:col-span-2">
          <Card className="h-full gap-0 py-0">
            <CardContent className="p-6">
              <div className="mb-4 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                <h4 className="text-[17px] text-gray-900">Students Needing Support</h4>
              </div>
              <div className="space-y-3">
                {atRisk.map((s, i) => {
                  const done = notified.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      style={anim("act-fade-up", 450 + i * 80)}
                      className="flex items-center gap-3 rounded-xl border p-3 transition-all hover:border-blue-300 hover:bg-blue-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">{s.name[0]}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-gray-900">{s.name}</p>
                        <p className="truncate text-xs text-gray-500">{s.competency} · {s.score}%</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={done}
                        onClick={() => notify(s)}
                        className={`h-8 shrink-0 cursor-pointer ${done ? "border-green-200 text-green-600" : "hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"}`}
                      >
                        {done ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <BellRing className="mr-1.5 h-3.5 w-3.5" />}
                        {done ? "Notified" : "Notify"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Category tabs */}
      <div style={anim("act-fade-up", 460)} className="flex flex-wrap gap-3">
        {cats.map((t) => (
          <button
            key={t.key}
            onClick={() => setCat(t.key)}
            className={`flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-5 text-[15px] transition-all ${
              cat === t.key
                ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "bg-white text-gray-700 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${cat === t.key ? "bg-white/25 text-white" : "bg-gray-100 text-gray-600"}`}>
              {t.key === "all" ? items.length : items.filter((c) => c.category === t.key).length}
            </span>
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length > 0 ? (
        <div key={cat} className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c, i) => (
            <CompetencyCard key={c.id} c={c} index={i} removing={removingId === c.id} onEdit={() => openEdit(c)} onDelete={() => remove(c)} />
          ))}
        </div>
      ) : (
        <div style={anim("act-fade-up", 0)} className="flex flex-col items-center rounded-2xl border border-dashed bg-white px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
            <Target className="h-8 w-8" />
          </div>
          <h4 className="text-lg font-medium text-gray-900">No competencies here yet</h4>
          <p className="mt-1 text-sm text-gray-500">Add the first competency to start tracking.</p>
          <Button onClick={openAdd} className="mt-5 cursor-pointer bg-blue-600 text-white hover:bg-blue-700">
            <Plus className="mr-2 h-4 w-4" />
            Add Competency
          </Button>
        </div>
      )}

      <CompetencyFormDialog key={formKey} open={formOpen} onOpenChange={setFormOpen} editing={editing} onSave={handleSave} />
    </div>
  );
}