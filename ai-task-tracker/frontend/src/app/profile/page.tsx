"use client";
import { useEffect, useState } from "react";
import { employeeApi, skillApi, feedbackApi, taskApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  User, Briefcase, Mail, Phone, Calendar, Star,
  Plus, Trash2, RefreshCw, Edit2, CheckCircle2, X, Save
} from "lucide-react";

const STRENGTH_LABELS: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: "Beginner",     color: "text-slate-600",   bg: "bg-slate-100" },
  2: { label: "Intermediate", color: "text-blue-600",    bg: "bg-blue-100"  },
  3: { label: "Advanced",     color: "text-indigo-600",  bg: "bg-indigo-100"},
  4: { label: "Expert",       color: "text-purple-700",  bg: "bg-purple-100"},
};

function SkillBar({ level }: { level: number }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="h-2 w-6 rounded-sm transition-all"
          style={{ background: i <= level ? "var(--brand-indigo)" : "#e2e8f0" }}
        />
      ))}
    </div>
  );
}

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={14}
          fill={value >= s ? "#f59e0b" : "none"}
          stroke={value >= s ? "#f59e0b" : "#cbd5e1"}
        />
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { user, isManager } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Skill form
  const [showSkillForm, setShowSkillForm] = useState(false);
  const [newSkill, setNewSkill] = useState({ skill_name: "", years_experience: 1, strength_level: 2 });
  const [skillLoading, setSkillLoading] = useState(false);

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [saveLoading, setSaveLoading] = useState(false);

  async function load() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [profileRes, statsRes, skillsRes, fbRes] = await Promise.all([
        employeeApi.get(user.id),
        employeeApi.stats(user.id),
        skillApi.getByEmployee(user.id),
        feedbackApi.list({ employee_id: user.id }),
      ]);
      setProfile(profileRes.data);
      setStats(statsRes.data);
      setSkills(skillsRes.data);
      setFeedbacks(fbRes.data);
      setEditForm({
        name: profileRes.data.name,
        phone: profileRes.data.phone || "",
        bio: profileRes.data.bio || "",
        job_title: profileRes.data.job_title || "",
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [user?.id]);

  const handleAddSkill = async () => {
    if (!newSkill.skill_name.trim()) return;
    setSkillLoading(true);
    try {
      await skillApi.add(user!.id, newSkill);
      setNewSkill({ skill_name: "", years_experience: 1, strength_level: 2 });
      setShowSkillForm(false);
      const res = await skillApi.getByEmployee(user!.id);
      setSkills(res.data);
    } catch (e: any) { alert(e.response?.data?.detail || "Failed to add skill"); }
    finally { setSkillLoading(false); }
  };

  const handleDeleteSkill = async (id: string) => {
    try {
      await skillApi.delete(id);
      setSkills((s) => s.filter((sk) => sk.id !== id));
    } catch (e) { console.error(e); }
  };

  const handleSaveProfile = async () => {
    setSaveLoading(true);
    try {
      await employeeApi.update(user!.id, editForm);
      setEditing(false);
      load();
    } catch (e) { console.error(e); }
    finally { setSaveLoading(false); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw size={20} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  const avgFeedbackRating = feedbacks.length > 0
    ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length
    : 0;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile header */}
      <div className="stat-card">
        <div className="flex items-start gap-6">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-3xl font-bold flex-shrink-0"
            style={{ background: "var(--brand-indigo)" }}>
            {profile?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="space-y-3">
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm((f: any) => ({ ...f, name: e.target.value }))}
                  className="text-2xl font-bold w-full px-3 py-1.5 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-primary/20"
                  style={{ fontFamily: "var(--font-display)" }}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={editForm.job_title}
                    onChange={(e) => setEditForm((f: any) => ({ ...f, job_title: e.target.value }))}
                    placeholder="Job title"
                    className="px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <input
                    value={editForm.phone}
                    onChange={(e) => setEditForm((f: any) => ({ ...f, phone: e.target.value }))}
                    placeholder="Phone"
                    className="px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm((f: any) => ({ ...f, bio: e.target.value }))}
                  placeholder="Tell us about yourself..."
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                />
                <div className="flex gap-2">
                  <button onClick={handleSaveProfile} disabled={saveLoading}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium"
                    style={{ background: "var(--brand-teal)" }}>
                    {saveLoading ? <RefreshCw size={13} className="animate-spin" /> : <Save size={13} />}
                    Save
                  </button>
                  <button onClick={() => setEditing(false)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-medium">
                    <X size={13} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
                      {profile?.name}
                    </h1>
                    <p className="text-muted-foreground">{profile?.job_title || profile?.role}</p>
                  </div>
                  <button onClick={() => setEditing(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border text-sm font-medium hover:bg-secondary transition-colors">
                    <Edit2 size={13} /> Edit Profile
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Mail size={14} />{profile?.email}</span>
                  {profile?.phone && <span className="flex items-center gap-1.5"><Phone size={14} />{profile.phone}</span>}
                  {profile?.department && <span className="flex items-center gap-1.5"><Briefcase size={14} />{profile.department}</span>}
                  {profile?.joining_date && (
                    <span className="flex items-center gap-1.5">
                      <Calendar size={14} />Joined {new Date(profile.joining_date).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </span>
                  )}
                </div>
                {profile?.bio && <p className="mt-3 text-sm text-foreground">{profile.bio}</p>}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Tasks",  value: stats?.total_tasks ?? 0,         color: "var(--brand-indigo)" },
          { label: "Completed",    value: stats?.completed_tasks ?? 0,      color: "var(--brand-teal)" },
          { label: "Completion %", value: `${stats?.completion_rate ?? 0}%`,color: "var(--brand-amber)" },
          { label: "Productivity", value: `${profile?.productivity_score?.toFixed(0) ?? 0}%`, color: "var(--brand-violet)" },
        ].map(({ label, value, color }) => (
          <div key={label} className="stat-card text-center">
            <div className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)", color }}>{value}</div>
            <div className="text-xs text-muted-foreground mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skills & Experience */}
        <div className="stat-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">Skills & Experience</h3>
            <button
              onClick={() => setShowSkillForm(!showSkillForm)}
              className="flex items-center gap-1.5 text-xs font-medium text-primary hover:bg-primary/10 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <Plus size={13} />
              Add Skill
            </button>
          </div>

          {showSkillForm && (
            <div className="p-3 bg-secondary rounded-xl space-y-3">
              <input
                type="text"
                placeholder="Skill name (e.g. Python, React)"
                value={newSkill.skill_name}
                onChange={(e) => setNewSkill((s) => ({ ...s, skill_name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground mb-1 block">Years</label>
                  <input
                    type="number"
                    min={0} max={30} step={0.5}
                    value={newSkill.years_experience}
                    onChange={(e) => setNewSkill((s) => ({ ...s, years_experience: parseFloat(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground mb-1 block">Level</label>
                  <select
                    value={newSkill.strength_level}
                    onChange={(e) => setNewSkill((s) => ({ ...s, strength_level: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none"
                  >
                    <option value={1}>Beginner</option>
                    <option value={2}>Intermediate</option>
                    <option value={3}>Advanced</option>
                    <option value={4}>Expert</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleAddSkill} disabled={skillLoading}
                  className="flex-1 py-2 rounded-lg text-white text-sm font-medium flex items-center justify-center gap-1"
                  style={{ background: "var(--brand-indigo)" }}>
                  {skillLoading ? <RefreshCw size={12} className="animate-spin" /> : <Plus size={12} />}
                  Add
                </button>
                <button onClick={() => setShowSkillForm(false)}
                  className="flex-1 py-2 rounded-lg border border-border text-sm font-medium">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {skills.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No skills added yet. Click "Add Skill" to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {skills.map((skill) => {
                const cfg = STRENGTH_LABELS[skill.strength_level] || STRENGTH_LABELS[1];
                return (
                  <div key={skill.id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground">{skill.skill_name}</span>
                        <span className={`badge-status text-xs ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <SkillBar level={skill.strength_level} />
                        <span className="text-xs text-muted-foreground">{skill.years_experience}y</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteSkill(skill.id)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 transition-colors flex-shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Performance & Feedback */}
        <div className="stat-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">Performance Feedback</h3>
            {avgFeedbackRating > 0 && (
              <div className="flex items-center gap-2">
                <StarRating value={Math.round(avgFeedbackRating)} />
                <span className="text-sm font-semibold text-foreground">{avgFeedbackRating.toFixed(1)}</span>
              </div>
            )}
          </div>

          {feedbacks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No feedback received yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {feedbacks.map((fb) => (
                <div key={fb.id} className="p-3 rounded-xl bg-secondary space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StarRating value={fb.rating} />
                      <span className="text-xs font-semibold text-foreground">{fb.rating.toFixed(1)}/5</span>
                    </div>
                    <span className="text-xs text-muted-foreground capitalize">{fb.category}</span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{fb.comment}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>by {fb.reviewer_name}</span>
                    {fb.period && <span>{fb.period}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Progress bars */}
      <div className="stat-card">
        <h3 className="text-base font-semibold text-foreground mb-4">Performance Scores</h3>
        <div className="space-y-4">
          {[
            { label: "Productivity Score", value: profile?.productivity_score ?? 0, color: "var(--brand-indigo)" },
            { label: "Performance Score",  value: profile?.performance_score ?? 0,  color: "var(--brand-violet)" },
            { label: "Task Completion Rate",value: profile?.task_completion_rate ?? 0, color: "var(--brand-teal)" },
          ].map(({ label, value, color }) => (
            <div key={label}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm text-foreground">{label}</span>
                <span className="text-sm font-bold" style={{ color }}>{value.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2.5">
                <div
                  className="h-2.5 rounded-full transition-all"
                  style={{ width: `${Math.min(value, 100)}%`, background: color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
