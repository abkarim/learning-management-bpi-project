import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  FileText,
  TrendingUp,
  UserPlus,
  Users,
  PlusCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { anim, useCountUp, useInView } from "@/components/Instructor/animations";

/* =========================================================
   Data
   ========================================================= */
const stats = [
  { label: "Total Users", value: 1234, decimals: 0, suffix: "", hint: "+171 this month", icon: Users, bg: "bg-blue-100", color: "text-blue-600", glow: "hover:shadow-blue-500/20 hover:border-blue-300" },
  { label: "Active Courses", value: 42, decimals: 0, suffix: "", hint: "5 added recently", icon: BookOpen, bg: "bg-green-100", color: "text-green-600", glow: "hover:shadow-green-500/20 hover:border-green-300" },
  { label: "Assessments", value: 156, decimals: 0, suffix: "", hint: "23 pending review", icon: Award, bg: "bg-purple-100", color: "text-purple-600", glow: "hover:shadow-purple-500/20 hover:border-purple-300" },
  { label: "System Uptime", value: 99.9, decimals: 1, suffix: "%", hint: "Last incident 41 days ago", icon: TrendingUp, bg: "bg-orange-100", color: "text-orange-500", glow: "hover:shadow-orange-500/20 hover:border-orange-300" },
];

const userSegments = [
  { label: "Students", value: 1128, color: "#2563eb" },
  { label: "Instructors", value: 94, color: "#7c3aed" },
  { label: "Admins", value: 12, color: "#f97316" },
];

const registrations = [
  { month: "Jul", value: 64 },
  { month: "Aug", value: 88 },
  { month: "Sep", value: 105 },
  { month: "Oct", value: 126 },
  { month: "Nov", value: 149 },
  { month: "Dec", value: 171 },
];

const activities = [
  { dot: "bg-blue-500", ping: "bg-blue-400", text: 'New student enrolled in "Web Development 101"', time: "1 hour ago" },
  { dot: "bg-orange-500", ping: "bg-orange-400", text: "15 assessments submitted for review", time: "3 hours ago" },
  { dot: "bg-green-500", ping: "bg-green-400", text: 'Course "Advanced React" published successfully', time: "1 day ago" },
  { dot: "bg-purple-500", ping: "bg-purple-400", text: "42 new users imported via Bulk Import", time: "2 days ago" },
];

/* =========================================================
   Helpers
   ========================================================= */
/** Scroll korle fade-up hoy; bhitore inView paoa jay */
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: (inView: boolean) => ReactNode;
  delay?: number;
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLDivElement>(0.12);
  return (
    <div
      ref={ref}
      style={inView ? anim("adb-fade-up", delay, 700) : { opacity: 0 }}
      className={className}
    >
      {children(inView)}
    </div>
  );
}

