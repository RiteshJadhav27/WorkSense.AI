"use client";
import { useEffect, useState } from "react";
import { aiApi, employeeApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  Brain, Users, Target, TrendingUp, AlertCircle, CheckCircle2, Info,
  AlertTriangle, RefreshCw, Sparkles, ChevronDown
} from "lucide-react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from "recharts";

const INSIGHT_STYLES: Record<string, { bg: string; icon: any; color: string }> = {
  positive: { bg: "bg-teal-50 border-teal-200", icon: CheckCircle2, color: "text-teal-600" },
  neutral: { bg: "bg-blue-50 border-blue-200", icon: Info, color: "text-blue-600" },
  warning: { bg: "bg-amber-50 border-amber-200", icon: AlertTriangle, color: "text-amber-600" },
  info: { bg: "bg-indigo-50 border-indigo-200", icon: Brain, color: "text-indigo-600" },
};

export default function AIInsightsPage() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Team builder state
  const [teamProject, setTeamProject] = useState("");
  const [teamSkills, setTeamSkills] = useState("");
  const [teamSize, setTeamSize] = useState(4);
  const [teamResult, setTeamResult] = useState<any>(null);
  const [teamLoading, setTeamLoading] = useState(false);

  // Task assignment state
  const [taskSkills, setTaskSkills] = useState("");
  const [taskPriority, setTaskPriority] = useState("medium");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [suggLoading, setSuggLoading] = useState(false);

  useEffect(() => {
    employeeApi.list({ page_size: 100 }).then((res) => {
      setEmployees(res.data.employees);
      setSelectedEmpId(user?.id || "");
    });
  }, [user?.id]);

  useEffect(() => {
    if (!selectedEmpId) return;
    setLoading(true);
    setInsights(null);
    aiApi.insights(selectedEmpId)
      .then((res) => setInsights(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedEmpId]);

  const buildTeam = async () => {
    if (!teamSkills.trim() || !teamProject.trim()) return;
    setTeamLoading(true);
    try {
      const res = await aiApi.buildTeam({
        project_name: teamProject,
        required_skills: teamSkills.split(",").map((s) => s.trim()).filter(Boolean),
        team_size: teamSize,
      });
      setTeamResult(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setTeamLoading(false);
    }
  };

  const suggestEmployee = async () => {
    if (!taskSkills.trim()) return;
    setSuggLoading(true);
    try {
      const res = await aiApi.suggestEmployee({
        required_skills: taskSkills.split(",").map((s) => s.trim()).filter(Boolean),
        priority: taskPriority,
      });
      setSuggestions(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setSuggLoading(false);
    }
  };

  const radarData = insights?.scores ? [
    { metric: "Completion", value: insights.scores.task_completion_rate },
    { metric: "On-Time", value: insights.scores.on_time_rate },
    { metric: "Attendance", value: insights.scores.attendance_rate },
    { metric: "Productivity", value: insights.scores.productivity_score },
    { metric: "Availability", value: Math.max(0, 100 - insights.scores.active_tasks * 10) },
  ] : [];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="page-header">AI Insights</h1>
          <span className="ai-badge text-white text-xs font-semibold px-2.5 py-1 rounded-full">
            ✦ Powered by AI
          </span>
        </div>
        <p className="text-muted-foreground mt-1">
          Productivity analysis, smart recommendations, and team builder
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* LEFT: Employee insights */}
        <div className="xl:col-span-2 space-y-6">
          {/* Employee selector */}
          <div className="stat-card">
            <label className="block text-sm font-medium text-foreground mb-2">Analyze Employee</label>
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.name} — {emp.department || emp.role}</option>
              ))}
            </select>
          </div>

          {loading && (
            <div className="flex items-center justify-center h-48 text-muted-foreground">
              <RefreshCw size={18} className="animate-spin mr-2" />
              Analyzing employee data...
            </div>
          )}

          {insights && !loading && (
            <>
              {/* Score overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: "Productivity", value: insights.scores.productivity_score, color: "var(--brand-indigo)" },
                  { label: "Completion Rate", value: insights.scores.task_completion_rate, color: "var(--brand-teal)" },
                  { label: "On-Time %", value: insights.scores.on_time_rate, color: "var(--brand-amber)" },
                  { label: "Attendance", value: insights.scores.attendance_rate, color: "var(--brand-violet)" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="stat-card text-center">
                    <div className="text-3xl font-bold" style={{ color, fontFamily: "var(--font-display)" }}>
                      {value?.toFixed(0)}%
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{label}</div>
                  </div>
                ))}
              </div>

              {/* Radar + Insights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="stat-card">
                  <h3 className="text-sm font-semibold mb-3">Performance Radar</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                      <Radar name="Score" dataKey="value" stroke="var(--brand-indigo)" fill="var(--brand-indigo)" fillOpacity={0.2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="stat-card space-y-3">
                  <h3 className="text-sm font-semibold">AI Insights</h3>
                  {insights.insights.map((insight: any, i: number) => {
                    const style = INSIGHT_STYLES[insight.type] || INSIGHT_STYLES.info;
                    const Icon = style.icon;
                    return (
                      <div key={i} className={`flex gap-2 p-3 rounded-xl border ${style.bg}`}>
                        <Icon size={15} className={`flex-shrink-0 mt-0.5 ${style.color}`} />
                        <p className="text-xs text-foreground">{insight.message}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recommendations */}
              {insights.recommendations?.length > 0 && (
                <div className="stat-card">
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Sparkles size={15} className="text-primary" />
                    Recommendations
                  </h3>
                  <ul className="space-y-2">
                    {insights.recommendations.map((rec: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold mt-0.5">
                          {i + 1}
                        </span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Skill gaps */}
              {insights.peer_skill_gaps?.length > 0 && (
                <div className="stat-card">
                  <h3 className="text-sm font-semibold mb-3">Skill Gap Analysis</h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    Skills {insights.employee_name} doesn't have yet, compared to peers:
                  </p>
                  <div className="space-y-2">
                    {insights.peer_skill_gaps.slice(0, 6).map((gap: any) => (
                      <div key={gap.skill} className="flex items-center gap-3">
                        <span className="text-sm text-foreground capitalize w-32">{gap.skill}</span>
                        <div className="flex-1 bg-secondary rounded-full h-2">
                          <div
                            className="h-2 rounded-full bg-amber-400"
                            style={{ width: `${Math.min(gap.peers_with_skill * 20, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-20 text-right">
                          {gap.peers_with_skill} peers have it
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* RIGHT: Smart tools */}
        <div className="space-y-6">
          {/* AI Team Builder */}
          <div className="stat-card">
            <h3 className="text-base font-semibold flex items-center gap-2 mb-4">
              <Users size={16} className="text-primary" />
              AI Team Builder
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Project name"
                value={teamProject}
                onChange={(e) => setTeamProject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <input
                type="text"
                placeholder="Required skills (comma separated)"
                value={teamSkills}
                onChange={(e) => setTeamSkills(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground">Team size:</label>
                <input
                  type="number"
                  min={1} max={15}
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 rounded-lg border border-border text-sm text-center focus:outline-none"
                />
              </div>
              <button
                onClick={buildTeam}
                disabled={teamLoading}
                className="w-full py-2.5 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2"
                style={{ background: "var(--brand-indigo)" }}
              >
                {teamLoading ? <RefreshCw size={14} className="animate-spin" /> : <Brain size={14} />}
                Build Optimal Team
              </button>
            </div>

            {teamResult && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Skill coverage:</span>
                  <span className="text-xs font-semibold text-teal-600">{teamResult.coverage_percentage}%</span>
                </div>
                {teamResult.skills_missing?.length > 0 && (
                  <div className="text-xs text-amber-600 bg-amber-50 rounded-lg p-2">
                    Missing: {teamResult.skills_missing.join(", ")}
                  </div>
                )}
                {teamResult.team.map((member: any, i: number) => (
                  <div key={member.employee_id} className="flex items-center gap-2 p-2 bg-secondary rounded-xl">
                    <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                      style={{ background: "var(--brand-indigo)" }}>
                      {member.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.skills_contributed.slice(0, 2).join(", ")}</p>
                    </div>
                    <span className="text-xs font-semibold text-primary">{member.productivity_score.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Smart Task Assignment */}
          <div className="stat-card">
            <h3 className="text-base font-semibold flex items-center gap-2 mb-4">
              <Target size={16} className="text-accent" />
              Smart Task Assignment
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Required skills (comma separated)"
                value={taskSkills}
                onChange={(e) => setTaskSkills(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="critical">Critical</option>
              </select>
              <button
                onClick={suggestEmployee}
                disabled={suggLoading}
                className="w-full py-2.5 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2"
                style={{ background: "var(--brand-teal)" }}
              >
                {suggLoading ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
                Suggest Best Match
              </button>
            </div>

            {suggestions.length > 0 && (
              <div className="mt-4 space-y-2">
                {suggestions.slice(0, 4).map((emp: any, i: number) => (
                  <div key={emp.employee_id} className="flex items-center gap-2 p-2 bg-secondary rounded-xl">
                    <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                      style={{ background: "var(--brand-teal)" }}>
                      {emp.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{emp.name}</p>
                      <p className="text-xs text-muted-foreground">{emp.skill_match_pct}% skill match</p>
                    </div>
                    <span className="text-xs font-semibold" style={{ color: "var(--brand-teal)" }}>
                      {emp.recommendation_score.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
