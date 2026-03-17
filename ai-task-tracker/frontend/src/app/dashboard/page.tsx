"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { taskApi, attendanceApi, aiApi, employeeApi } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";
import {
  Users, CheckSquare, Clock, TrendingUp, AlertCircle,
  CheckCircle2, Timer, RefreshCw, Brain
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  todo: "#94a3b8",
  in_progress: "#4F63D2",
  review: "#f59e0b",
  completed: "#14b8a6",
  cancelled: "#f43f5e",
};

function StatCard({ label, value, icon: Icon, color, sub }: any) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: `${color}20`, color }}>
          <Icon size={18} />
        </div>
      </div>
      <p className="text-3xl font-bold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
        {value}
      </p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const { user, isManager } = useAuth();
  const [taskStats, setTaskStats] = useState<any>(null);
  const [companyData, setCompanyData] = useState<any>(null);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [taskRes] = await Promise.all([taskApi.dashboardStats()]);
        setTaskStats(taskRes.data);

        if (isManager) {
          const [companyRes, attendRes] = await Promise.all([
            aiApi.companyAnalytics(),
            attendanceApi.teamSummary(),
          ]);
          setCompanyData(companyRes.data);
          setTodayAttendance(attendRes.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isManager]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground">
          <RefreshCw size={18} className="animate-spin" />
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

  const pieData = taskStats ? [
    { name: "To Do", value: taskStats.todo, color: STATUS_COLORS.todo },
    { name: "In Progress", value: taskStats.in_progress, color: STATUS_COLORS.in_progress },
    { name: "Review", value: taskStats.review, color: STATUS_COLORS.review },
    { name: "Completed", value: taskStats.completed, color: STATUS_COLORS.completed },
  ] : [];

  const deptData = companyData?.department_breakdown
    ? Object.entries(companyData.department_breakdown).map(([dept, data]: any) => ({
        dept: dept.length > 10 ? dept.slice(0, 10) + "…" : dept,
        employees: data.count,
        productivity: data.avg_productivity,
      }))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="page-header">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Good {new Date().getHours() < 12 ? "morning" : "afternoon"}, {user?.name?.split(" ")[0]} 👋
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Tasks"
          value={taskStats?.total ?? 0}
          icon={CheckSquare}
          color="var(--brand-indigo)"
          sub="All assigned tasks"
        />
        <StatCard
          label="In Progress"
          value={taskStats?.in_progress ?? 0}
          icon={Timer}
          color="var(--brand-indigo)"
          sub="Active work items"
        />
        <StatCard
          label="Completed"
          value={taskStats?.completed ?? 0}
          icon={CheckCircle2}
          color="var(--brand-teal)"
          sub="Successfully done"
        />
        <StatCard
          label="High Priority"
          value={taskStats?.high_priority ?? 0}
          icon={AlertCircle}
          color="var(--brand-rose)"
          sub="Needs attention"
        />
      </div>

      {/* Manager-only stats */}
      {isManager && companyData && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Employees"
            value={companyData.total_employees}
            icon={Users}
            color="var(--brand-violet)"
          />
          <StatCard
            label="Present Today"
            value={companyData.today_present}
            icon={Clock}
            color="var(--brand-teal)"
            sub={`${companyData.attendance_rate_today}% attendance`}
          />
          <StatCard
            label="Avg Productivity"
            value={`${companyData.avg_company_productivity}%`}
            icon={TrendingUp}
            color="var(--brand-amber)"
            sub="Company-wide score"
          />
          <StatCard
            label="Active Tasks"
            value={(companyData.task_distribution?.in_progress || 0) + (companyData.task_distribution?.todo || 0)}
            icon={Brain}
            color="var(--brand-indigo)"
            sub="Open work items"
          />
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task distribution pie */}
        <div className="stat-card">
          <h3 className="text-base font-semibold text-foreground mb-4">Task Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Department productivity */}
        {isManager && deptData.length > 0 && (
          <div className="stat-card">
            <h3 className="text-base font-semibold text-foreground mb-4">Department Productivity</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="dept" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="productivity" fill="var(--brand-indigo)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Top performers */}
      {isManager && companyData?.top_performers?.length > 0 && (
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-foreground">Top Performers</h3>
            <span className="text-xs text-muted-foreground badge-status bg-secondary">
              AI-ranked by productivity score
            </span>
          </div>
          <div className="space-y-3">
            {companyData.top_performers.map((emp: any, i: number) => (
              <div key={emp.id} className="flex items-center gap-4">
                <span className="text-sm font-bold text-muted-foreground w-5">{i + 1}</span>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: ["var(--brand-amber)", "var(--brand-indigo)", "var(--brand-teal)", "#94a3b8", "#94a3b8"][i] }}>
                  {emp.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{emp.name}</p>
                  <p className="text-xs text-muted-foreground">{emp.dept || "—"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-secondary rounded-full h-1.5">
                    <div className="h-1.5 rounded-full transition-all"
                      style={{
                        width: `${emp.score}%`,
                        background: "var(--brand-indigo)"
                      }} />
                  </div>
                  <span className="text-sm font-semibold text-foreground w-10 text-right">
                    {emp.score.toFixed(0)}%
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
