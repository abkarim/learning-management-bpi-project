import { useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  Eye,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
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
type Status = "published" | "draft" | "archived";
type StatusFilter = "all" | Status;

interface Course {
  id: number;
  title: string;
  description: string;
  students: number;
  modules: number;
  weeks: number;
  status: Status;
}

interface FormValues {
  title: string;
  description: string;
  modules: number;
  weeks: number;
  status: Status;
}

const statusStyle: Record<Status, string> = {
  published: "bg-green-100 text-green-700",
  draft: "bg-amber-100 text-amber-700",
  archived: "bg-gray-100 text-gray-600",
};

const gradients = [
  "from-blue-500 via-indigo-500 to-purple-600",
  "from-sky-500 via-blue-500 to-indigo-600",
  "from-indigo-500 via-violet-500 to-fuchsia-600",
  "from-cyan-500 via-blue-500 to-violet-600",
];

const initialCourses: Course[] = [
  { id: 1, title: "Introduction to Web Development", description: "Learn the basics of HTML, CSS, and JavaScript", students: 156, modules: 12, weeks: 8, status: "published" },
  { id: 2, title: "Advanced React Patterns", description: "Master advanced React concepts and patterns", students: 89, modules: 8, weeks: 6, status: "published" },
  { id: 3, title: "Data Structures & Algorithms", description: "Comprehensive guide to DSA with practical examples", students: 203, modules: 15, weeks: 10, status: "published" },
  { id: 4, title: "Database Design Fundamentals", description: "Relational modeling, normalization and SQL essentials", students: 0, modules: 10, weeks: 7, status: "draft" },
];

/* =========================================================
   Course card
   ========================================================= */
function CourseCard({
  course,
  index,
  removing,
  onView,
  onEdit,
  onDelete,
}: {
  course: Course;
  index: number;
  removing: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const info = [
    { icon: Users, text: `${course.students} students` },
    { icon: BookOpen, text: `${course.modules} modules` },
    { icon: Clock, text: `${course.weeks} weeks` },
  ];

  return (
    <div style={anim("acm-fade-up", 80 + Math.min(index, 8) * 80)}>
      <Card
        className={`group gap-0 overflow-hidden py-0 transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10 ${
          removing ? "pointer-events-none scale-90 opacity-0" : ""
        }`}
      >
        {/* banner */}
        <div className={`relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br ${gradients[course.id % gradients.length]}`}>
          <div className="absolute -left-10 -top-10 h-36 w-36 rounded-full bg-white/10 transition-transform duration-700 group-hover:scale-150" />
          <div className="absolute -bottom-12 -right-8 h-40 w-40 rounded-full bg-white/10 transition-transform duration-700 group-hover:scale-125" />
          <BookOpen className="relative h-16 w-16 text-white/80 transition-all duration-500 group-hover:-rotate-6 group-hover:scale-125 group-hover:text-white" />
        </div>

        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-3">
            <h4 className="text-[17px] leading-snug text-gray-900 transition-colors group-hover:text-blue-700">{course.title}</h4>
            <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs ${statusStyle[course.status]}`}>{course.status}</span>
          </div>
          <p className="mt-2 line-clamp-2 min-h-10 text-sm text-gray-600">{course.description}</p>

          <div className="mt-4 space-y-2.5 border-t pt-4">
            {info.map((i) => {
              const Icon = i.icon;
              return (
                <div key={i.text} className="flex items-center gap-2.5 text-sm text-gray-600">
                  <Icon className="h-4 w-4 text-gray-500" />
                  {i.text}
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex gap-2">
            <Button
              onClick={onView}
              className="h-10 flex-1 cursor-pointer bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-700"
            >
              <Eye className="mr-2 h-4 w-4" />
              View
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onEdit}
              aria-label="Edit"
              className="h-10 w-10 shrink-0 cursor-pointer transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onDelete}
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
   Add / Edit dialog
   ========================================================= */
function CourseFormDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Course | null;
  onSave: (v: FormValues) => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [modules, setModules] = useState(String(editing?.modules ?? 8));
  const [weeks, setWeeks] = useState(String(editing?.weeks ?? 6));
  const [status, setStatus] = useState<Status>(editing?.status ?? "draft");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
    title: title.trim().length < 3 ? "Enter a title (3+ characters)" : "",
    description: description.trim().length < 10 ? "Describe the course (10+ characters)" : "",
    modules: Number(modules) < 1 ? "At least 1 module" : "",
    weeks: Number(weeks) < 1 ? "At least 1 week" : "",
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    await wait(800);
    onSave({
      title: title.trim(),
      description: description.trim(),
      modules: Number(modules),
      weeks: Number(weeks),
      status,
    });
    setSaving(false);
  };

  const err = (msg: string) => (submitted && msg ? <p className="mt-1.5 text-xs text-red-500">{msg}</p> : null);

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Course" : "Add Course"}</DialogTitle>
            <DialogDescription>
              {editing ? "Update the course details below." : "Create a new course for your learners."}
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label htmlFor="c-title" className="mb-2">Title</Label>
            <Input
              id="c-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Operating Systems"
              aria-invalid={submitted && !!errors.title}
            />
            {err(errors.title)}
          </div>

          <div>
            <Label htmlFor="c-desc" className="mb-2">Description</Label>
            <textarea
              id="c-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will students learn?"
              className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
            {err(errors.description)}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="c-modules" className="mb-2">Modules</Label>
              <Input id="c-modules" type="number" min={1} value={modules} onChange={(e) => setModules(e.target.value)} />
              {err(errors.modules)}
            </div>
            <div>
              <Label htmlFor="c-weeks" className="mb-2">Weeks</Label>
              <Input id="c-weeks" type="number" min={1} value={weeks} onChange={(e) => setWeeks(e.target.value)} />
              {err(errors.weeks)}
            </div>
            <div>
              <Label className="mb-2">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus((v ?? "draft") as Status)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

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
                "Add Course"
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
export default function AdminCourseManagement() {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<Course | null>(null);

  const [viewing, setViewing] = useState<Course | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      courses.filter(
        (c) =>
          (status === "all" || c.status === status) &&
          `${c.title} ${c.description}`.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [courses, query, status]
  );

  const summary = [
    { label: "Total Courses", value: courses.length, color: "text-blue-600", bg: "bg-blue-100", icon: BookOpen },
    { label: "Published", value: courses.filter((c) => c.status === "published").length, color: "text-green-600", bg: "bg-green-100", icon: Eye },
    { label: "Enrolled Students", value: courses.reduce((s, c) => s + c.students, 0), color: "text-purple-600", bg: "bg-purple-100", icon: Users },
  ];

  /* ----- add / edit ----- */
  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const handleSave = (v: FormValues) => {
    if (editing) {
      setCourses((prev) => prev.map((c) => (c.id === editing.id ? { ...c, ...v } : c)));
      toast.success("Course updated");
    } else {
      setCourses((prev) => [{ id: Date.now(), students: 0, ...v }, ...prev]);
      toast.success("Course added");
    }
    setFormOpen(false);
  };

  /* ----- delete (with undo) ----- */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const snapshot = courses;
    setDeleteTarget(null);

    setRemovingId(target.id);
    await wait(350);
    setCourses((prev) => prev.filter((c) => c.id !== target.id));
    setRemovingId(null);

    toast(`"${target.title}" deleted`, { action: { label: "Undo", onClick: () => setCourses(snapshot) } });
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes acm-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="acm-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div style={anim("acm-fade-up", 0)} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg text-gray-900">Course Management</h3>
          <p className="mt-1 text-sm text-gray-600">Create, organize and publish courses</p>
        </div>
        <Button
          onClick={openAdd}
          className="group h-11 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30"
        >
          <Plus className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          Add Course
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summary.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={anim("acm-fade-up", 60 + i * 80)}>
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

      {/* Search + filter */}
      <div style={anim("acm-fade-up", 200)}>
        <Card className="gap-0 py-0">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses..."
                className="h-11 pl-11"
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus((v ?? "all") as StatusFilter)}>
              <SelectTrigger className="h-11 w-full sm:w-44">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      {/* Grid (filter bodlale abar animate hoy) */}
      {filtered.length > 0 ? (
        <div key={`${status}-${query}`} className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c, i) => (
            <CourseCard
              key={c.id}
              course={c}
              index={i}
              removing={removingId === c.id}
              onView={() => setViewing(c)}
              onEdit={() => openEdit(c)}
              onDelete={() => setDeleteTarget(c)}
            />
          ))}
        </div>
      ) : (
        <div style={anim("acm-fade-up", 0)} className="flex flex-col items-center rounded-2xl border border-dashed bg-white px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
            <FolderOpen className="h-8 w-8" />
          </div>
          <h4 className="text-lg font-medium text-gray-900">
            {courses.length === 0 ? "No courses yet" : "No courses match your search"}
          </h4>
          <p className="mt-1 text-sm text-gray-500">
            {courses.length === 0 ? "Add the first course to get started." : "Try a different keyword or status."}
          </p>
          {courses.length === 0 ? (
            <Button onClick={openAdd} className="mt-5 cursor-pointer bg-blue-600 text-white hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" />
              Add Course
            </Button>
          ) : (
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
          )}
        </div>
      )}

      {/* Add / Edit */}
      <CourseFormDialog key={formKey} open={formOpen} onOpenChange={setFormOpen} editing={editing} onSave={handleSave} />

      {/* View */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
          {viewing && (
            <>
              <div className={`flex h-36 items-center justify-center bg-gradient-to-br ${gradients[viewing.id % gradients.length]}`}>
                <BookOpen className="h-14 w-14 text-white/85" />
              </div>
              <div className="space-y-5 p-6">
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3">
                    <DialogTitle className="text-left text-lg">{viewing.title}</DialogTitle>
                    <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs ${statusStyle[viewing.status]}`}>{viewing.status}</span>
                  </div>
                  <DialogDescription className="text-left">{viewing.description}</DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Students", value: viewing.students, icon: Users },
                    { label: "Modules", value: viewing.modules, icon: BookOpen },
                    { label: "Weeks", value: viewing.weeks, icon: Clock },
                  ].map((s) => {
                    const Icon = s.icon;
                    return (
                      <div key={s.label} className="rounded-xl bg-gray-50 px-4 py-3 text-center">
                        <Icon className="mx-auto h-4 w-4 text-blue-600" />
                        <p className="mt-1.5 text-xl font-semibold text-gray-900">{s.value}</p>
                        <p className="text-xs text-gray-500">{s.label}</p>
                      </div>
                    );
                  })}
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setViewing(null)} className="cursor-pointer">
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      const c = viewing;
                      setViewing(null);
                      openEdit(c);
                    }}
                    className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit Course
                  </Button>
                </DialogFooter>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this course?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.title}" will be removed
              {deleteTarget && deleteTarget.students > 0 ? ` and ${deleteTarget.students} enrolled student(s) will lose access` : ""}. You can undo this right after deleting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="cursor-pointer bg-red-600 text-white hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}