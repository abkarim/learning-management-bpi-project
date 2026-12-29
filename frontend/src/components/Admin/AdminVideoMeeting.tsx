import { useMemo, useState } from "react";
import {
  CalendarClock,
  CalendarX2,
  Clock,
  Copy,
  Loader2,
  Plus,
  Radio,
  Users,
  Video,
  XCircle,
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
type MStatus = "live" | "upcoming" | "completed" | "cancelled";
type TabKey = "all" | MStatus;

interface Meeting {
  id: number;
  title: string;
  host: string;
  audience: string;
  dayOffset: number;
  time: string; // HH:MM (24h)
  duration: number; // minutes
  participants: number;
  status: MStatus;
  link: string;
}

interface FormValues {
  title: string;
  host: string;
  audience: string;
  date: string;
  time: string;
  duration: number;
  participants: number;
}

const hosts = ["Dr. Karim Hossain", "Nadia Rahman", "Prof. Alam", "Sadia Islam", "Admin Office"];
const audiences = [
  "All Students",
  "Instructors",
  "Department Heads",
  "Introduction to Web Development",
  "Advanced React Patterns",
  "Data Structures & Algorithms",
  "Database Design Fundamentals",
];

const statusMeta: Record<MStatus, { label: string; cls: string }> = {
  live: { label: "Live now", cls: "bg-red-100 text-red-600" },
  upcoming: { label: "Upcoming", cls: "bg-blue-100 text-blue-700" },
  completed: { label: "Completed", cls: "bg-gray-100 text-gray-600" },
  cancelled: { label: "Cancelled", cls: "bg-amber-100 text-amber-700" },
};

const initialMeetings: Meeting[] = [
  { id: 1, title: "Advanced React – Live Q&A", host: "Nadia Rahman", audience: audiences[4], dayOffset: 0, time: "10:00", duration: 60, participants: 64, status: "live", link: "meet.lms.edu/rct-qa01" },
  { id: 2, title: "Faculty Weekly Sync", host: "Admin Office", audience: "Instructors", dayOffset: 0, time: "15:00", duration: 45, participants: 12, status: "upcoming", link: "meet.lms.edu/fac-sync" },
  { id: 3, title: "Web Development Orientation", host: "Dr. Karim Hossain", audience: audiences[3], dayOffset: 1, time: "11:00", duration: 60, participants: 112, status: "upcoming", link: "meet.lms.edu/web-ori2" },
  { id: 4, title: "DSA Exam Briefing", host: "Prof. Alam", audience: audiences[5], dayOffset: 3, time: "09:30", duration: 30, participants: 180, status: "upcoming", link: "meet.lms.edu/dsa-brf9" },
  { id: 5, title: "Department Heads Meeting", host: "Admin Office", audience: "Department Heads", dayOffset: 5, time: "14:00", duration: 90, participants: 8, status: "upcoming", link: "meet.lms.edu/dept-hd5" },
  { id: 6, title: "Database Design Workshop", host: "Sadia Islam", audience: audiences[6], dayOffset: -2, time: "13:00", duration: 90, participants: 58, status: "completed", link: "meet.lms.edu/db-work3" },
  { id: 7, title: "Platform Training for Instructors", host: "Admin Office", audience: "Instructors", dayOffset: -6, time: "16:00", duration: 60, participants: 21, status: "completed", link: "meet.lms.edu/trn-ins7" },
  { id: 8, title: "Guest Lecture: Cloud Careers", host: "Prof. Alam", audience: "All Students", dayOffset: 2, time: "17:00", duration: 60, participants: 0, status: "cancelled", link: "meet.lms.edu/gst-cld8" },
];

/* =========================================================
   Helpers
   ========================================================= */
const DAY = 86400000;
const dateOf = (offset: number) => new Date(Date.now() + offset * DAY);

const fmt12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const endTime = (t: string, d: number) => {
  const [h, m] = t.split(":").map(Number);
  const tot = h * 60 + m + d;
  return `${String(Math.floor(tot / 60) % 24).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`;
};

const randomLink = () => {
  const s = Math.random().toString(36).slice(2, 10);
  return `meet.lms.edu/${s.slice(0, 3)}-${s.slice(3)}`;
};

/* =========================================================
   Schedule dialog
   ========================================================= */
function ScheduleDialog({
  open,
  onOpenChange,
  defaultDate,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultDate: string;
  onSave: (v: FormValues) => void;
}) {
  const [title, setTitle] = useState("");
  const [host, setHost] = useState(hosts[0]);
  const [audience, setAudience] = useState(audiences[0]);
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("10:00");
  const [duration, setDuration] = useState("60");
  const [capacity, setCapacity] = useState("100");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
    title: title.trim().length < 3 ? "Enter a title (3+ characters)" : "",
    date: !date ? "Pick a date" : "",
    time: !time ? "Pick a time" : "",
    capacity: Number(capacity) < 1 ? "At least 1 participant" : "",
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    await wait(800);
    onSave({ title: title.trim(), host, audience, date, time, duration: Number(duration), participants: Number(capacity) });
    setSaving(false);
  };

  const err = (m: string) => (submitted && m ? <p className="mt-1.5 text-xs text-red-500">{m}</p> : null);

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Schedule Meeting</DialogTitle>
            <DialogDescription>A meeting link is generated automatically and shared with the audience.</DialogDescription>
          </DialogHeader>

          <div>
            <Label htmlFor="vm-title" className="mb-2">Title</Label>
            <Input id="vm-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Semester kickoff" aria-invalid={submitted && !!errors.title} />
            {err(errors.title)}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-2">Host</Label>
              <Select value={host} onValueChange={(v) => setHost(v ?? hosts[0])}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {hosts.map((h) => (<SelectItem key={h} value={h}>{h}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2">Audience</Label>
              <Select value={audience} onValueChange={(v) => setAudience(v ?? audiences[0])}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {audiences.map((a) => (<SelectItem key={a} value={a}>{a}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="vm-date" className="mb-2">Date</Label>
              <Input id="vm-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              {err(errors.date)}
            </div>
            <div>
              <Label htmlFor="vm-time" className="mb-2">Start time</Label>
              <Input id="vm-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              {err(errors.time)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-2">Duration</Label>
              <Select value={duration} onValueChange={(v) => setDuration(v ?? "60")}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["30", "45", "60", "90", "120"].map((d) => (<SelectItem key={d} value={d}>{d} minutes</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="vm-cap" className="mb-2">Max participants</Label>
              <Input id="vm-cap" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
              {err(errors.capacity)}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)} className="cursor-pointer">Cancel</Button>
            <Button type="submit" disabled={saving} className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700">
              {saving ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Scheduling...</>) : "Schedule Meeting"}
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
export default function AdminVideoMeeting() {
  const [meetings, setMeetings] = useState<Meeting[]>(initialMeetings);
  const [tab, setTab] = useState<TabKey>("all");
  const [day, setDay] = useState<number | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [cancelTarget, setCancelTarget] = useState<Meeting | null>(null);

  /* ----- week strip ----- */
  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        offset: i,
        date: dateOf(i),
        count: meetings.filter((m) => m.dayOffset === i && m.status !== "cancelled").length,
      })),
    [meetings]
  );

  const countOf = (k: TabKey) => (k === "all" ? meetings.length : meetings.filter((m) => m.status === k).length);

  const filtered = useMemo(
    () =>
      meetings
        .filter((m) => (tab === "all" || m.status === tab) && (day === null || m.dayOffset === day))
        .sort((a, b) => a.dayOffset - b.dayOffset || a.time.localeCompare(b.time)),
    [meetings, tab, day]
  );

  const stats = [
    { label: "Live Now", value: String(countOf("live")), color: "text-red-600", bg: "bg-red-100", icon: Radio },
    { label: "Today", value: String(meetings.filter((m) => m.dayOffset === 0 && m.status !== "cancelled").length), color: "text-blue-600", bg: "bg-blue-100", icon: CalendarClock },
    { label: "Upcoming", value: String(countOf("upcoming")), color: "text-green-600", bg: "bg-green-100", icon: Video },
    { label: "Total Participants", value: String(meetings.filter((m) => m.status !== "cancelled").reduce((s, m) => s + m.participants, 0)), color: "text-purple-600", bg: "bg-purple-100", icon: Users },
  ];

  const tabs: { key: TabKey; label: string }[] = [
    { key: "all", label: "All" },
    { key: "live", label: "Live" },
    { key: "upcoming", label: "Upcoming" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  const handleSave = (v: FormValues) => {
    const today = new Date().toISOString().slice(0, 10);
    const dayOffset = Math.round((new Date(v.date).getTime() - new Date(today).getTime()) / DAY);
    setMeetings((prev) => [
      {
        id: Date.now(),
        title: v.title,
        host: v.host,
        audience: v.audience,
        dayOffset,
        time: v.time,
        duration: v.duration,
        participants: v.participants,
        status: dayOffset < 0 ? "completed" : "upcoming",
        link: randomLink(),
      },
      ...prev,
    ]);
    setFormOpen(false);
    toast.success("Meeting scheduled");
  };

  const copyLink = async (m: Meeting) => {
    try {
      await navigator.clipboard.writeText(`https://${m.link}`);
      toast.success("Meeting link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const join = (m: Meeting) => toast.success(`Joining "${m.title}"...`);

  const confirmCancel = () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    const snapshot = meetings;
    setMeetings((prev) => prev.map((m) => (m.id === target.id ? { ...m, status: "cancelled" } : m)));
    setCancelTarget(null);
    toast(`"${target.title}" cancelled`, { action: { label: "Undo", onClick: () => setMeetings(snapshot) } });
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes avm-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="avm-"] { animation: none !important; } .animate-ping { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div style={anim("avm-fade-up", 0)} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg text-gray-900">Video Meetings</h3>
          <p className="mt-1 text-sm text-gray-600">Schedule, monitor and manage online sessions across the institution</p>
        </div>
        <Button
          onClick={() => {
            setFormKey((k) => k + 1);
            setFormOpen(true);
          }}
          className="group h-11 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700"
        >
          <Plus className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          Schedule Meeting
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={anim("avm-fade-up", 60 + i * 80)}>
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

      {/* Week strip */}
      <div style={anim("avm-fade-up", 220)}>
        <Card className="gap-0 py-0">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-[16px] text-gray-900">This Week</h4>
              {day !== null && (
                <button onClick={() => setDay(null)} className="cursor-pointer text-sm text-blue-600 hover:underline">
                  Clear day filter
                </button>
              )}
            </div>
            <div className="grid grid-cols-7 gap-2 sm:gap-3">
              {week.map((d) => {
                const selected = day === d.offset;
                return (
                  <button
                    key={d.offset}
                    onClick={() => setDay(selected ? null : d.offset)}
                    className={`flex cursor-pointer flex-col items-center rounded-xl border px-1 py-3 transition-all duration-300 hover:-translate-y-1 ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : d.offset === 0
                        ? "border-blue-300 bg-blue-50 text-blue-700"
                        : "bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50"
                    }`}
                  >
                    <span className={`text-xs ${selected ? "text-blue-100" : "text-gray-500"}`}>
                      {d.date.toLocaleDateString("en-US", { weekday: "short" })}
                    </span>
                    <span className="mt-0.5 text-lg font-semibold">{d.date.getDate()}</span>
                    <span className={`mt-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] ${
                      d.count === 0 ? "text-gray-300" : selected ? "bg-white/25 text-white" : "bg-blue-100 text-blue-700"
                    }`}>
                      {d.count === 0 ? "–" : d.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div style={anim("avm-fade-up", 300)} className="flex flex-wrap gap-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-5 text-[15px] transition-all ${
              tab === t.key
                ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "bg-white text-gray-700 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.key ? "bg-white/25 text-white" : "bg-gray-100 text-gray-600"}`}>
              {countOf(t.key)}
            </span>
          </button>
        ))}
      </div>

      {/* Meeting list */}
      {filtered.length > 0 ? (
        <div key={`${tab}-${day}`} className="space-y-4">
          {filtered.map((m, i) => {
            const d = dateOf(m.dayOffset);
            const live = m.status === "live";
            const canCancel = m.status === "upcoming" || m.status === "live";
            return (
              <div key={m.id} style={anim("avm-fade-up", 60 + Math.min(i, 8) * 80)}>
                <Card
                  className={`group relative gap-0 overflow-hidden py-0 transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10 ${
                    m.status === "cancelled" ? "opacity-70" : ""
                  }`}
                >
                  {live && <div className="absolute inset-y-0 left-0 w-1 bg-red-500" />}
                  <CardContent className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center">
                    {/* date block */}
                    <div className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${live ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"}`}>
                      <span className="text-xs uppercase">{d.toLocaleDateString("en-US", { month: "short" })}</span>
                      <span className="text-2xl font-semibold leading-none">{d.getDate()}</span>
                    </div>

                    {/* info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-[17px] leading-snug text-gray-900 transition-colors group-hover:text-blue-700">{m.title}</h4>
                        <span className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs ${statusMeta[m.status].cls}`}>
                          {live && (
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                            </span>
                          )}
                          {statusMeta[m.status].label}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">Hosted by {m.host} · {m.audience}</p>
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
                        <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-gray-400" />{fmt12(m.time)} – {fmt12(endTime(m.time, m.duration))}</span>
                        <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-gray-400" />{m.participants} {m.status === "completed" ? "attended" : m.status === "live" ? "joined" : "registered"}</span>
                      </div>
                    </div>

                    {/* actions */}
                    <div className="flex shrink-0 gap-2">
                      {live && (
                        <Button onClick={() => join(m)} className="h-10 cursor-pointer bg-red-600 px-5 text-white shadow-md shadow-red-600/20 hover:bg-red-700">
                          <Video className="mr-2 h-4 w-4" />
                          Join
                        </Button>
                      )}
                      {m.status === "upcoming" && (
                        <Button onClick={() => join(m)} className="h-10 cursor-pointer bg-blue-600 px-5 text-white shadow-md shadow-blue-600/20 hover:bg-blue-700">
                          <Video className="mr-2 h-4 w-4" />
                          Start
                        </Button>
                      )}
                      {m.status !== "cancelled" && m.status !== "completed" && (
                        <Button variant="outline" size="icon" onClick={() => copyLink(m)} aria-label="Copy link" className="h-10 w-10 cursor-pointer hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600">
                          <Copy className="h-4 w-4" />
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setCancelTarget(m)}
                          aria-label="Cancel meeting"
                          className="h-10 w-10 cursor-pointer border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={anim("avm-fade-up", 0)} className="flex flex-col items-center rounded-2xl border border-dashed bg-white px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
            <CalendarX2 className="h-8 w-8" />
          </div>
          <h4 className="text-lg font-medium text-gray-900">No meetings found</h4>
          <p className="mt-1 text-sm text-gray-500">Nothing matches this filter. Try another day or status.</p>
          <Button
            variant="outline"
            onClick={() => {
              setTab("all");
              setDay(null);
            }}
            className="mt-5 cursor-pointer"
          >
            Clear filters
          </Button>
        </div>
      )}

      <ScheduleDialog key={formKey} open={formOpen} onOpenChange={setFormOpen} defaultDate={todayStr} onSave={handleSave} />

      {/* Cancel confirm */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this meeting?</AlertDialogTitle>
            <AlertDialogDescription>
              "{cancelTarget?.title}" will be cancelled and its {cancelTarget?.participants ?? 0} participant(s) will be notified. You can undo this right after.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Keep meeting</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancel} className="cursor-pointer bg-red-600 text-white hover:bg-red-700">
              Cancel meeting
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}