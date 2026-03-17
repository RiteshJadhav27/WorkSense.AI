/**
 * Centralized API client — all HTTP calls go through here.
 * JWT token is injected automatically on every request.
 */
import axios from "axios";
import Cookies from "js-cookie";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      Cookies.remove("access_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (email: string, password: string) => api.post("/auth/login", { email, password }),
  register: (data: any) => api.post("/auth/register", data),
  me: () => api.get("/auth/me"),
};

export const employeeApi = {
  list: (params?: any) => api.get("/employees", { params }),
  get: (id: string) => api.get(`/employees/${id}`),
  create: (data: any) => api.post("/employees", data),
  update: (id: string, data: any) => api.put(`/employees/${id}`, data),
  delete: (id: string) => api.delete(`/employees/${id}`),
  stats: (id: string) => api.get(`/employees/${id}/stats`),
  departments: () => api.get("/employees/departments"),
};

export const taskApi = {
  list: (params?: any) => api.get("/tasks", { params }),
  get: (id: string) => api.get(`/tasks/${id}`),
  create: (data: any) => api.post("/tasks", data),
  update: (id: string, data: any) => api.put(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
  addComment: (taskId: string, content: string) => api.post(`/tasks/${taskId}/comments`, { content }),
  dashboardStats: () => api.get("/tasks/stats/dashboard"),
};

export const projectApi = {
  list: () => api.get("/projects"),
  create: (data: any) => api.post("/projects", data),
};

export const attendanceApi = {
  checkIn: (notes?: string) => api.post("/attendance/check-in", { notes }),
  checkOut: (notes?: string) => api.post("/attendance/check-out", { notes }),
  today: () => api.get("/attendance/today"),
  history: (params?: any) => api.get("/attendance/history", { params }),
  monthlyReport: (month: number, year: number, employeeId?: string) =>
    api.get("/attendance/monthly-report", { params: { month, year, employee_id: employeeId } }),
  teamSummary: (date?: string) =>
    api.get("/attendance/team-summary", { params: { target_date: date } }),
};

export const aiApi = {
  productivity: (employeeId: string) => api.get(`/ai/productivity/${employeeId}`),
  insights: (employeeId: string) => api.get(`/ai/insights/${employeeId}`),
  skillGap: (employeeId: string) => api.get(`/ai/skill-gap/${employeeId}`),
  suggestEmployee: (data: any) => api.post("/ai/suggest-employee", data),
  buildTeam: (data: any) => api.post("/ai/build-team", data),
  companyAnalytics: () => api.get("/ai/company-analytics"),
  refreshScores: () => api.post("/ai/refresh-scores"),
};

export const feedbackApi = {
  list: (params?: any) => api.get("/feedback", { params }),
  create: (data: any) => api.post("/feedback", data),
  update: (id: string, data: any) => api.put(`/feedback/${id}`, data),
  delete: (id: string) => api.delete(`/feedback/${id}`),
  summary: (employeeId: string) => api.get(`/feedback/employee/${employeeId}/summary`),
};

export const leaveApi = {
  list: (params?: any) => api.get("/leaves", { params }),
  apply: (data: any) => api.post("/leaves", data),
  review: (id: string, data: any) => api.put(`/leaves/${id}/review`, data),
  cancel: (id: string) => api.put(`/leaves/${id}/cancel`),
  pending: () => api.get("/leaves/pending"),
  get: (id: string) => api.get(`/leaves/${id}`),
};

export const notificationApi = {
  list: (params?: any) => api.get("/notifications", { params }),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put("/notifications/read-all"),
  delete: (id: string) => api.delete(`/notifications/${id}`),
  triggerReminders: () => api.post("/notifications/trigger-reminders"),
};

export const skillApi = {
  getByEmployee: (id: string) => api.get(`/skills/employee/${id}`),
  add: (employeeId: string, data: any) => api.post(`/skills/employee/${employeeId}`, data),
  update: (skillId: string, data: any) => api.put(`/skills/${skillId}`, data),
  delete: (skillId: string) => api.delete(`/skills/${skillId}`),
};
