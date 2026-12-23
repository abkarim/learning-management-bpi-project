import { useMemo, useState } from "react";
import {
  GraduationCap,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  SearchX,
  Send,
  Shield,
  Trash2,
  User,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  anim,
  useCountUp,
  useInView,
  wait,
} from "@/components/Instructor/animations";

/* =========================================================
   Types & data
   ========================================================= */
type Role = "Admin" | "Instructor" | "Student";
type UStatus = "Active" | "Inactive";

interface AppUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  status: UStatus;
  courses: number | null; // shudhu student-der
  lastActive: string;
}

interface UserForm {
  name: string;
  email: string;
  role: Role;
  status: UStatus;
  courses: number | null;
}

const roleStyle: Record<Role, { cls: string; icon: typeof Shield }> = {
  Admin: {
    cls: "border-purple-200 bg-purple-50 text-purple-700",
    icon: Shield,
  },
  Instructor: {
    cls: "border-blue-200 bg-blue-50 text-blue-700",
    icon: GraduationCap,
  },
  Student: { cls: "border-green-200 bg-green-50 text-green-700", icon: User },
};

const avatarColors = [
  "bg-blue-100 text-blue-600",
  "bg-purple-100 text-purple-600",
  "bg-green-100 text-green-600",
  "bg-orange-100 text-orange-600",
];

