import { useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  Inbox,
  Loader2,
  Megaphone,
  MessageSquare,
  Pin,
  PinOff,
  Send,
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
import { toast } from "sonner";
import { anim, wait } from "@/components/Instructor/animations";

/* =========================================================
   Types & data
   ========================================================= */
type Audience = "all" | "students" | "instructors";
type Priority = "normal" | "important" | "urgent";
type Tab = "announcements" | "inbox";

interface Announcement {
  id: number;
  title: string;
  message: string;
  audience: Audience;
  priority: Priority;
  readRate: number;
  sent: string;
  pinned: boolean;
}

interface ChatMessage {
  from: "them" | "me";
  text: string;
  time: string;
}

interface Thread {
  id: number;
  name: string;
  role: "Student" | "Instructor";
  subject: string;
  unread: boolean;
  messages: ChatMessage[];
}

const audienceMeta: Record<Audience, { label: string; cls: string }> = {
  all: { label: "Everyone", cls: "bg-blue-100 text-blue-700" },
  students: { label: "Students", cls: "bg-green-100 text-green-700" },
  instructors: { label: "Instructors", cls: "bg-purple-100 text-purple-700" },
};

const priorityMeta: Record<Priority, { label: string; cls: string; active: string }> = {
  normal: { label: "Normal", cls: "bg-gray-100 text-gray-600", active: "border-gray-500 bg-gray-100 text-gray-800" },
  important: { label: "Important", cls: "bg-amber-100 text-amber-700", active: "border-amber-500 bg-amber-50 text-amber-700" },
  urgent: { label: "Urgent", cls: "bg-red-100 text-red-600", active: "border-red-500 bg-red-50 text-red-600" },
};

const templates = [
  { label: "Exam schedule", title: "Exam schedule update", message: "The examination schedule has been updated. Please check the Assessments section for the latest dates and rooms." },
  { label: "Maintenance", title: "Scheduled system maintenance", message: "The platform will be unavailable for a short maintenance window. Please save your work and plan accordingly." },
  { label: "Holiday", title: "Holiday notice", message: "The institution will remain closed on the upcoming public holiday. Classes will resume on the next working day." },
];

const initialAnnouncements: Announcement[] = [
  { id: 1, title: "Midterm exam schedule published", message: "The midterm schedule for all programs is now available in the Assessments section. Please review your dates carefully.", audience: "students", priority: "important", readRate: 78, sent: "2 days ago", pinned: true },
  { id: 2, title: "System maintenance on Friday", message: "The LMS will be offline from 11 PM to 1 AM for a scheduled upgrade. Save your work before this window.", audience: "all", priority: "urgent", readRate: 64, sent: "Yesterday", pinned: false },
  { id: 3, title: "New grading policy for Spring", message: "Updated grade scale and assessment weights are effective from this semester. See Grading System for details.", audience: "instructors", priority: "normal", readRate: 91, sent: "Last week", pinned: false },
  { id: 4, title: "Welcome to the new semester", message: "Wishing everyone a productive semester ahead. Reach out to the admin office if you need any help.", audience: "all", priority: "normal", readRate: 88, sent: "2 weeks ago", pinned: false },
];

const initialThreads: Thread[] = [
  {
    id: 1, name: "Mike Johnson", role: "Student", subject: "Unable to access course materials", unread: true,
    messages: [{ from: "them", text: "Hello, I can't open the Module 3 files in Advanced React Patterns. Could you please check?", time: "10:12 AM" }],
  },
  {
    id: 2, name: "Dr. Karim Hossain", role: "Instructor", subject: "Request: extend assessment deadline", unread: true,
    messages: [{ from: "them", text: "Could we extend the HTML & CSS project deadline by two days? Several students faced lab downtime.", time: "9:40 AM" }],
  },
  {
    id: 3, name: "Emily Davis", role: "Student", subject: "Grade correction", unread: false,
    messages: [
      { from: "them", text: "I think my practical score was entered incorrectly.", time: "Yesterday" },
      { from: "me", text: "Thanks for letting us know. I'll look into it and update you shortly.", time: "Yesterday" },
    ],
  },
  {
    id: 4, name: "Sadia Islam", role: "Instructor", subject: "New course approval", unread: false,
    messages: [{ from: "them", text: "Database Design Fundamentals is ready for review whenever you have time.", time: "Mon" }],
  },
];

/* =========================================================
   Page
   ========================================================= */
export default function AdminCommunication() {
  const [tab, setTab] = useState<Tab>("announcements");
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements);
  const [threads, setThreads] = useState<Thread[]>(initialThreads);
  const [ready, setReady] = useState(false);

  // compose
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [priority, setPriority] = useState<Priority>("normal");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  // inbox
  const [activeId, setActiveId] = useState<number>(1);
  const [reply, setReply] = useState("");
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 250);
    return () => clearTimeout(t);
  }, []);

  const active = threads.find((t) => t.id === activeId) ?? null;

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [active?.messages.length, activeId, tab]);

  const unreadCount = threads.filter((t) => t.unread).length;

  const sorted = useMemo(
    () => [...announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    [announcements]
  );

  const stats = [
    { label: "Announcements Sent", value: String(announcements.length), color: "text-blue-600", bg: "bg-blue-100", icon: Megaphone },
    {
      label: "Avg Read Rate",
      value: `${announcements.length ? Math.round(announcements.reduce((s, a) => s + a.readRate, 0) / announcements.length) : 0}%`,
      color: "text-green-600",
      bg: "bg-green-100",
      icon: Eye,
    },
    { label: "Unread Messages", value: String(unreadCount), color: "text-orange-600", bg: "bg-orange-100", icon: Inbox },
    { label: "People Reachable", value: "412", color: "text-purple-600", bg: "bg-purple-100", icon: Users },
  ];

  const errors = {
    title: title.trim().length < 3 ? "Enter a title (3+ characters)" : "",
    message: message.trim().length < 10 ? "Write a message (10+ characters)" : "",
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;

    setSending(true);
    await wait(900);
    setAnnouncements((prev) => [
      { id: Date.now(), title: title.trim(), message: message.trim(), audience, priority, readRate: 0, sent: "Just now", pinned: false },
      ...prev,
    ]);
    setSending(false);
    setTitle("");
    setMessage("");
    setPriority("normal");
    setSubmitted(false);
    toast.success(`Announcement sent to ${audienceMeta[audience].label.toLowerCase()}`);
  };

  const togglePin = (id: number) =>
    setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)));

  const removeAnnouncement = async (a: Announcement) => {
    const snapshot = announcements;
    setRemovingId(a.id);
    await wait(350);
    setAnnouncements((prev) => prev.filter((x) => x.id !== a.id));
    setRemovingId(null);
    toast(`"${a.title}" deleted`, { action: { label: "Undo", onClick: () => setAnnouncements(snapshot) } });
  };

  const openThread = (id: number) => {
    setActiveId(id);
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: false } : t)));
  };

  const sendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !active) return;
    setThreads((prev) =>
      prev.map((t) => (t.id === active.id ? { ...t, messages: [...t.messages, { from: "me", text, time: "Just now" }] } : t))
    );
    setReply("");
  };

  const err = (m: string) => (submitted && m ? <p className="mt-1.5 text-xs text-red-500">{m}</p> : null);

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes acn-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes acn-pop { 0% { opacity: 0; transform: scale(.92) translateY(8px) } 100% { opacity: 1; transform: scale(1) translateY(0) } }
        @media (prefers-reduced-motion: reduce) { [style*="acn-"] { animation: none !important; } }
      `}</style>

      {/* Header */}
      <div style={anim("acn-fade-up", 0)}>
        <h3 className="text-lg text-gray-900">Communication</h3>
        <p className="mt-1 text-sm text-gray-600">Broadcast announcements and respond to messages from students and instructors</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={anim("acn-fade-up", 60 + i * 80)}>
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

      {/* Tabs */}
      <div style={anim("acn-fade-up", 200)} className="flex flex-wrap gap-3">
        {([
          { key: "announcements", label: "Announcements", icon: Megaphone, count: announcements.length },
          { key: "inbox", label: "Inbox", icon: MessageSquare, count: unreadCount },
        ] as const).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-5 text-[15px] transition-all ${
                tab === t.key
                  ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "bg-white text-gray-700 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.key ? "bg-white/25 text-white" : t.key === "inbox" && t.count > 0 ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-600"}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ============ Announcements ============ */}
      {tab === "announcements" && (
        <div key="announcements" className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* compose */}
          <div style={anim("acn-fade-up", 0)} className="lg:col-span-2">
            <Card className="gap-0 py-0 lg:sticky lg:top-4">
              <CardContent className="p-6">
                <div className="mb-4 flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-blue-600" />
                  <h4 className="text-[17px] text-gray-900">New Announcement</h4>
                </div>

                <div className="mb-4 flex flex-wrap gap-2">
                  {templates.map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => {
                        setTitle(t.title);
                        setMessage(t.message);
                      }}
                      className="cursor-pointer rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-700 transition-all hover:-translate-y-0.5 hover:bg-blue-100"
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={send} className="space-y-4">
                  <div>
                    <Label htmlFor="cm-title" className="mb-2">Title</Label>
                    <Input id="cm-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title" aria-invalid={submitted && !!errors.title} />
                    {err(errors.title)}
                  </div>

                  <div>
                    <Label htmlFor="cm-msg" className="mb-2">Message</Label>
                    <textarea
                      id="cm-msg"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your announcement..."
                      className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    />
                    <div className="flex justify-between">
                      {err(errors.message) ?? <span />}
                      <span className="mt-1.5 text-xs text-gray-400">{message.length}/500</span>
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2">Audience</Label>
                    <Select value={audience} onValueChange={(v) => v !== null && setAudience(v)}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Everyone</SelectItem>
                        <SelectItem value="students">Students only</SelectItem>
                        <SelectItem value="instructors">Instructors only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="mb-2">Priority</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(Object.keys(priorityMeta) as Priority[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPriority(p)}
                          className={`cursor-pointer rounded-lg border px-3 py-2 text-sm transition-all ${
                            priority === p ? priorityMeta[p].active : "bg-white text-gray-600 hover:bg-gray-50"
                          }`}
                        >
                          {priorityMeta[p].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={sending}
                    className="group h-11 w-full cursor-pointer bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700"
                  >
                    {sending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending...</>
                    ) : (
                      <><Send className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />Send Announcement</>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* list */}
          <div className="space-y-4 lg:col-span-3">
            {sorted.length === 0 && (
              <div className="flex flex-col items-center rounded-2xl border border-dashed bg-white px-6 py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                  <Megaphone className="h-8 w-8" />
                </div>
                <h4 className="text-lg font-medium text-gray-900">No announcements yet</h4>
                <p className="mt-1 text-sm text-gray-500">Compose your first announcement on the left.</p>
              </div>
            )}
            {sorted.map((a, i) => (
              <div key={a.id} style={anim("acn-fade-up", 80 + Math.min(i, 8) * 80)}>
                <Card
                  className={`group relative gap-0 overflow-hidden py-0 transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10 ${
                    removingId === a.id ? "pointer-events-none scale-95 opacity-0" : ""
                  }`}
                >
                  <div className={`absolute inset-y-0 left-0 w-1 ${a.priority === "urgent" ? "bg-red-500" : a.priority === "important" ? "bg-amber-400" : "bg-blue-400"}`} />
                  <CardContent className="p-6 pl-7">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          {a.pinned && (
                            <span className="flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-xs text-white">
                              <Pin className="h-3 w-3" />Pinned
                            </span>
                          )}
                          <span className={`rounded-md px-2.5 py-1 text-xs ${priorityMeta[a.priority].cls}`}>{priorityMeta[a.priority].label}</span>
                          <span className={`rounded-md px-2.5 py-1 text-xs ${audienceMeta[a.audience].cls}`}>{audienceMeta[a.audience].label}</span>
                        </div>
                        <h4 className="text-[17px] leading-snug text-gray-900 transition-colors group-hover:text-blue-700">{a.title}</h4>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => togglePin(a.id)}
                          aria-label={a.pinned ? "Unpin" : "Pin"}
                          className="h-9 w-9 cursor-pointer text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          {a.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeAnnouncement(a)}
                          aria-label="Delete"
                          className="h-9 w-9 cursor-pointer text-gray-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm text-gray-600">{a.message}</p>

                    <div className="mt-4 flex items-center gap-4">
                      <div className="flex-1">
                        <div className="mb-1 flex justify-between text-xs text-gray-500">
                          <span>Read by</span>
                          <span>{a.readRate}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-all duration-1000 ease-out"
                            style={{ width: ready ? `${a.readRate}%` : "0%", transitionDelay: `${300 + i * 80}ms` }}
                          />
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-gray-400">{a.sent}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============ Inbox ============ */}
      {tab === "inbox" && (
        <div key="inbox" style={anim("acn-fade-up", 0)}>
          <Card className="gap-0 overflow-hidden py-0">
            <div className="grid min-h-[480px] grid-cols-1 md:grid-cols-5">
              {/* thread list */}
              <div className="border-b md:col-span-2 md:border-b-0 md:border-r">
                <div className="border-b px-5 py-4">
                  <h4 className="text-[16px] text-gray-900">Messages</h4>
                </div>
                <div className="max-h-[420px] divide-y overflow-y-auto">
                  {threads.map((t, i) => (
                    <button
                      key={t.id}
                      onClick={() => openThread(t.id)}
                      style={anim("acn-fade-up", i * 70, 450)}
                      className={`flex w-full cursor-pointer items-start gap-3 px-5 py-4 text-left transition-colors ${
                        activeId === t.id ? "bg-blue-50" : "hover:bg-gray-50"
                      }`}
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm ${t.role === "Instructor" ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600"}`}>
                        {t.name.replace("Dr. ", "")[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`truncate text-sm ${t.unread ? "font-semibold text-gray-900" : "text-gray-800"}`}>{t.name}</p>
                          {t.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
                        </div>
                        <p className="truncate text-xs text-gray-500">{t.subject}</p>
                        <p className="mt-0.5 truncate text-xs text-gray-400">{t.messages[t.messages.length - 1].text}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* conversation */}
              <div className="flex flex-col md:col-span-3">
                {active ? (
                  <>
                    <div className="flex items-center gap-3 border-b px-6 py-4">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full text-sm ${active.role === "Instructor" ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600"}`}>
                        {active.name.replace("Dr. ", "")[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-gray-900">{active.name} <span className="text-gray-400">· {active.role}</span></p>
                        <p className="truncate text-xs text-gray-500">{active.subject}</p>
                      </div>
                    </div>

                    <div className="max-h-[320px] flex-1 space-y-3 overflow-y-auto bg-gray-50/50 px-6 py-5">
                      {active.messages.map((m, i) => (
                        <div key={i} style={anim("acn-pop", 0, 300)} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.from === "me" ? "rounded-br-md bg-blue-600 text-white" : "rounded-bl-md border bg-white text-gray-800"}`}>
                            <p>{m.text}</p>
                            <p className={`mt-1 text-[11px] ${m.from === "me" ? "text-blue-100" : "text-gray-400"}`}>{m.time}</p>
                          </div>
                        </div>
                      ))}
                      <div ref={chatEnd} />
                    </div>

                    <form onSubmit={sendReply} className="flex gap-2 border-t p-4">
                      <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply..." className="h-11" />
                      <Button type="submit" disabled={!reply.trim()} className="h-11 shrink-0 cursor-pointer bg-blue-600 px-5 text-white hover:bg-blue-700">
                        <Send className="h-4 w-4" />
                        <span className="sr-only">Send</span>
                      </Button>
                    </form>
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                      <MessageSquare className="h-8 w-8" />
                    </div>
                    <p className="text-gray-900">Select a conversation</p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}