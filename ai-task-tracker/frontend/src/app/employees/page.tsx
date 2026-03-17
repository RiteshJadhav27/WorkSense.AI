"use client";
import { useEffect, useState } from "react";
import { employeeApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { Search, Plus, Filter, Star, ChevronRight } from "lucide-react";

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-rose-100 text-rose-700",
  manager: "bg-violet-100 text-violet-700",
  employee: "bg-blue-100 text-blue-700",
};

const DEPT_COLORS = [
  "bg-indigo-100 text-indigo-700",
  "bg-teal-100 text-teal-700",
  "bg-amber-100 text-amber-700",
  "bg-pink-100 text-pink-700",
];

export default function EmployeesPage() {
  const { isManager } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);

  async function load() {
    setLoading(true);
    try {
      const res = await employeeApi.list({ search, department, role, page, page_size: 20 });
      setEmployees(res.data.employees);
      setTotal(res.data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [search, department, role, page]);

  const departments = [...new Set(employees.map((e) => e.department).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Employees</h1>
          <p className="text-muted-foreground mt-1">{total} team members</p>
        </div>
        {isManager && (
          <Link href="/employees/new"
            className="btn-primary flex items-center gap-2"
            style={{ background: "var(--brand-indigo)" }}>
            <Plus size={16} />
            Add Employee
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, email, or title..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
        <select
          value={department}
          onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
          className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={role}
          onChange={(e) => { setRole(e.target.value); setPage(1); }}
          className="px-4 py-2.5 rounded-xl border border-border bg-white text-sm focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="manager">Manager</option>
          <option value="employee">Employee</option>
        </select>
      </div>

      {/* Employee grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="stat-card animate-pulse">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-secondary" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-secondary rounded w-3/4" />
                  <div className="h-3 bg-secondary rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((emp) => (
            <Link
              key={emp.id}
              href={`/employees/${emp.id}`}
              className="stat-card group hover:border-primary/30 transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg font-bold flex-shrink-0"
                  style={{ background: "var(--brand-indigo)" }}>
                  {emp.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-foreground truncate">{emp.name}</h3>
                    <ChevronRight size={14} className="text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{emp.job_title || emp.role}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className={`badge-status text-xs ${ROLE_COLORS[emp.role] || "bg-secondary text-secondary-foreground"}`}>
                  {emp.role}
                </span>
                {emp.department && (
                  <span className="badge-status bg-secondary text-secondary-foreground text-xs">
                    {emp.department}
                  </span>
                )}
                {!emp.is_active && (
                  <span className="badge-status bg-red-100 text-red-700 text-xs">Inactive</span>
                )}
              </div>

              {/* Productivity score */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Star size={10} />
                    Productivity
                  </span>
                  <span className="text-xs font-semibold text-foreground">
                    {emp.productivity_score?.toFixed(0) ?? 0}%
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      width: `${emp.productivity_score ?? 0}%`,
                      background: emp.productivity_score > 70 ? "var(--brand-teal)" :
                        emp.productivity_score > 40 ? "var(--brand-amber)" : "var(--brand-rose)"
                    }}
                  />
                </div>
              </div>

              {/* Skills */}
              {emp.skills?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {emp.skills.slice(0, 3).map((skill: string) => (
                    <span key={skill} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs">
                      {skill}
                    </span>
                  ))}
                  {emp.skills.length > 3 && (
                    <span className="px-2 py-0.5 rounded-md bg-secondary text-muted-foreground text-xs">
                      +{emp.skills.length - 3}
                    </span>
                  )}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg border border-border text-sm disabled:opacity-40 hover:bg-secondary transition-colors"
          >
            Previous
          </button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {Math.ceil(total / 20)}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= Math.ceil(total / 20)}
            className="px-4 py-2 rounded-lg border border-border text-sm disabled:opacity-40 hover:bg-secondary transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
