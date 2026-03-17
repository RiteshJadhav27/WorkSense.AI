"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { employeeApi, skillApi, feedbackApi, taskApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  ChevronLeft, Mail, Phone, Briefcase, Calendar,
  CheckSquare, Star, RefreshCw, UserX, UserCheck
} from "lucide-react";
import Link from "next/link";

const STRENGTH_LABELS: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: "Beginner",     color: "text-slate-600",   bg: "bg-slate-100" },
  2: { label: "Intermediate", color: "text-blue-600",    bg: "bg-blue-100"  },
  3: { label: "Advanced",     color: "text-indigo-600",  bg: "bg-indigo-100"},
  4: { label: "Expert",       color: "text-purple-700",  bg: "bg-purple-100"},
};

const ROLE_COLORS: Record<string, string> = {
  admin:    "bg-rose-100 text-rose-700",
  manager:  "bg-violet-100 text-violet-700",
  employee: "bg-blue-100 text-blue-700",
};

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map((s) => (
        <Star key={s} size={13}
          fill={value >= s ? "#f59e0b" : "none"}
          stroke={value >= s ? "#f59e0b" : "#cbd5e1"} />
      ))}
    </div>
  );
}

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isManager } = useAuth();

  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [profileRes, statsRes, skillsRes, fbRes, tasksRes] = await Promise.all([
        employeeApi.get(id),
        employeeApi.stats(id),
        skillApi.getByEmployee(id),
        feedbackApi.list({ employee_id: id }),
        taskApi.list({ assigned_to: id, page_size: 10 }),
      ]);
      setProfile(profileRes.data);
      setStats(statsRes.data);
      setSkills(skillsRes.data);
      setFeedbacks(fbRes.data);
      setTasks(tasksRes.data.tasks);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id]);

  const handleToggleActive = async () => {
    if (!confirm(`${profile.is_active ? "Deactivate" : "Activate"} this employee?`)) return;
    try {
      await employeeApi.update(id, { is_active: !profile.is_active });
      load();
    } catch (e) { console.error(e); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw size={20} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile) return <div className="text-muted-foreground p-8">Employee not found.</div>;

  const avgRating = feedbacks.length > 0
    ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length : 0;

  const STATUS_STYLES: Record<string, string> = {
    todo: "bg-slate-100 text-slate-600",
    in_progress: "bg-indigo-100 text-indigo-700",
    review: "bg-amber-100 text-amber-700",
    completed: "bg-teal-100 text-teal-700",
    cancelled: "bg-rose-100 text-rose-600",
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back */}
      <Link href="/employees" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft size={15} />
        Back to Employees
      </Link>

      {/* Header card */}
      <div className="stat-card">
        <div className="flex items-start gap-6">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-3xl font-bold flex-shrink-0"
            style={{ background: "var(--brand-indigo)" }}>
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
                  {profile.name}
                </h1>
                <p className="text-muted-foreground">{profile.job_title || profile.role}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className={`badge-status text-xs ${ROLE_COLORS[profile.role]}`}>{profile.role}</span>
                  {!profile.is_active && <span className="badge-status text-xs bg-red-100 text-red-700">Inactive</span>}
                  {profile.department && (
                    <span className="badge-status text-xs bg-secondary text-secondary-foreground">{profile.department}</span>
                  )}
                  <span className="badge-status text-xs bg-secondary text-secondary-foreground capitalize">
                    {profile.employment_type?.replace("_"," ")}
                  </span>
                </div>
              </div>
              {isManager && (
                <button
                  onClick={handleToggleActive}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    profile.is_active
                      ? "border-rose-200 text-rose-600 hover:bg-rose-50"
                      : "border-teal-200 text-teal-600 hover:bg-teal-50"
                  }`}
                >
                  {profile.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                  {profile.is_active ? "Deactivate" : "Activate"}
                </button>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Mail size={14} />{profile.email}</span>
              {profile.phone && <span className="flex items-center gap-1.5"><Phone size={14} />{profile.phone}</span>}
              {profile.joining_date && (
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} />
                  Joined {new Date(profile.joining_date).toLocaleDateString("en-US",{month:"long",year:"numeric"})}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Tasks",    value: stats?.total_tasks ?? 0,          color: "var(--brand-indigo)" },
          { label: "Completed",      value: stats?.completed_tasks ?? 0,       color: "var(--brand-teal)" },
          { label: "Completion %",   value: `${stats?.completion_rate ?? 0}%`, color: "var(--brand-amber)" },
          { label: "Productivity",   value: `${profile.productivity_score?.toFixed(0) ?? 0}%`, color: "var(--brand-violet)" },
        ].map(({ label, value, color }) => (
          <div key={label} className="stat-card text-center">
            <div className="text-2xl font-bold" style={{ fontFamily:"var(--font-display)", color }}>{value}</div>
            <div className="text-xs text-muted-foreground mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skills */}
        <div className="stat-card">
          <h3 className="text-base font-semibold mb-4">Skills & Experience</h3>
          {skills.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No skills on record.</p>
          ) : (
            <div className="space-y-3">
              {skills.map((skill) => {
                const cfg = STRENGTH_LABELS[skill.strength_level] || STRENGTH_LABELS[1];
                return (
                  <div key={skill.id} className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-foreground flex-1">{skill.skill_name}</span>
                    <span className="text-xs text-muted-foreground">{skill.years_experience}y</span>
                    <span className={`badge-status text-xs ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                  </div>
                );
              })}
            </div>
          )}
          {/* Tag-style skills from the employee model */}
          {profile.skills?.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground mb-2">Listed Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((s: string) => (
                  <span key={s} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs">{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Feedback */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold">Feedback History</h3>
            {avgRating > 0 && (
              <div className="flex items-center gap-2">
                <StarRating value={Math.round(avgRating)} />
                <span className="text-sm font-semibold">{avgRating.toFixed(1)}</span>
              </div>
            )}
          </div>
          {feedbacks.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No feedback recorded.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {feedbacks.map((fb) => (
                <div key={fb.id} className="p-3 rounded-xl bg-secondary space-y-1.5">
                  <div className="flex items-center justify-between">
                    <StarRating value={fb.rating} />
                    <span className="text-xs text-muted-foreground capitalize">{fb.category}</span>
                  </div>
                  <p className="text-sm text-foreground">{fb.comment}</p>
                  <p className="text-xs text-muted-foreground">by {fb.reviewer_name} {fb.period ? `· ${fb.period}` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent tasks */}
      <div className="stat-card">
        <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
          <CheckSquare size={16} className="text-primary" />
          Recent Tasks ({tasks.length})
        </h3>
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No tasks assigned.</p>
        ) : (
          <div className="divide-y divide-border">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between py-3 gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{task.title}</p>
                  <p className="text-xs text-muted-foreground capitalize">{task.priority} priority</p>
                </div>
                <span className={`badge-status text-xs ${STATUS_STYLES[task.status] || "bg-secondary text-secondary-foreground"}`}>
                  {task.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
