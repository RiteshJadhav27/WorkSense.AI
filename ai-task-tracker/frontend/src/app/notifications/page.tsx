"use client";
import { useEffect, useState } from "react";
import { notificationApi } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import {
  Bell, CheckSquare, CalendarOff, MessageSquare, AlertCircle,
  Clock, CheckCheck, Trash2, RefreshCw, BellOff
} from "lucide-react";

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  task_assigned:    { icon: CheckSquare,  color: "text-indigo-600",  bg: "bg-indigo-50",  label: "Task" },
  deadline_reminder:{ icon: Clock,        color: "text-amber-600",   bg: "bg-amber-50",   label: "Reminder" },
  overdue_alert:    { icon: AlertCircle,  color: "text-rose-600",    bg: "bg-rose-50",    label: "Overdue" },
  leave_update:     { icon: CalendarOff,  color: "text-purple-600",  bg: "bg-purple-50",  label: "Leave" },
  feedback:         { icon: MessageSquare,color: "text-teal-600",    bg: "bg-teal-50",    label: "Feedback" },
  approval_needed:  { icon: Bell,         color: "text-orange-600",  bg: "bg-orange-50",  label: "Approval" },
  system:           { icon: Bell,         color: "text-slate-600",   bg: "bg-slate-50",   label: "System" },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [marking, setMarking] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await notificationApi.list({
        unread_only: filter === "unread",
        page_size: 50,
      });
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unread_count);
      setTotal(res.data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [filter]);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => n.id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) { console.error(e); }
  };

  const handleMarkAllRead = async () => {
    setMarking(true);
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) { console.error(e); }
    finally { setMarking(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationApi.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotal((t) => t - 1);
    } catch (e) { console.error(e); }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header flex items-center gap-3">
            Notifications
            {unreadCount > 0 && (
              <span className="text-sm font-semibold text-white rounded-full px-2.5 py-0.5"
                style={{ background: "var(--brand-rose)" }}>
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-muted-foreground mt-1">{total} total notifications</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            disabled={marking}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-medium hover:bg-secondary transition-colors"
          >
            {marking
              ? <RefreshCw size={14} className="animate-spin" />
              : <CheckCheck size={14} />}
            Mark all read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-secondary rounded-xl w-fit">
        {(["all", "unread"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            {f === "all" ? `All (${total})` : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {/* Notifications list */}
      <div className="space-y-2">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="stat-card animate-pulse h-20" />
          ))
        ) : notifications.length === 0 ? (
          <div className="stat-card flex flex-col items-center justify-center py-16 text-center">
            <BellOff size={40} className="text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </p>
            <p className="text-sm text-muted-foreground/60 mt-1">
              You're all caught up!
            </p>
          </div>
        ) : (
          notifications.map((n) => {
            const cfg = TYPE_CONFIG[n.notification_type] || TYPE_CONFIG.system;
            const Icon = cfg.icon;
            return (
              <div
                key={n.id}
                className={`stat-card flex items-start gap-4 transition-all ${
                  !n.is_read ? "border-primary/20 bg-primary/[0.02]" : ""
                }`}
              >
                {/* Icon */}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
                  <Icon size={18} className={cfg.color} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className={`text-sm font-semibold text-foreground ${!n.is_read ? "text-foreground" : "text-muted-foreground"}`}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: "var(--brand-indigo)" }} />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                    <span className={`badge-status flex-shrink-0 text-xs ${cfg.bg} ${cfg.color}`}>
                      {cfg.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </span>
                    <div className="flex items-center gap-1">
                      {!n.is_read && (
                        <button
                          onClick={() => handleMarkRead(n.id)}
                          className="text-xs text-primary hover:underline px-2 py-1 rounded-lg hover:bg-primary/10 transition-colors"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(n.id)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
