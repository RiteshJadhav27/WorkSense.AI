"use client";
import { useEffect, useState } from "react";
import { leaveApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { format } from "date-fns";
import {
  CalendarOff, Plus, X, CheckCircle2, XCircle,
  Clock, RefreshCw, ChevronDown, ChevronUp
} from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  pending:  "bg-amber-100 text-amber-700",
  approved: "bg-teal-100 text-teal-700",
  rejected: "bg-rose-100 text-rose-700",
  cancelled:"bg-slate-100 text-slate-500",
};

const LEAVE_TYPES = ["sick","casual","annual","maternity","paternity","unpaid","other"];

function ApplyLeaveModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    leave_type: "casual",
    start_date: "",
    end_date: "",
    reason: "",
    is_half_day: false,
    half_day_period: "morning",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!form.start_date || !form.end_date || !form.reason.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await leaveApi.apply(form);
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.response?.data?.detail || "Failed to submit leave request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
            Apply for Leave
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">{error}</div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Leave Type *</label>
            <select
              value={form.leave_type}
              onChange={(e) => setForm((f) => ({ ...f, leave_type: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 capitalize"
            >
              {LEAVE_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Start Date *</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">End Date *</label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_half_day}
                onChange={(e) => setForm((f) => ({ ...f, is_half_day: e.target.checked }))}
                className="rounded"
              />
              <span className="text-sm font-medium text-foreground">Half Day</span>
            </label>
          </div>

          {form.is_half_day && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Period</label>
              <select
                value={form.half_day_period}
                onChange={(e) => setForm((f) => ({ ...f, half_day_period: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Reason *</label>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="Please describe the reason for your leave..."
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-secondary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
            style={{ background: "var(--brand-indigo)" }}
          >
            {loading ? <RefreshCw size={14} className="animate-spin" /> : null}
            Submit Request
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewModal({
  leave,
  onClose,
  onSuccess,
}: { leave: any; onClose: () => void; onSuccess: () => void }) {
  const [status, setStatus] = useState<"approved" | "rejected">("approved");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      await leaveApi.review(leave.id, { status, review_comment: comment });
      onSuccess();
      onClose();
    } catch (e: any) {
      alert(e.response?.data?.detail || "Review failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>Review Leave Request</h2>
          <button onClick={onClose}><X size={20} /></button>
        </div>

        <div className="p-4 bg-secondary rounded-xl space-y-1.5">
          <p className="text-sm font-semibold text-foreground">{leave.employee_name}</p>
          <p className="text-sm text-muted-foreground capitalize">{leave.leave_type} leave</p>
          <p className="text-sm text-muted-foreground">{leave.start_date} → {leave.end_date}</p>
          <p className="text-sm text-muted-foreground">{leave.reason}</p>
        </div>

        <div className="flex gap-3">
          {(["approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border-2 flex items-center justify-center gap-2 transition-all ${
                status === s
                  ? s === "approved"
                    ? "border-teal-500 bg-teal-50 text-teal-700"
                    : "border-rose-500 bg-rose-50 text-rose-700"
                  : "border-border text-muted-foreground"
              }`}
            >
              {s === "approved" ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Comment (optional)</label>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a note for the employee..."
            className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-white text-sm font-medium"
            style={{ background: status === "approved" ? "var(--brand-teal)" : "var(--brand-rose)" }}
          >
            {loading ? <RefreshCw size={14} className="animate-spin mx-auto" /> : "Submit Review"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LeavesPage() {
  const { isManager, user } = useAuth();
  const [leaves, setLeaves] = useState<any[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);
  const [reviewLeave, setReviewLeave] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"mine" | "pending">("mine");
  const [filterStatus, setFilterStatus] = useState("");

  async function load() {
    setLoading(true);
    try {
      const params: any = {};
      if (filterStatus) params.status = filterStatus;
      const [leavesRes] = await Promise.all([leaveApi.list(params)]);
      setLeaves(leavesRes.data.leaves);
      if (isManager) {
        const pendingRes = await leaveApi.pending();
        setPendingLeaves(pendingRes.data);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [filterStatus]);

  const handleCancel = async (id: string) => {
    if (!confirm("Cancel this leave request?")) return;
    try {
      await leaveApi.cancel(id);
      load();
    } catch (e: any) { alert(e.response?.data?.detail); }
  };

  const displayLeaves = activeTab === "pending" && isManager ? pendingLeaves : leaves;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Leave Management</h1>
          <p className="text-muted-foreground mt-1">
            {isManager ? `${pendingLeaves.length} pending approvals` : "Manage your leave requests"}
          </p>
        </div>
        <button
          onClick={() => setShowApply(true)}
          className="btn-primary flex items-center gap-2"
          style={{ background: "var(--brand-indigo)" }}
        >
          <Plus size={16} />
          Apply Leave
        </button>
      </div>

      {/* Pending approval banner for managers */}
      {isManager && pendingLeaves.length > 0 && (
        <div className="p-4 rounded-2xl border-2 flex items-center gap-4"
          style={{ borderColor: "var(--brand-amber)", background: "#fffbeb" }}>
          <Clock size={20} style={{ color: "var(--brand-amber)" }} className="flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">
              {pendingLeaves.length} leave {pendingLeaves.length === 1 ? "request" : "requests"} awaiting your approval
            </p>
            <p className="text-xs text-muted-foreground">Review and approve or reject below</p>
          </div>
          <button
            onClick={() => setActiveTab("pending")}
            className="text-sm font-medium px-4 py-1.5 rounded-lg text-white"
            style={{ background: "var(--brand-amber)" }}
          >
            Review All
          </button>
        </div>
      )}

      {/* Tabs for manager */}
      {isManager && (
        <div className="flex gap-1 p-1 bg-secondary rounded-xl w-fit">
          <button
            onClick={() => setActiveTab("mine")}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === "mine" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"}`}
          >
            My Leaves ({leaves.length})
          </button>
          <button
            onClick={() => setActiveTab("pending")}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${activeTab === "pending" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"}`}
          >
            Pending Approval
            {pendingLeaves.length > 0 && (
              <span className="text-xs font-bold text-white rounded-full px-1.5 min-w-[20px] text-center"
                style={{ background: "var(--brand-amber)" }}>
                {pendingLeaves.length}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Filter */}
      {activeTab === "mine" && (
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      )}

      {/* Leave list */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="stat-card animate-pulse h-24" />
          ))
        ) : displayLeaves.length === 0 ? (
          <div className="stat-card flex flex-col items-center py-16 text-center">
            <CalendarOff size={40} className="text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">No leave requests found</p>
          </div>
        ) : (
          displayLeaves.map((leave) => (
            <div key={leave.id} className="stat-card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-semibold text-foreground capitalize">
                      {leave.leave_type} Leave
                      {leave.is_half_day && ` (Half Day — ${leave.half_day_period})`}
                    </span>
                    <span className={`badge-status text-xs ${STATUS_STYLES[leave.status] || "bg-secondary text-secondary-foreground"}`}>
                      {leave.status}
                    </span>
                    {activeTab === "pending" && (
                      <span className="text-xs text-muted-foreground font-medium">
                        by {leave.employee_name}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {leave.start_date} → {leave.end_date}
                  </p>
                  <p className="text-sm text-foreground mt-1">{leave.reason}</p>
                  {leave.review_comment && (
                    <p className="text-xs text-muted-foreground mt-1 italic">
                      Note: {leave.review_comment}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">
                    Applied {leave.created_at ? format(new Date(leave.created_at), "MMM d, yyyy") : "—"}
                    {leave.reviewer_name && ` · Reviewed by ${leave.reviewer_name}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {isManager && leave.status === "pending" && activeTab === "pending" && (
                    <button
                      onClick={() => setReviewLeave(leave)}
                      className="px-4 py-2 rounded-xl text-sm font-medium text-white"
                      style={{ background: "var(--brand-indigo)" }}
                    >
                      Review
                    </button>
                  )}
                  {leave.status === "pending" && activeTab === "mine" && (
                    <button
                      onClick={() => handleCancel(leave.id)}
                      className="px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showApply && (
        <ApplyLeaveModal onClose={() => setShowApply(false)} onSuccess={load} />
      )}
      {reviewLeave && (
        <ReviewModal leave={reviewLeave} onClose={() => setReviewLeave(null)} onSuccess={load} />
      )}
    </div>
  );
}