function StatCard({ stat, index }: { stat: (typeof stats)[number]; index: number }) {
  const { label, value, decimals, suffix, hint, icon: Icon, bg, color, glow } = stat;
  const count = useCountUp(value, true, 1300, 300 + index * 120, decimals);

  return (
    <Card
      style={anim("adb-fade-up", 150 + index * 100)}
      className={`group cursor-default gap-0 py-0 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${glow}`}
    >
      <CardContent className="p-7">
        <div
          className={`mb-5 flex h-14 w-14 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${bg}`}
        >
          <Icon className={`h-6 w-6 ${color}`} />
        </div>
        <p className="text-gray-500">{label}</p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-gray-900">
          {count.toLocaleString(undefined, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })}
          {suffix}
        </p>
        <p className="mt-2 text-xs text-gray-400 transition-colors group-hover:text-gray-600">{hint}</p>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   Donut: user distribution
   ========================================================= */
function UserDistribution({ inView }: { inView: boolean }) {
  const [hover, setHover] = useState<number | null>(null);

  const total = userSegments.reduce((s, x) => s + x.value, 0);
  const R = 40;
  const C = 2 * Math.PI * R;
  const totalCount = useCountUp(total, inView, 1400, 300);

  // bairer variable bodlano chhara: protiti segment-er ager segment gulor jogfol theke start ber kori
  const arcs = userSegments.map((s, i) => {
    const before = userSegments.slice(0, i).reduce((sum, x) => sum + x.value, 0);
    const frac = s.value / total;
    return { ...s, frac, start: (before / total) * C, len: Math.max(frac * C - 2, 0) };
  });

  const active = hover !== null ? userSegments[hover] : null;

  return (
    <div className="flex flex-col items-center gap-8 sm:flex-row sm:justify-around">
      {/* Donut */}
      <div className="relative h-48 w-48 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="12" stroke="#f3f4f6" />
          {arcs.map((a, i) => (
            <circle
              key={a.label}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              stroke={a.color}
              strokeWidth={hover === i ? 15 : 12}
              strokeDasharray={`${inView ? a.len : 0} ${C}`}
              strokeDashoffset={-a.start}
              className="adb-motion cursor-pointer"
              style={{
                transition: `stroke-dasharray 1300ms cubic-bezier(.22,1,.36,1) ${300 + i * 200}ms, stroke-width 200ms ease`,
                opacity: hover === null || hover === i ? 1 : 0.45,
              }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums text-gray-900">
            {(active ? active.value : totalCount).toLocaleString()}
          </span>
          <span className="text-xs text-gray-500">{active ? active.label : "Total users"}</span>
        </div>
      </div>

      {/* Legend */}
      <div className="w-full max-w-xs space-y-2">
        {userSegments.map((s, i) => (
          <div
            key={s.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className={`flex cursor-default items-center justify-between rounded-lg px-4 py-3 transition-colors ${
              hover === i ? "bg-gray-100" : "bg-gray-50"
            }`}
          >
            <span className="flex items-center gap-3 text-gray-700">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="text-sm tabular-nums text-gray-900">
              {s.value.toLocaleString()}
              <span className="ml-2 text-xs text-gray-400">
                {((s.value / total) * 100).toFixed(1)}%
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   Bars: new registrations
   ========================================================= */
function RegistrationsChart({ inView }: { inView: boolean }) {
  const max = Math.max(...registrations.map((r) => r.value));

  return (
    <div className="grid grid-cols-6 gap-3 sm:gap-5">
      {registrations.map((r, i) => {
        const last = i === registrations.length - 1;
        return (
          <div key={r.month} className="group flex flex-col items-center gap-2">
            <div className="relative flex h-44 w-full items-end justify-center">
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2 py-0.5 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                {r.value} users
              </span>
              <div
                className={`adb-motion w-full max-w-12 rounded-t-lg bg-gradient-to-t transition-[filter] duration-300 group-hover:brightness-110 ${
                  last ? "from-purple-600 to-indigo-400" : "from-blue-500 to-blue-300"
                }`}
                style={{
                  height: inView ? `${(r.value / max) * 100}%` : "0%",
                  transition: `height 1000ms cubic-bezier(.22,1,.36,1) ${i * 100}ms, filter 300ms`,
                }}
              />
            </div>
            <span className={`text-xs ${last ? "font-semibold text-purple-600" : "text-gray-500"}`}>
              {r.month}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* =========================================================
   Page
   ========================================================= */
export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const rawName: string = user.name ?? "admin";
  const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  // jate page load-er por ekbar animation shuru hoy
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 200);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="space-y-8">
      <style>{`
        @keyframes adb-fade-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes adb-slide-in { from { opacity: 0; transform: translateX(-20px) } to { opacity: 1; transform: translateX(0) } }
        @keyframes adb-float { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-14px) } }
        @keyframes adb-gradient { 0% { background-position: 0% 50% } 50% { background-position: 100% 50% } 100% { background-position: 0% 50% } }
        @keyframes adb-wave { 0%, 60%, 100% { transform: rotate(0) } 10%, 30% { transform: rotate(14deg) } 20%, 40% { transform: rotate(-8deg) } 50% { transform: rotate(10deg) } }
        @keyframes adb-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        @media (prefers-reduced-motion: reduce) {
          [style*="adb-"] { animation: none !important; }
          .adb-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* ================= Welcome banner ================= */}
      <div
        style={anim("adb-fade-up", 0, 700)}
        className="relative overflow-hidden rounded-3xl shadow-lg shadow-blue-600/20"
      >
        <div
          className="adb-motion absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-[length:200%_200%]"
          style={{ animation: "adb-gradient 10s ease infinite" }}
        />
        <div
          className="adb-motion absolute -right-10 -top-12 h-52 w-52 rounded-full bg-white/10"
          style={{ animation: "adb-float 7s ease-in-out infinite" }}
        />
        <div
          className="adb-motion absolute bottom-[-60px] right-40 h-44 w-44 rounded-full bg-white/10"
          style={{ animation: "adb-float 9s ease-in-out infinite 1s" }}
        />
        <div
          className="adb-motion absolute left-1/2 top-6 h-16 w-16 rounded-full bg-white/10"
          style={{ animation: "adb-float 6s ease-in-out infinite 2s" }}
        />

        <div className="relative flex flex-col gap-6 px-8 py-10 text-white md:flex-row md:items-center md:justify-between md:px-10">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm backdrop-blur">
              <span className="relative flex h-2.5 w-2.5">
                <span
                  className="adb-motion absolute inline-flex h-full w-full rounded-full bg-green-300"
                  style={{ animation: "adb-ping 2s ease-out infinite" }}
                />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-300" />
              </span>
              All systems operational
            </div>
            <h3 className="text-3xl font-bold">
              {greeting}, {name}!{" "}
              <span
                className="adb-motion inline-block origin-[70%_70%]"
                style={{ animation: "adb-wave 2.5s ease-in-out 0.8s 2" }}
              >
                👋
              </span>
            </h3>
            <p className="mt-3 text-blue-100">Monitor and manage your learning platform.</p>
          </div>

          <Button
            onClick={() => navigate("/admin/users")}
            className="group h-12 w-fit cursor-pointer rounded-xl bg-white px-6 text-blue-700 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-xl"
          >
            Manage Users
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>

      {/* ================= Stats ================= */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => (
          <StatCard key={s.label} stat={s} index={i} />
        ))}
      </div>

      {/* ================= Charts ================= */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Reveal>
          {() => (
            <Card className="h-full gap-0 py-0 transition-shadow hover:shadow-lg">
              <CardContent className="p-7">
                <div className="mb-7 flex items-center justify-between">
                  <h4 className="font-medium text-gray-900">User Distribution</h4>
                  <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-600">
                    By role
                  </Badge>
                </div>
                <UserDistribution inView={mounted} />
              </CardContent>
            </Card>
          )}
        </Reveal>

        <Reveal delay={120}>
          {(inView) => (
            <Card className="h-full gap-0 py-0 transition-shadow hover:shadow-lg">
              <CardContent className="p-7">
                <div className="mb-9 flex items-center justify-between">
                  <h4 className="font-medium text-gray-900">New Registrations</h4>
                  <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-600">
                    Last 6 months
                  </Badge>
                </div>
                <RegistrationsChart inView={inView} />
              </CardContent>
            </Card>
          )}
        </Reveal>
      </div>

      {/* ================= Activity + Quick actions ================= */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent activity */}
        <Reveal>
          {() => (
            <Card className="h-full gap-0 py-0">
              <CardContent className="p-7">
                <h4 className="mb-6 font-medium text-gray-900">Recent Activity</h4>

                <div className="relative">
                  <div className="absolute bottom-2 left-[7px] top-2 w-px bg-gray-200" />

                  <div className="space-y-2">
                    {activities.map((a, i) => (
                      <div
                        key={i}
                        style={anim("adb-slide-in", 250 + i * 150)}
                        className="relative flex gap-4 rounded-xl p-3 pl-0 transition-colors duration-200 hover:bg-gray-50"
                      >
                        <div className="relative z-10 mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center">
                          {i === 0 && (
                            <span
                              className={`adb-motion absolute h-4 w-4 rounded-full ${a.ping}`}
                              style={{ animation: "adb-ping 2s ease-out infinite" }}
                            />
                          )}
                          <span className={`relative h-3 w-3 rounded-full ring-4 ring-white ${a.dot}`} />
                        </div>
                        <div>
                          <p className="text-gray-900">{a.text}</p>
                          <p className="mt-0.5 text-sm text-gray-500">{a.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </Reveal>

        {/* Quick actions */}
        <Reveal delay={120}>
          {() => (
            <Card className="h-full gap-0 py-0">
              <CardContent className="p-7">
                <h4 className="mb-6 font-medium text-gray-900">Quick Actions</h4>
                <div className="space-y-3">
                  <Button
                    className="group h-14 w-full cursor-pointer justify-between rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-base text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/30"
                    onClick={() => navigate("/admin/users")}
                  >
                    <span className="flex items-center gap-3">
                      <UserPlus className="h-5 w-5" />
                      Add New User
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" />
                  </Button>

                  <Button
                    variant="outline"
                    className="group h-14 w-full cursor-pointer justify-between rounded-xl px-5 text-base transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 hover:shadow-md"
                    onClick={() => navigate("/admin/courses")}
                  >
                    <span className="flex items-center gap-3">
                      <PlusCircle className="h-5 w-5" />
                      Create Course
                    </span>
                    <ArrowRight className="h-4 w-4 opacity-0 transition-all group-hover:translate-x-1.5 group-hover:opacity-100" />
                  </Button>

                  <Button
                    variant="outline"
                    className="group h-14 w-full cursor-pointer justify-between rounded-xl px-5 text-base transition-all hover:-translate-y-0.5 hover:border-green-300 hover:bg-green-50 hover:text-green-700 hover:shadow-md"
                    onClick={() => navigate("/admin/monitoring")}
                  >
                    <span className="flex items-center gap-3">
                      <FileText className="h-5 w-5" />
                      View System Logs
                    </span>
                    <ArrowRight className="h-4 w-4 opacity-0 transition-all group-hover:translate-x-1.5 group-hover:opacity-100" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </Reveal>
      </div>
    </div>
  );
}