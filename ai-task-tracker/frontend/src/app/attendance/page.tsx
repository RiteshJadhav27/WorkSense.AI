"use client";
import { useEffect, useState } from "react";
import { attendanceApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Clock, LogIn, LogOut, Calendar, RefreshCw, CheckCircle2, Users } from "lucide-react";
import { format } from "date-fns";

function TimeDisplay() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="text-center">
      <div className="text-5xl font-bold text-foreground tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        {format(time, "HH:mm:ss")}
      </div>
      <div className="text-muted-foreground mt-1">{format(time, "EEEE, MMMM d, yyyy")}</div>
    </div>
  );
}

export default function AttendancePage() {
  const { user, isManager } = useAuth();
  const [today, setToday] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [teamSummary, setTeamSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"personal" | "team">("personal");

  async function load() {
    try {
      const [todayRes, historyRes] = await Promise.all([
        attendanceApi.today(),
        attendanceApi.history(),
      ]);
      setToday(todayRes.data);
      setHistory(historyRes.data || []);

      if (isManager) {
        const teamRes = await attendanceApi.teamSummary();
        setTeamSummary(teamRes.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await attendanceApi.checkIn();
      await load();
    } catch (e: any) {
      alert(e.response?.data?.detail || "Check-in failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      await attendanceApi.checkOut();
      await load();
    } catch (e: any) {
      alert(e.response?.data?.detail || "Check-out failed");
    } finally {
      setActionLoading(false);
    }
  };

  const STATUS_STYLES: Record<string, string> = {
    present: "bg-teal-100 text-teal-700",
    absent: "bg-red-100 text-red-700",
    half_day: "bg-amber-100 text-amber-700",
    remote: "bg-blue-100 text-blue-700",
    leave: "bg-purple-100 text-purple-700",
  };

  const presentCount = teamSummary.filter((e) => e.status === "present").length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="page-header">Attendance</h1>
        <p className="text-muted-foreground mt-1">Track your daily work hours</p>
      </div>

      {/* Check-in widget */}
      <div className="stat-card text-center py-8 max-w-md mx-auto">
        <TimeDisplay />

        <div className="mt-6 flex items-center justify-center gap-4">
          {!today?.check_in_time ? (
            <button
              onClick={handleCheckIn}
              disabled={actionLoading}
              className="flex items-center gap-2 px-8 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all active:scale-[0.98]"
              style={{ background: "var(--brand-teal)" }}
            >
              {actionLoading ? <RefreshCw size={18} className="animate-spin" /> : <LogIn size={18} />}
              Check In
            </button>
          ) : !today?.check_out_time ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-teal-600 justify-center">
                <CheckCircle2 size={18} />
                <span className="text-sm font-medium">
                  Checked in at {today.check_in_time ? format(new Date(today.check_in_time), "HH:mm") : "—"}
                </span>
              </div>
              <button
                onClick={handleCheckOut}
                disabled={actionLoading}
                className="flex items-center gap-2 px-8 py-3 rounded-xl text-white font-semibold"
                style={{ background: "var(--brand-rose)" }}
              >
                {actionLoading ? <RefreshCw size={18} className="animate-spin" /> : <LogOut size={18} />}
                Check Out
              </button>
            </div>
          ) : (
            <div className="space-y-2 text-center">
              <div className="flex items-center gap-2 text-teal-600 justify-center">
                <CheckCircle2 size={18} />
                <span className="text-sm font-medium">Day complete</span>
              </div>
              <p className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
                {today.total_work_hours?.toFixed(1)} hrs
              </p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(today.check_in_time), "HH:mm")} — {format(new Date(today.check_out_time), "HH:mm")}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      {isManager && (
        <div className="flex gap-1 p-1 bg-secondary rounded-xl w-fit">
          {[
            { key: "personal", label: "My History", icon: Calendar },
            { key: "team", label: "Team Today", icon: Users },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === key ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Personal history */}
      {(!isManager || activeTab === "personal") && (
        <div className="stat-card">
          <h3 className="text-base font-semibold mb-4">Attendance History</h3>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No attendance records yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {history.map((record: any) => (
                <div key={record.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="text-sm font-medium text-foreground">
                      {format(new Date(record.date), "EEE, MMM d")}
                    </div>
                    <span className={`badge-status ${STATUS_STYLES[record.status] || "bg-secondary text-secondary-foreground"}`}>
                      {record.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <span>In: {record.check_in_time ? format(new Date(record.check_in_time), "HH:mm") : "—"}</span>
                    <span>Out: {record.check_out_time ? format(new Date(record.check_out_time), "HH:mm") : "—"}</span>
                    <span className="font-semibold text-foreground w-14 text-right">
                      {record.total_work_hours?.toFixed(1)}h
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Team summary */}
      {isManager && activeTab === "team" && (
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold">Team Attendance — Today</h3>
            <span className="text-sm text-muted-foreground">
              {presentCount} / {teamSummary.length} present
            </span>
          </div>
          <div className="divide-y divide-border">
            {teamSummary.map((emp: any) => (
              <div key={emp.employee_id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                    style={{ background: "var(--brand-indigo)" }}>
                    {emp.employee_name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{emp.employee_name}</p>
                    <p className="text-xs text-muted-foreground">{emp.department}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{emp.check_in_time ? format(new Date(emp.check_in_time), "HH:mm") : "—"}</span>
                  <span>{emp.check_out_time ? format(new Date(emp.check_out_time), "HH:mm") : "—"}</span>
                  <span className="w-12 text-right font-medium text-foreground">{emp.total_work_hours?.toFixed(1)}h</span>
                  <span className={`badge-status w-20 justify-center ${STATUS_STYLES[emp.status] || "bg-secondary text-secondary-foreground"}`}>
                    {emp.status.replace("_", " ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
