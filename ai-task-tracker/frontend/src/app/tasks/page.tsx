"use client";
import { useEffect, useState } from "react";
import { taskApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Plus, AlertCircle, Clock, RefreshCw } from "lucide-react";
import Link from "next/link";

const COLUMNS = [
  { key: "todo", label: "To Do", color: "#94a3b8" },
  { key: "in_progress", label: "In Progress", color: "var(--brand-indigo)" },
  { key: "review", label: "Review", color: "var(--brand-amber)" },
  { key: "completed", label: "Completed", color: "var(--brand-teal)" },
];

const PRIORITY_STYLES: Record<string, string> = {
  critical: "bg-rose-100 text-rose-700",
  high: "bg-orange-100 text-orange-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-slate-100 text-slate-600",
};

function TaskCard({ task, onUpdate }: { task: any; onUpdate: () => void }) {
  const [moving, setMoving] = useState(false);
  const { isManager } = useAuth();

  const moveToNext = async () => {
    const flow = ["todo", "in_progress", "review", "completed"];
    const idx = flow.indexOf(task.status);
    if (idx === -1 || idx === flow.length - 1) return;
    setMoving(true);
    try {
      await taskApi.update(task.id, { status: flow[idx + 1] });
      onUpdate();
    } finally {
      setMoving(false);
    }
  };

  const isOverdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== "completed";

  return (
    <div className="bg-white rounded-xl border border-border p-4 shadow-sm hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between gap-2 mb-2">
        <Link href={`/tasks/${task.id}`} className="text-sm font-semibold text-foreground hover:text-primary transition-colors line-clamp-2">
          {task.title}
        </Link>
        <span className={`badge-status flex-shrink-0 ${PRIORITY_STYLES[task.priority] || "bg-secondary text-secondary-foreground"}`}>
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{task.description}</p>
      )}

      {/* Progress bar */}
      {task.progress_percentage > 0 && (
        <div className="mb-3">
          <div className="flex justify-between mb-1">
            <span className="text-xs text-muted-foreground">Progress</span>
            <span className="text-xs font-medium">{task.progress_percentage}%</span>
          </div>
          <div className="w-full bg-secondary rounded-full h-1.5">
            <div className="h-1.5 rounded-full bg-primary transition-all"
              style={{ width: `${task.progress_percentage}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          {task.assignee_name && (
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                {task.assignee_name.charAt(0)}
              </div>
              <span className="text-xs text-muted-foreground">{task.assignee_name.split(" ")[0]}</span>
            </div>
          )}
          {isOverdue && (
            <span className="text-xs text-rose-600 flex items-center gap-0.5">
              <AlertCircle size={10} />
              Overdue
            </span>
          )}
        </div>

        {task.deadline && (
          <span className={`text-xs flex items-center gap-1 ${isOverdue ? "text-rose-600" : "text-muted-foreground"}`}>
            <Clock size={10} />
            {new Date(task.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
      </div>

      {/* Move to next stage button */}
      {task.status !== "completed" && (
        <button
          onClick={moveToNext}
          disabled={moving}
          className="mt-3 w-full text-xs text-primary hover:bg-primary/10 py-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
        >
          {moving ? <RefreshCw size={12} className="animate-spin mx-auto" /> : "→ Move to next stage"}
        </button>
      )}
    </div>
  );
}

export default function TasksPage() {
  const { isManager } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ priority: "", search: "" });

  async function load() {
    setLoading(true);
    try {
      const res = await taskApi.list({ page_size: 200, ...filter });
      setTasks(res.data.tasks);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [filter]);

  const tasksByStatus = COLUMNS.reduce((acc, col) => {
    acc[col.key] = tasks.filter((t) => t.status === col.key);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Task Board</h1>
          <p className="text-muted-foreground mt-1">{tasks.length} tasks</p>
        </div>
        {isManager && (
          <Link href="/tasks/new"
            className="btn-primary flex items-center gap-2"
            style={{ background: "var(--brand-indigo)" }}>
            <Plus size={16} />
            New Task
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Search tasks..."
          value={filter.search}
          onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value }))}
          className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <select
          value={filter.priority}
          onChange={(e) => setFilter((f) => ({ ...f, priority: e.target.value }))}
          className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none"
        >
          <option value="">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* Kanban board */}
      {loading ? (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <RefreshCw size={18} className="animate-spin mr-2" />
          Loading tasks...
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6">
          {COLUMNS.map((col) => (
            <div key={col.key} className="kanban-column flex-shrink-0">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: col.color }} />
                  <span className="text-sm font-semibold text-foreground">{col.label}</span>
                </div>
                <span className="text-xs text-muted-foreground bg-white rounded-full px-2 py-0.5 border">
                  {tasksByStatus[col.key]?.length ?? 0}
                </span>
              </div>

              <div className="space-y-3">
                {tasksByStatus[col.key]?.map((task) => (
                  <TaskCard key={task.id} task={task} onUpdate={load} />
                ))}
                {tasksByStatus[col.key]?.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No tasks here
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
