"use client";
import { useEffect, useState } from "react";
import { taskApi, employeeApi, projectApi, aiApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Brain, ChevronLeft, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";

export default function NewTaskPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // AI suggestion state
  const [aiSkills, setAiSkills] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    assigned_to: "",
    project_id: "",
    priority: "medium",
    status: "todo",
    deadline: "",
    estimated_hours: "",
    tags: "",
  });

  useEffect(() => {
    Promise.all([
      employeeApi.list({ page_size: 100 }),
      projectApi.list(),
    ]).then(([empRes, projRes]) => {
      setEmployees(empRes.data.employees);
      setProjects(projRes.data);
    });
  }, []);

  const getAiSuggestion = async () => {
    if (!aiSkills.trim()) return;
    setAiLoading(true);
    try {
      const res = await aiApi.suggestEmployee({
        required_skills: aiSkills.split(",").map((s: string) => s.trim()).filter(Boolean),
        priority: form.priority,
      });
      setSuggestions(res.data);
    } catch (e) { console.error(e); }
    finally { setAiLoading(false); }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) { setError("Task title is required."); return; }
    setLoading(true); setError("");
    try {
      const payload: any = { ...form };
      if (!payload.deadline) delete payload.deadline;
      if (!payload.estimated_hours) delete payload.estimated_hours;
      else payload.estimated_hours = parseFloat(payload.estimated_hours);
      if (!payload.assigned_to) delete payload.assigned_to;
      if (!payload.project_id) delete payload.project_id;
      await taskApi.create(payload);
      router.push("/tasks");
    } catch (e: any) {
      setError(e.response?.data?.detail || "Failed to create task.");
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <Link href="/tasks" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors">
          <ChevronLeft size={15} />
          Back to Task Board
        </Link>
        <h1 className="page-header">Create New Task</h1>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main form */}
        <div className="lg:col-span-2 space-y-5">
          <div className="stat-card space-y-4">
            <h3 className="text-base font-semibold text-foreground">Task Details</h3>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Title *</label>
              <input
                type="text"
                placeholder="Enter a clear, concise task title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
              <textarea
                rows={4}
                placeholder="Describe what needs to be done, any context or requirements..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Project</label>
                <select
                  value={form.project_id}
                  onChange={(e) => setForm((f) => ({ ...f, project_id: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
                >
                  <option value="">No Project</option>
                  {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Deadline</label>
                <input
                  type="datetime-local"
                  value={form.deadline}
                  onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Estimated Hours</label>
                <input
                  type="number"
                  min={0.5} step={0.5}
                  placeholder="e.g. 8"
                  value={form.estimated_hours}
                  onChange={(e) => setForm((f) => ({ ...f, estimated_hours: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Tags (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. backend, api, urgent"
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Assign To</label>
              <select
                value={form.assigned_to}
                onChange={(e) => setForm((f) => ({ ...f, assigned_to: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
              >
                <option value="">Unassigned</option>
                {employees.map((e: any) => (
                  <option key={e.id} value={e.id}>{e.name} — {e.department || e.role}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-3">
            <Link href="/tasks" className="flex-1 py-3 rounded-xl border border-border text-sm font-medium text-center hover:bg-secondary transition-colors">
              Cancel
            </Link>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 py-3 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              style={{ background: "var(--brand-indigo)" }}
            >
              {loading && <RefreshCw size={14} className="animate-spin" />}
              Create Task
            </button>
          </div>
        </div>

        {/* AI suggestion panel */}
        <div className="stat-card space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Brain size={18} style={{ color: "var(--brand-indigo)" }} />
            <h3 className="text-base font-semibold text-foreground">AI Assignment</h3>
            <span className="ai-badge text-white text-xs px-2 py-0.5 rounded-full font-semibold">AI</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Enter required skills and let AI suggest the best employee for this task.
          </p>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Required Skills</label>
            <input
              type="text"
              placeholder="Python, React, SQL..."
              value={aiSkills}
              onChange={(e) => setAiSkills(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <button
            onClick={getAiSuggestion}
            disabled={aiLoading || !aiSkills.trim()}
            className="w-full py-2.5 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--brand-indigo)" }}
          >
            {aiLoading ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            Suggest Best Match
          </button>

          {suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Top Matches</p>
              {suggestions.slice(0, 4).map((emp: any, i: number) => (
                <button
                  key={emp.employee_id}
                  onClick={() => setForm((f) => ({ ...f, assigned_to: emp.employee_id }))}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                    form.assigned_to === emp.employee_id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/30 hover:bg-secondary"
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                    style={{ background: ["var(--brand-amber)","var(--brand-indigo)","var(--brand-teal)","#94a3b8"][i] }}>
                    {emp.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{emp.name}</p>
                    <p className="text-xs text-muted-foreground">{emp.skill_match_pct}% match · {emp.active_tasks} active tasks</p>
                  </div>
                  <span className="text-xs font-bold" style={{ color: "var(--brand-teal)" }}>
                    {emp.recommendation_score.toFixed(0)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
