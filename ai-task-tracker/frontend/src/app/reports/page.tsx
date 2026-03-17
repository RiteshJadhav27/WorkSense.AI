"use client";
import { useEffect, useState } from "react";
import { aiApi, employeeApi, attendanceApi } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, PieChart, Pie, Cell
} from "recharts";
import { TrendingUp, Users, CheckSquare, Clock, RefreshCw } from "lucide-react";

export default function ReportsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      aiApi.companyAnalytics(),
      employeeApi.list({ page_size: 100 }),
    ]).then(([analyticsRes, empRes]) => {
      setAnalytics(analyticsRes.data);
      setEmployees(empRes.data.employees);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        <RefreshCw size={18} className="animate-spin mr-2" />
        Loading reports...
      </div>
    );
  }

  const taskPieData = analytics?.task_distribution
    ? Object.entries(analytics.task_distribution).map(([status, count]: any) => ({
        name: status.replace("_", " "),
        value: count,
      }))
    : [];

  const PIE_COLORS = ["#94a3b8", "#4F63D2", "#f59e0b", "#14b8a6", "#f43f5e"];

  const deptBarData = analytics?.department_breakdown
    ? Object.entries(analytics.department_breakdown).map(([dept, data]: any) => ({
        department: dept.length > 12 ? dept.slice(0, 12) + "…" : dept,
        employees: data.count,
        productivity: data.avg_productivity,
      }))
    : [];

  const productivityData = employees
    .filter((e) => e.productivity_score > 0)
    .sort((a, b) => b.productivity_score - a.productivity_score)
    .slice(0, 10)
    .map((e) => ({
      name: e.name.split(" ")[0],
      score: e.productivity_score,
      completion: e.task_completion_rate,
    }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="page-header">Reports</h1>
        <p className="text-muted-foreground mt-1">Company-wide analytics and performance reports</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Employees", value: analytics?.total_employees ?? 0, icon: Users, color: "var(--brand-indigo)" },
          { label: "Total Tasks", value: analytics?.total_tasks ?? 0, icon: CheckSquare, color: "var(--brand-teal)" },
          { label: "Present Today", value: analytics?.today_present ?? 0, icon: Clock, color: "var(--brand-amber)" },
          { label: "Avg Productivity", value: `${analytics?.avg_company_productivity ?? 0}%`, icon: TrendingUp, color: "var(--brand-violet)" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">{label}</span>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: `${color}20`, color }}>
                <Icon size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task status pie */}
        <div className="stat-card">
          <h3 className="text-base font-semibold mb-4">Task Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={taskPieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                {taskPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Department productivity */}
        <div className="stat-card">
          <h3 className="text-base font-semibold mb-4">Department Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={deptBarData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="department" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="employees" fill="#e2e8f0" name="Employees" radius={[4, 4, 0, 0]} />
              <Bar dataKey="productivity" fill="var(--brand-indigo)" name="Avg Productivity" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top 10 productivity */}
        <div className="stat-card lg:col-span-2">
          <h3 className="text-base font-semibold mb-4">Top 10 Employee Productivity Scores</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={productivityData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="score" fill="var(--brand-indigo)" name="Productivity %" radius={[4, 4, 0, 0]} />
              <Bar dataKey="completion" fill="var(--brand-teal)" name="Completion %" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