const initialUsers: AppUser[] = [
  {
    id: 1,
    name: "John Doe",
    email: "john@example.com",
    role: "Admin",
    status: "Active",
    courses: null,
    lastActive: "2 hours ago",
  },
  {
    id: 2,
    name: "Sarah Smith",
    email: "sarah@example.com",
    role: "Instructor",
    status: "Active",
    courses: null,
    lastActive: "1 hour ago",
  },
  {
    id: 3,
    name: "Mike Johnson",
    email: "mike@example.com",
    role: "Student",
    status: "Active",
    courses: 5,
    lastActive: "30 mins ago",
  },
  {
    id: 4,
    name: "Emily Davis",
    email: "emily@example.com",
    role: "Student",
    status: "Active",
    courses: 3,
    lastActive: "5 hours ago",
  },
  {
    id: 5,
    name: "Robert Wilson",
    email: "robert@example.com",
    role: "Instructor",
    status: "Inactive",
    courses: null,
    lastActive: "2 days ago",
  },
  {
    id: 6,
    name: "Sophia Lee",
    email: "sophia@example.com",
    role: "Student",
    status: "Active",
    courses: 4,
    lastActive: "1 day ago",
  },
  {
    id: 7,
    name: "Daniel Kim",
    email: "daniel@example.com",
    role: "Student",
    status: "Inactive",
    courses: 2,
    lastActive: "1 week ago",
  },
  {
    id: 8,
    name: "Olivia Brown",
    email: "olivia@example.com",
    role: "Student",
    status: "Active",
    courses: 6,
    lastActive: "3 hours ago",
  },
  {
    id: 9,
    name: "Anna Lee",
    email: "anna@example.com",
    role: "Instructor",
    status: "Active",
    courses: null,
    lastActive: "Yesterday",
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* =========================================================
   Stat box
   ========================================================= */
function StatBox({
  label,
  value,
  icon: Icon,
  bg,
  color,
  index,
  inView,
}: {
  label: string;
  value: number;
  icon: typeof Users;
  bg: string;
  color: string;
  index: number;
  inView: boolean;
}) {
  const count = useCountUp(value, inView, 1000, 150 + index * 100);

  return (
    <Card
      style={inView ? anim("aum-fade-up", index * 90) : { opacity: 0 }}
      className="group cursor-default gap-0 py-0 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <CardContent className="flex items-center gap-4 p-5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${bg}`}
        >
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums text-gray-900">
            {count}
          </p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   Add / Edit dialog
   ========================================================= */
function UserFormDialog({
  open,
  onOpenChange,
  user,
  users,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AppUser | null;
  users: AppUser[];
  onSave: (data: UserForm) => void;
}) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "Student");
  const [status, setStatus] = useState<UStatus>(user?.status ?? "Active");
  const [courses, setCourses] = useState(
    user?.courses !== null && user ? String(user.courses) : "0",
  );
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const duplicate = users.some(
    (u) =>
      u.email.toLowerCase() === email.trim().toLowerCase() && u.id !== user?.id,
  );

  const errors = {
    name: name.trim().length < 2 ? "Enter a name (2+ characters)" : "",
    email: !EMAIL_RE.test(email.trim())
      ? "Enter a valid email address"
      : duplicate
        ? "This email is already in use"
        : "",
    courses:
      role === "Student" && Number(courses) < 0 ? "Cannot be negative" : "",
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    await wait(800);
    onSave({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      status,
      courses: role === "Student" ? Number(courses) : null,
    });
    setSaving(false);
  };

  const err = (msg: string) =>
    submitted && msg ? (
      <p className="mt-1.5 text-xs text-red-500">{msg}</p>
    ) : null;

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{user ? "Edit User" : "Add New User"}</DialogTitle>
            <DialogDescription>
              {user
                ? "Update the user's details and permissions."
                : "Create an account and assign a role."}
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label htmlFor="u-name" className="mb-2">
              Full name
            </Label>
            <Input
              id="u-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahim Uddin"
              aria-invalid={submitted && !!errors.name}
            />
            {err(errors.name)}
          </div>

          <div>
            <Label htmlFor="u-email" className="mb-2">
              Email
            </Label>
            <Input
              id="u-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              aria-invalid={submitted && !!errors.email}
            />
            {err(errors.email)}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-2">Role</Label>
              <Select
                value={role}
                onValueChange={(v) => v !== null && setRole(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Instructor">Instructor</SelectItem>
                  <SelectItem value="Student">Student</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2">Status</Label>
              <Select
                value={status}
                onValueChange={(v) => v !== null && setStatus(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {role === "Student" && (
            <div>
              <Label htmlFor="u-courses" className="mb-2">
                Enrolled courses
              </Label>
              <Input
                id="u-courses"
                type="number"
                min={0}
                value={courses}
                onChange={(e) => setCourses(e.target.value)}
              />
              {err(errors.courses)}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : user ? (
                "Save Changes"
              ) : (
                "Add User"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================
   Send email dialog
   ========================================================= */
function MailDialog({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: AppUser | null;
}) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  const subjectErr = subject.trim().length < 3 ? "Add a subject" : "";
  const messageErr = message.trim().length < 5 ? "Write a short message" : "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (subjectErr || messageErr || !target) return;

    setSending(true);
    await wait(1000);
    setSending(false);
    onOpenChange(false);
    toast.success(`Email sent to ${target.name}`);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !sending && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Send Email</DialogTitle>
            <DialogDescription>
              To: {target?.name} ({target?.email})
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label htmlFor="m-sub" className="mb-2">
              Subject
            </Label>
            <Input
              id="m-sub"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
            />
            {submitted && subjectErr && (
              <p className="mt-1.5 text-xs text-red-500">{subjectErr}</p>
            )}
          </div>
          <div>
            <Label htmlFor="m-msg" className="mb-2">
              Message
            </Label>
            <Textarea
              id="m-msg"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message..."
            />
            {submitted && messageErr && (
              <p className="mt-1.5 text-xs text-red-500">{messageErr}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={sending}
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={sending}
              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send
                </>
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
export default function AdminUserManagement() {
  const [users, setUsers] = useState<AppUser[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UStatus>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<AppUser | null>(null);

  const [mailOpen, setMailOpen] = useState(false);
  const [mailKey, setMailKey] = useState(0);
  const [mailTarget, setMailTarget] = useState<AppUser | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AppUser | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [statsRef, statsInView] = useInView<HTMLDivElement>(0.2);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchQ =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      const matchRole = roleFilter === "all" || u.role === roleFilter;
      const matchStatus = statusFilter === "all" || u.status === statusFilter;
      return matchQ && matchRole && matchStatus;
    });
  }, [users, query, roleFilter, statusFilter]);

  const stats = [
    {
      label: "Total Users",
      value: users.length,
      icon: Users,
      bg: "bg-blue-100",
      color: "text-blue-600",
    },
    {
      label: "Active",
      value: users.filter((u) => u.status === "Active").length,
      icon: UserCheck,
      bg: "bg-green-100",
      color: "text-green-600",
    },
    {
      label: "Instructors",
      value: users.filter((u) => u.role === "Instructor").length,
      icon: GraduationCap,
      bg: "bg-purple-100",
      color: "text-purple-600",
    },
    {
      label: "Students",
      value: users.filter((u) => u.role === "Student").length,
      icon: User,
      bg: "bg-orange-100",
      color: "text-orange-500",
    },
  ];

  /* ----- actions ----- */
  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const openEdit = (u: AppUser) => {
    setEditing(u);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const openMail = (u: AppUser) => {
    setMailTarget(u);
    setMailKey((k) => k + 1);
    setMailOpen(true);
  };

  const handleSave = (data: UserForm) => {
    if (editing) {
      setUsers((prev) =>
        prev.map((u) => (u.id === editing.id ? { ...u, ...data } : u)),
      );
      toast.success(`${data.name} updated`);
    } else {
      setUsers((prev) => [
        { id: Date.now(), ...data, lastActive: "Never" },
        ...prev,
      ]);
      toast.success(`${data.name} added as ${data.role}`);
    }
    setFormOpen(false);
  };

  const toggleStatus = (u: AppUser) => {
    const next: UStatus = u.status === "Active" ? "Inactive" : "Active";
    setUsers((prev) =>
      prev.map((x) => (x.id === u.id ? { ...x, status: next } : x)),
    );
    toast.success(`${u.name} is now ${next.toLowerCase()}`);
  };

  const askDelete = (u: AppUser) => {
    setDeleteTarget(u);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    const target = deleteTarget;
    if (!target) return;

    const index = users.findIndex((u) => u.id === target.id);
    setRemovingId(target.id);
    await wait(350);
    setUsers((prev) => prev.filter((u) => u.id !== target.id));
    setRemovingId(null);

    toast(`${target.name} deleted`, {
      action: {
        label: "Undo",
        onClick: () =>
          setUsers((prev) => {
            const copy = [...prev];
            copy.splice(Math.min(index, copy.length), 0, target);
            return copy;
          }),
      },
    });
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes aum-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes aum-slide-in { from { opacity: 0; transform: translateX(-16px) } to { opacity: 1; transform: translateX(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="aum-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div
        style={anim("aum-fade-up", 0)}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-gray-700">Manage users, roles, and permissions</p>
        <Button
          onClick={openAdd}
          className="group h-11 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30"
        >
          <Plus className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          Add User
        </Button>
      </div>

      {/* Stats */}
      <div
        ref={statsRef}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((s, i) => (
          <StatBox key={s.label} {...s} index={i} inView={statsInView} />
        ))}
      </div>

      {/* Filters */}
      <Card style={anim("aum-fade-up", 200)} className="gap-0 py-0">
        <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users..."
              className="h-11 pl-10"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Select
              value={roleFilter}
              onValueChange={(v) => v !== null && setRoleFilter(v)}
            >
              <SelectTrigger className="h-11 w-full sm:w-44">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="Admin">Admin</SelectItem>
                <SelectItem value="Instructor">Instructor</SelectItem>
                <SelectItem value="Student">Student</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(v) => v!==null &&
                setStatusFilter(v)
              }
            >
              <SelectTrigger className="h-11 w-full sm:w-44">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card
        style={anim("aum-fade-up", 300)}
        className="gap-0 overflow-hidden py-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b bg-gray-50/60 text-gray-900">
                <th className="px-6 py-4 font-semibold">User</th>
                <th className="px-4 py-4 font-semibold">Role</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Enrolled Courses</th>
                <th className="px-4 py-4 font-semibold">Last Active</th>
                <th className="px-6 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => {
                const rs = roleStyle[u.role];
                const RoleIcon = rs.icon;
                const removing = removingId === u.id;
                return (
                  <tr
                    key={u.id}
                    style={
                      removing
                        ? {
                            opacity: 0,
                            transform: "translateX(-24px)",
                            transition: "all 300ms ease",
                          }
                        : anim("aum-slide-in", 350 + Math.min(i, 10) * 60)
                    }
                    className="group border-b transition-colors last:border-0 hover:bg-blue-50/40"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg transition-transform duration-300 group-hover:scale-110 ${avatarColors[u.id % avatarColors.length]}`}
                        >
                          {u.name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-gray-900">{u.name}</p>
                          <p className="truncate text-sm text-gray-500">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <Badge
                        variant="outline"
                        className={`gap-1.5 px-3 py-1 ${rs.cls}`}
                      >
                        <RoleIcon className="h-3.5 w-3.5" />
                        {u.role}
                      </Badge>
                    </td>

                    <td className="px-4 py-4">
                      <button
                        onClick={() => toggleStatus(u)}
                        title="Click to toggle status"
                        className="cursor-pointer rounded-full transition-transform hover:scale-105 active:scale-95"
                      >
                        <Badge
                          variant="outline"
                          className={`gap-1.5 px-3 py-1 ${
                            u.status === "Active"
                              ? "border-green-200 bg-green-50 text-green-700"
                              : "border-gray-200 bg-gray-100 text-gray-600"
                          }`}
                        >
                          {u.status === "Active" ? (
                            <UserCheck className="h-3.5 w-3.5" />
                          ) : (
                            <UserX className="h-3.5 w-3.5" />
                          )}
                          {u.status}
                        </Badge>
                      </button>
                    </td>

                    <td className="px-4 py-4 text-gray-800">
                      {u.courses ?? "N/A"}
                    </td>
                    <td className="px-4 py-4 text-gray-700">{u.lastActive}</td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(u)}
                          aria-label={`Edit ${u.name}`}
                          className="h-9 w-9 cursor-pointer text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openMail(u)}
                          aria-label={`Email ${u.name}`}
                          className="h-9 w-9 cursor-pointer text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => askDelete(u)}
                          aria-label={`Delete ${u.name}`}
                          className="h-9 w-9 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                <SearchX className="h-8 w-8" />
              </div>
              <h4 className="text-lg font-medium text-gray-900">
                No users found
              </h4>
              <p className="mt-1 text-sm text-gray-500">
                Try a different search or filter.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
                className="mt-5 cursor-pointer"
              >
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </Card>

      <UserFormDialog
        key={`form-${formKey}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
        users={users}
        onSave={handleSave}
      />

      <MailDialog
        key={`mail-${mailKey}`}
        open={mailOpen}
        onOpenChange={setMailOpen}
        target={mailTarget}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name} ({deleteTarget?.email}) will lose access to
              the platform. You can undo this right after deleting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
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
