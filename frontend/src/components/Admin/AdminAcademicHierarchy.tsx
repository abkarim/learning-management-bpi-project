import { useState } from "react";
import {
  BookOpen,
  Building2,
  ChevronRight,
  FolderOpen,
  GraduationCap,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { anim, wait } from "@/components/Instructor/animations";

/* =========================================================
   Types & data
   ========================================================= */
interface Dept { id: number; name: string; code: string }
interface Program { id: number; name: string; deptId: number; years: number; students: number }
interface Level { id: number; name: string; programId: number }
interface Course { id: number; code: string; name: string; levelId: number; credits: number }

interface Data {
  depts: Dept[];
  programs: Program[];
  levels: Level[];
  courses: Course[];
}

type Kind = "departments" | "programs" | "levels" | "courses";
type Entity = Dept | Program | Level | Course;

interface Filter {
  deptId: number | null;
  programId: number | null;
  levelId: number | null;
}

interface FormValues {
  name: string;
  code: string;
  parentId: number;
  years: number;
  students: number;
  credits: number;
}

const kindMeta: Record<Kind, { label: string; singular: string; icon: typeof Building2 }> = {
  departments: { label: "Departments", singular: "Department", icon: Building2 },
  programs: { label: "Programs", singular: "Program", icon: GraduationCap },
  levels: { label: "Levels", singular: "Level", icon: Layers },
  courses: { label: "Courses", singular: "Course", icon: BookOpen },
};

const levelNames = ["Year 1 · Semester 1", "Year 1 · Semester 2", "Year 2 · Semester 1", "Year 2 · Semester 2"];

const initialData: Data = {
  depts: [
    { id: 1, name: "Computer Science", code: "CS" },
    { id: 2, name: "Information Technology", code: "IT" },
  ],
  programs: [
    { id: 1, name: "BSc in Computer Science", deptId: 1, years: 4, students: 245 },
    { id: 2, name: "BSc in Information Technology", deptId: 2, years: 4, students: 245 },
  ],
  levels: [
    ...levelNames.map((name, i) => ({ id: i + 1, name, programId: 1 })),
    ...levelNames.map((name, i) => ({ id: i + 5, name, programId: 2 })),
  ],
  courses: [
    { id: 1, code: "CS101", name: "Introduction to Programming", levelId: 1, credits: 3 },
    { id: 2, code: "MA101", name: "Calculus I", levelId: 1, credits: 3 },
    { id: 3, code: "EN101", name: "Technical English", levelId: 1, credits: 2 },
    { id: 4, code: "CS102", name: "Data Structures", levelId: 2, credits: 3 },
    { id: 5, code: "CS103", name: "Discrete Mathematics", levelId: 2, credits: 3 },
    { id: 6, code: "CS201", name: "Algorithms", levelId: 3, credits: 3 },
    { id: 7, code: "CS202", name: "Database Systems", levelId: 4, credits: 3 },
    { id: 8, code: "IT101", name: "IT Fundamentals", levelId: 5, credits: 3 },
    { id: 9, code: "IT102", name: "Web Development", levelId: 5, credits: 3 },
    { id: 10, code: "IT103", name: "Networking Basics", levelId: 6, credits: 3 },
    { id: 11, code: "IT201", name: "Cloud Computing", levelId: 7, credits: 3 },
    { id: 12, code: "IT202", name: "Cybersecurity", levelId: 8, credits: 3 },
  ],
};

/* =========================================================
   Card
   ========================================================= */
interface CardInfo {
  key: string;
  icon: typeof Building2;
  title: string;
  subtitle: string;
  stats: { label: string; value: string | number }[];
  onOpen?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function HCard({ card, index, removing }: { card: CardInfo; index: number; removing: boolean }) {
  const Icon = card.icon;

  return (
    <div style={anim("aah-fade-up", 80 + Math.min(index, 8) * 80)}>
      <Card
        role={card.onOpen ? "button" : undefined}
        tabIndex={card.onOpen ? 0 : undefined}
        onClick={card.onOpen}
        onKeyDown={(e) => card.onOpen && (e.key === "Enter" || e.key === " ") && card.onOpen()}
        className={`group relative gap-0 overflow-hidden py-0 outline-none transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10 focus-visible:ring-2 focus-visible:ring-blue-500 ${
          card.onOpen ? "cursor-pointer" : ""
        } ${removing ? "pointer-events-none scale-90 opacity-0" : ""}`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-transform duration-500 group-hover:scale-x-100" />

        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-[17px] leading-snug text-gray-900 transition-colors group-hover:text-blue-700">
                {card.title}
              </h4>
              <p className="mt-0.5 text-sm text-gray-500">{card.subtitle}</p>
            </div>
            {card.onOpen && (
              <ChevronRight className="h-5 w-5 shrink-0 text-gray-400 transition-all duration-300 group-hover:translate-x-1 group-hover:text-blue-600" />
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {card.stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-gray-50 px-4 py-3 transition-colors group-hover:bg-blue-50/60">
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="mt-1 truncate text-lg font-semibold text-gray-900">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex gap-2 border-t pt-5">
            <Button
              onClick={(e) => {
                e.stopPropagation();
                card.onEdit();
              }}
              className="h-10 flex-1 cursor-pointer bg-blue-50 text-blue-600 shadow-none transition-all hover:bg-blue-100"
            >
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                card.onDelete();
              }}
              aria-label="Delete"
              className="h-10 w-10 shrink-0 cursor-pointer border-red-200 text-red-500 transition-all hover:bg-red-50 hover:text-red-600"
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
   Add / Edit dialog (4-ta kind-er jonno ekta dialog)
   ========================================================= */
function HierarchyFormDialog({
  kind,
  open,
  onOpenChange,
  editing,
  data,
  defaults,
  onSave,
}: {
  kind: Kind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Entity | null;
  data: Data;
  defaults: Filter;
  onSave: (v: FormValues) => void;
}) {
  const meta = kindMeta[kind];

  const parentOptions =
    kind === "programs"
      ? data.depts.map((d) => ({ value: String(d.id), label: d.name }))
      : kind === "levels"
      ? data.programs.map((p) => ({ value: String(p.id), label: p.name }))
      : kind === "courses"
      ? data.levels.map((l) => ({
          value: String(l.id),
          label: `${data.programs.find((p) => p.id === l.programId)?.name ?? "?"} · ${l.name}`,
        }))
      : [];

  const parentLabel =
    kind === "programs" ? "Department" : kind === "levels" ? "Program" : kind === "courses" ? "Level" : "";

  const initialParent = () => {
    if (editing) {
      if (kind === "programs") return String((editing as Program).deptId);
      if (kind === "levels") return String((editing as Level).programId);
      if (kind === "courses") return String((editing as Course).levelId);
    }
    const fromFilter =
      kind === "programs" ? defaults.deptId : kind === "levels" ? defaults.programId : kind === "courses" ? defaults.levelId : null;
    return String(fromFilter ?? parentOptions[0]?.value ?? "");
  };

  const [name, setName] = useState(editing && "name" in editing ? editing.name : "");
  const [code, setCode] = useState(editing && "code" in editing ? editing.code : "");
  const [parent, setParent] = useState(initialParent);
  const [years, setYears] = useState(editing && kind === "programs" ? String((editing as Program).years) : "4");
  const [students, setStudents] = useState(editing && kind === "programs" ? String((editing as Program).students) : "0");
  const [credits, setCredits] = useState(editing && kind === "courses" ? String((editing as Course).credits) : "3");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
  name: name.trim().length < 2 ? "Enter a name (2+ characters)" : "",
  code: (kind === "departments" || kind === "courses") && code.trim().length < 2 ? "Enter a code (2+ characters)" : "",
  parent: kind !== "departments" && !parent ? `Create a ${parentLabel.toLowerCase()} first` : "",
  years: kind === "programs" && Number(years) < 1 ? "At least 1 year" : "",
  students: kind === "programs" && Number(students) < 0 ? "Cannot be negative" : "",
  credits: kind === "courses" && Number(credits) < 1 ? "At least 1 credit" : "",
};

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    await wait(800);
    onSave({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      parentId: Number(parent),
      years: Number(years),
      students: Number(students),
      credits: Number(credits),
    });
    setSaving(false);
  };

  const err = (msg: string) =>
    submitted && msg ? <p className="mt-1.5 text-xs text-red-500">{msg}</p> : null;

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${meta.singular}` : `Add ${meta.singular}`}
            </DialogTitle>
            <DialogDescription>
              {editing ? "Update the details below." : `Create a new ${meta.singular.toLowerCase()} in the academic hierarchy.`}
            </DialogDescription>
          </DialogHeader>

          {kind !== "departments" && (
            <div>
              <Label className="mb-2">{parentLabel}</Label>
              <Select value={parent} onValueChange={(v) => setParent(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={`Select ${parentLabel.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {parentOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {err(errors.parent)}
            </div>
          )}

          {(kind === "departments" || kind === "courses") && (
            <div>
              <Label htmlFor="h-code" className="mb-2">Code</Label>
              <Input
                id="h-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={kind === "departments" ? "e.g. EEE" : "e.g. CS301"}
                aria-invalid={submitted && !!errors.code}
              />
              {err(errors.code)}
            </div>
          )}

          <div>
            <Label htmlFor="h-name" className="mb-2">Name</Label>
            <Input
              id="h-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                kind === "departments"
                  ? "e.g. Electrical Engineering"
                  : kind === "programs"
                  ? "e.g. BSc in Software Engineering"
                  : kind === "levels"
                  ? "e.g. Year 3 · Semester 1"
                  : "e.g. Operating Systems"
              }
              aria-invalid={submitted && !!errors.name}
            />
            {err(errors.name)}
          </div>

          {kind === "programs" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="h-years" className="mb-2">Duration (years)</Label>
                <Input id="h-years" type="number" min={1} value={years} onChange={(e) => setYears(e.target.value)} />
                {err(errors.years)}
              </div>
              <div>
                <Label htmlFor="h-students" className="mb-2">Students</Label>
                <Input id="h-students" type="number" min={0} value={students} onChange={(e) => setStudents(e.target.value)} />
                {err(errors.students)}
              </div>
            </div>
          )}

          {kind === "courses" && (
            <div>
              <Label htmlFor="h-credits" className="mb-2">Credits</Label>
              <Input id="h-credits" type="number" min={1} value={credits} onChange={(e) => setCredits(e.target.value)} />
              {err(errors.credits)}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)} className="cursor-pointer">
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700">
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : editing ? (
                "Save Changes"
              ) : (
                `Add ${meta.singular}`
              )}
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
export default function AdminAcademicHierarchy() {
  const [data, setData] = useState<Data>(initialData);
  const [tab, setTab] = useState<Kind>("departments");
  const [filter, setFilter] = useState<Filter>({ deptId: null, programId: null, levelId: null });

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<Entity | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: Kind; item: Entity } | null>(null);
  const [removingKey, setRemovingKey] = useState<string | null>(null);

  const programById = (id: number) => data.programs.find((p) => p.id === id);
  const levelById = (id: number) => data.levels.find((l) => l.id === id);
  const deptById = (id: number) => data.depts.find((d) => d.id === id);

  /* ----- filtered lists (drill-down) ----- */
  const visiblePrograms = data.programs.filter((p) => !filter.deptId || p.deptId === filter.deptId);

  const visibleLevels = data.levels.filter((l) => {
    const p = programById(l.programId);
    if (!p) return false;
    if (filter.programId && l.programId !== filter.programId) return false;
    if (filter.deptId && p.deptId !== filter.deptId) return false;
    return true;
  });

  const visibleCourses = data.courses.filter((c) => {
    const l = levelById(c.levelId);
    const p = l && programById(l.programId);
    if (!l || !p) return false;
    if (filter.levelId && c.levelId !== filter.levelId) return false;
    if (filter.programId && l.programId !== filter.programId) return false;
    if (filter.deptId && p.deptId !== filter.deptId) return false;
    return true;
  });

  /* ----- drill-down navigation ----- */
  const goTab = (k: Kind) => {
    setTab(k);
    setFilter({ deptId: null, programId: null, levelId: null });
  };

  const openDept = (d: Dept) => {
    setFilter({ deptId: d.id, programId: null, levelId: null });
    setTab("programs");
  };
  const openProgram = (p: Program) => {
    setFilter({ deptId: p.deptId, programId: p.id, levelId: null });
    setTab("levels");
  };
  const openLevel = (l: Level) => {
    const p = programById(l.programId);
    setFilter({ deptId: p?.deptId ?? null, programId: l.programId, levelId: l.id });
    setTab("courses");
  };

  /* ----- breadcrumb ----- */
  const crumbs: { label: string; onClick: () => void }[] = [];
  if (filter.deptId) {
    const d = deptById(filter.deptId);
    crumbs.push({ label: "All departments", onClick: () => goTab("departments") });
    crumbs.push({
      label: d?.name ?? "",
      onClick: () => {
        setFilter({ deptId: filter.deptId, programId: null, levelId: null });
        setTab("programs");
      },
    });
    if (filter.programId) {
      crumbs.push({
        label: programById(filter.programId)?.name ?? "",
        onClick: () => {
          setFilter({ deptId: filter.deptId, programId: filter.programId, levelId: null });
          setTab("levels");
        },
      });
    }
    if (filter.levelId) {
      crumbs.push({ label: levelById(filter.levelId)?.name ?? "", onClick: () => setTab("courses") });
    }
  }

  /* ----- cards for current tab ----- */
  const cardKey = (kind: Kind, id: number) => `${kind}-${id}`;

  const cards: CardInfo[] = (() => {
    if (tab === "departments") {
      return data.depts.map((d) => {
        const progs = data.programs.filter((p) => p.deptId === d.id);
        return {
          key: cardKey("departments", d.id),
          icon: Building2,
          title: d.name,
          subtitle: d.code,
          stats: [
            { label: "Programs", value: progs.length },
            { label: "Students", value: progs.reduce((s, p) => s + p.students, 0) },
          ],
          onOpen: () => openDept(d),
          onEdit: () => openEdit("departments", d),
          onDelete: () => askDelete("departments", d),
        };
      });
    }
    if (tab === "programs") {
      return visiblePrograms.map((p) => ({
        key: cardKey("programs", p.id),
        icon: GraduationCap,
        title: p.name,
        subtitle: deptById(p.deptId)?.name ?? "",
        stats: [
          { label: "Levels", value: data.levels.filter((l) => l.programId === p.id).length },
          { label: "Students", value: p.students },
        ],
        onOpen: () => openProgram(p),
        onEdit: () => openEdit("programs", p),
        onDelete: () => askDelete("programs", p),
      }));
    }
    if (tab === "levels") {
      return visibleLevels.map((l) => {
        const cs = data.courses.filter((c) => c.levelId === l.id);
        return {
          key: cardKey("levels", l.id),
          icon: Layers,
          title: l.name,
          subtitle: programById(l.programId)?.name ?? "",
          stats: [
            { label: "Courses", value: cs.length },
            { label: "Credits", value: cs.reduce((s, c) => s + c.credits, 0) },
          ],
          onOpen: () => openLevel(l),
          onEdit: () => openEdit("levels", l),
          onDelete: () => askDelete("levels", l),
        };
      });
    }
    return visibleCourses.map((c) => {
      const l = levelById(c.levelId);
      const p = l && programById(l.programId);
      return {
        key: cardKey("courses", c.id),
        icon: BookOpen,
        title: c.name,
        subtitle: c.code,
        stats: [
          { label: "Credits", value: c.credits },
          { label: "Department", value: (p && deptById(p.deptId)?.code) ?? "-" },
        ],
        onEdit: () => openEdit("courses", c),
        onDelete: () => askDelete("courses", c),
      };
    });
  })();

  /* ----- add / edit ----- */
  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const openEdit = (kind: Kind, item: Entity) => {
    setTab(kind);
    setEditing(item);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const upsert = <T extends { id: number }>(list: T[], item: T, isEdit: boolean) =>
    isEdit ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];

  const handleSave = (v: FormValues) => {
    const isEdit = !!editing;
    const id = editing ? editing.id : Date.now();

    setData((prev) => {
      if (tab === "departments")
        return { ...prev, depts: upsert(prev.depts, { id, name: v.name, code: v.code }, isEdit) };
      if (tab === "programs")
        return {
          ...prev,
          programs: upsert(prev.programs, { id, name: v.name, deptId: v.parentId, years: v.years, students: v.students }, isEdit),
        };
      if (tab === "levels")
        return { ...prev, levels: upsert(prev.levels, { id, name: v.name, programId: v.parentId }, isEdit) };
      return {
        ...prev,
        courses: upsert(prev.courses, { id, code: v.code, name: v.name, levelId: v.parentId, credits: v.credits }, isEdit),
      };
    });

    toast.success(`${kindMeta[tab].singular} ${isEdit ? "updated" : "added"}`);
    setFormOpen(false);
  };

  /* ----- delete (cascade + undo) ----- */
  const askDelete = (kind: Kind, item: Entity) => {
    setDeleteTarget({ kind, item });
    setDeleteOpen(true);
  };

  const cascade = (kind: Kind, id: number) => {
    const progIds =
      kind === "departments" ? data.programs.filter((p) => p.deptId === id).map((p) => p.id) : kind === "programs" ? [id] : [];
    const levelIds =
      kind === "levels"
        ? [id]
        : data.levels.filter((l) => progIds.includes(l.programId)).map((l) => l.id);
    const courseIds = kind === "courses" ? [id] : data.courses.filter((c) => levelIds.includes(c.levelId)).map((c) => c.id);
    return { progIds, levelIds, courseIds };
  };

  const describeDelete = () => {
    if (!deleteTarget) return "";
    const { kind, item } = deleteTarget;
    const { progIds, levelIds, courseIds } = cascade(kind, item.id);
    const parts: string[] = [];
    if (kind === "departments" && progIds.length) parts.push(`${progIds.length} program(s)`);
    if ((kind === "departments" || kind === "programs") && levelIds.length) parts.push(`${levelIds.length} level(s)`);
    if (kind !== "courses" && courseIds.length) parts.push(`${courseIds.length} course(s)`);
    return parts.length
      ? `This will also remove ${parts.join(", ")} inside it. You can undo this right after deleting.`
      : "You can undo this right after deleting.";
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { kind, item } = deleteTarget;
    const snapshot = data;
    const { progIds, levelIds, courseIds } = cascade(kind, item.id);

    setRemovingKey(cardKey(kind, item.id));
    await wait(350);

    setData((prev) => ({
      depts: kind === "departments" ? prev.depts.filter((d) => d.id !== item.id) : prev.depts,
      programs: prev.programs.filter((p) => !(kind === "programs" && p.id === item.id) && !progIds.includes(p.id)),
      levels: prev.levels.filter((l) => !levelIds.includes(l.id)),
      courses: prev.courses.filter((c) => !courseIds.includes(c.id)),
    }));
    setRemovingKey(null);

    const label = "name" in item ? item.name : "";
    toast(`"${label}" deleted`, { action: { label: "Undo", onClick: () => setData(snapshot) } });
  };

  const counts: Record<Kind, number> = {
    departments: data.depts.length,
    programs: data.programs.length,
    levels: data.levels.length,
    courses: data.courses.length,
  };

  const meta = kindMeta[tab];

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes aah-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="aah-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div
        style={anim("aah-fade-up", 0)}
        className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
      >
        <div>
          <h3 className="text-lg text-gray-900">Academic Hierarchy Management</h3>
          <p className="mt-1 text-sm text-gray-600">Department → Program → Level/Semester → Course</p>
        </div>
        <Button
          onClick={openAdd}
          className="group h-11 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30"
        >
          <Plus className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          Add {meta.singular}
        </Button>
      </div>

      {/* Tab pills */}
      <div style={anim("aah-fade-up", 100)} className="flex flex-wrap gap-3">
        {(Object.keys(kindMeta) as Kind[]).map((k) => (
          <button
            key={k}
            onClick={() => goTab(k)}
            className={`flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-5 text-[15px] transition-all ${
              tab === k
                ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "bg-white text-gray-700 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            {kindMeta[k].label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                tab === k ? "bg-white/25 text-white" : "bg-gray-100 text-gray-600"
              }`}
            >
              {counts[k]}
            </span>
          </button>
        ))}
      </div>

      {/* Breadcrumb (drill-down) */}
      {crumbs.length > 0 && (
        <div style={anim("aah-fade-up", 0, 400)} className="flex flex-wrap items-center gap-1.5 text-sm">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-gray-400" />}
              <button
                onClick={c.onClick}
                className={`cursor-pointer rounded-md px-2 py-1 transition-colors ${
                  i === crumbs.length - 1
                    ? "bg-blue-50 font-medium text-blue-700"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {c.label}
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Cards (tab/filter bodlale abar animate hoy) */}
      {cards.length > 0 ? (
        <div
          key={`${tab}-${filter.deptId}-${filter.programId}-${filter.levelId}`}
          className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
        >
          {cards.map((c, i) => (
            <HCard key={c.key} card={c} index={i} removing={removingKey === c.key} />
          ))}
        </div>
      ) : (
        <div
          style={anim("aah-fade-up", 0)}
          className="flex flex-col items-center rounded-2xl border border-dashed bg-white px-6 py-16 text-center"
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
            <FolderOpen className="h-8 w-8" />
          </div>
          <h4 className="text-lg font-medium text-gray-900">No {meta.label.toLowerCase()} here yet</h4>
          <p className="mt-1 text-sm text-gray-500">Add the first {meta.singular.toLowerCase()} to get started.</p>
          <Button onClick={openAdd} className="mt-5 cursor-pointer bg-blue-600 text-white hover:bg-blue-700">
            <Plus className="mr-2 h-4 w-4" />
            Add {meta.singular}
          </Button>
        </div>
      )}

      {tab !== "departments" && cards.length > 0 && (
        <p className="text-xs text-gray-400">
          <Badge variant="outline" className="mr-2 border-gray-200 text-gray-500">Tip</Badge>
          Click a card to drill down to the next level.
        </p>
      )}

      <HierarchyFormDialog
        key={`${tab}-${formKey}`}
        kind={tab}
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        data={data}
        defaults={filter}
        onSave={handleSave}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this {deleteTarget ? kindMeta[deleteTarget.kind].singular.toLowerCase() : "item"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget && "name" in deleteTarget.item ? deleteTarget.item.name : ""}" will be
              removed. {describeDelete()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setDeleteOpen(false);
                confirmDelete();
              }}
              className="cursor-pointer bg-red-600 text-white hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}