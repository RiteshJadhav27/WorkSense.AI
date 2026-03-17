"use client";
import { useEffect, useState } from "react";
import { feedbackApi, employeeApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { format } from "date-fns";
import { MessageSquare, Plus, Star, X, RefreshCw, TrendingUp } from "lucide-react";

const CATEGORIES = ["general", "performance", "skills", "attitude"];
const CATEGORY_COLORS: Record<string, string> = {
  general:     "bg-slate-100 text-slate-700",
  performance: "bg-indigo-100 text-indigo-700",
  skills:      "bg-teal-100 text-teal-700",
  attitude:    "bg-amber-100 text-amber-700",
};

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange?.(star)}
          onMouseEnter={() => onChange && setHover(star)}
          onMouseLeave={() => onChange && setHover(0)}
          className={`transition-colors ${onChange ? "cursor-pointer" : "cursor-default"}`}
        >
          <Star
            size={18}
            fill={(hover || value) >= star ? "#f59e0b" : "none"}
            stroke={(hover || value) >= star ? "#f59e0b" : "#cbd5e1"}
          />
        </button>
      ))}
    </div>
  );
}

function FeedbackModal({ employees, onClose, onSuccess }: {
  employees: any[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState({
    employee_id: employees[0]?.id || "",
    rating: 3,
    comment: "",
    category: "general",
    period: "",
    is_visible_to_employee: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!form.comment.trim()) { setError("Please enter a comment."); return; }
    setLoading(true); setError("");
    try {
      await feedbackApi.create(form);
      onSuccess(); onClose();
    } catch (e: any) {
      setError(e.response?.data?.detail || "Failed to submit feedback.");
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>Give Feedback</h2>
          <button onClick={onClose}><X size={20} /></button>
        </div>

        {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">{error}</div>}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Employee</label>
            <select
              value={form.employee_id}
              onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.department || e.role}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Rating</label>
            <StarRating value={form.rating} onChange={(v) => setForm((f) => ({ ...f, rating: v }))} />
            <span className="text-xs text-muted-foreground mt-1 block">{form.rating}/5 stars</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none capitalize"
              >
                {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Period (optional)</label>
              <input
                type="text"
                placeholder="e.g. Q3 2025"
                value={form.period}
                onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Comment *</label>
            <textarea
              rows={4}
              value={form.comment}
              onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="Provide constructive and specific feedback..."
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_visible_to_employee}
              onChange={(e) => setForm((f) => ({ ...f, is_visible_to_employee: e.target.checked }))}
              className="rounded"
            />
            <span className="text-sm text-foreground">Visible to employee</span>
          </label>
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2"
            style={{ background: "var(--brand-indigo)" }}
          >
            {loading && <RefreshCw size={14} className="animate-spin" />}
            Submit Feedback
          </button>
        </div>
      </div>
    </div>
  );
}

export default function FeedbackPage() {
  const { user, isManager } = useAuth();
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterEmployee, setFilterEmployee] = useState("");

  async function load() {
    setLoading(true);
    try {
      const params: any = {};
      if (filterCategory) params.category = filterCategory;
      if (filterEmployee && isManager) params.employee_id = filterEmployee;
      const [fbRes] = await Promise.all([feedbackApi.list(params)]);
      setFeedbacks(fbRes.data);

      if (user?.id) {
        const sumRes = await feedbackApi.summary(filterEmployee || user.id);
        setSummary(sumRes.data);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (isManager) {
      employeeApi.list({ page_size: 100 }).then((r) => setEmployees(r.data.employees));
    }
    load();
  }, [filterCategory, filterEmployee]);

  const avgRating = summary?.average_rating || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Feedback</h1>
          <p className="text-muted-foreground mt-1">
            {isManager ? "Give and track employee performance feedback" : "View your performance feedback"}
          </p>
        </div>
        {isManager && (
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary flex items-center gap-2"
            style={{ background: "var(--brand-indigo)" }}
          >
            <Plus size={16} />
            Give Feedback
          </button>
        )}
      </div>

      {/* Summary card */}
      {summary && summary.total_count > 0 && (
        <div className="stat-card">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="text-center">
              <div className="text-4xl font-bold" style={{ fontFamily: "var(--font-display)", color: "var(--brand-amber)" }}>
                {avgRating.toFixed(1)}
              </div>
              <div className="flex justify-center mt-1">
                <StarRating value={Math.round(avgRating)} />
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {summary.total_count} review{summary.total_count !== 1 ? "s" : ""}
              </div>
            </div>
            <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(summary.by_category || {}).map(([cat, data]: any) => (
                <div key={cat} className="p-3 rounded-xl bg-secondary text-center">
                  <div className="text-lg font-bold text-foreground">{data.avg.toFixed(1)}</div>
                  <div className={`badge-status text-xs mt-1 ${CATEGORY_COLORS[cat]}`}>{cat}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{data.count} reviews</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none capitalize"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
        </select>
        {isManager && (
          <select
            value={filterEmployee}
            onChange={(e) => setFilterEmployee(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none"
          >
            <option value="">All Employees</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
      </div>

      {/* Feedback list */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="stat-card animate-pulse h-28" />)
        ) : feedbacks.length === 0 ? (
          <div className="stat-card flex flex-col items-center py-16 text-center">
            <MessageSquare size={40} className="text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">No feedback yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">
              {isManager ? "Give your first feedback to an employee" : "Feedback from your manager will appear here"}
            </p>
          </div>
        ) : (
          feedbacks.map((fb) => (
            <div key={fb.id} className="stat-card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <StarRating value={fb.rating} />
                    <span className="text-sm font-semibold text-foreground">{fb.rating.toFixed(1)}/5</span>
                    <span className={`badge-status text-xs ${CATEGORY_COLORS[fb.category] || "bg-secondary text-secondary-foreground"}`}>
                      {fb.category}
                    </span>
                    {fb.period && (
                      <span className="badge-status text-xs bg-secondary text-secondary-foreground">{fb.period}</span>
                    )}
                  </div>
                  <p className="text-sm text-foreground mt-2 leading-relaxed">{fb.comment}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {isManager && fb.employee_name && (
                      <span>Employee: <strong>{fb.employee_name}</strong></span>
                    )}
                    <span>By: {fb.reviewer_name || "—"}</span>
                    <span>{fb.created_at ? format(new Date(fb.created_at), "MMM d, yyyy") : "—"}</span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && employees.length > 0 && (
        <FeedbackModal employees={employees} onClose={() => setShowModal(false)} onSuccess={load} />
      )}
    </div>
  );
}
