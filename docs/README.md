# 🧠 AI-Powered Employee Task & Performance Tracking System

A production-grade full-stack system for managing employees, assigning tasks, tracking attendance, and analyzing productivity with AI-powered insights.

---

## 🏗 Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python 3.12, FastAPI, SQLAlchemy ORM |
| **Database** | PostgreSQL 16 |
| **Authentication** | JWT (python-jose + passlib/bcrypt) |
| **AI / Analytics** | Pandas, Scikit-learn, NumPy |
| **Frontend** | Next.js 14 (App Router), TypeScript |
| **Styling** | Tailwind CSS |
| **Charts** | Recharts |

---

## 📁 Project Structure

```
ai-task-tracker/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── config.py            # Settings (pydantic-settings)
│   │   ├── database.py          # SQLAlchemy engine + session
│   │   ├── models/
│   │   │   ├── employee.py      # Employee, Department models
│   │   │   ├── task.py          # Task, Project, TeamMember, Comment
│   │   │   └── attendance.py    # Attendance model
│   │   ├── schemas/
│   │   │   ├── employee_schema.py
│   │   │   ├── task_schema.py
│   │   │   └── attendance_schema.py
│   │   ├── routes/
│   │   │   ├── auth_routes.py       # /auth/login, /register, /me
│   │   │   ├── employee_routes.py   # CRUD + stats
│   │   │   ├── task_routes.py       # Kanban CRUD + comments
│   │   │   ├── attendance_routes.py # Check-in/out + reports
│   │   │   └── ai_routes.py         # AI insights + team builder
│   │   ├── services/
│   │   │   └── ai_service.py    # Productivity scoring, skill gap, team builder
│   │   └── utils/
│   │       └── auth_utils.py    # JWT + bcrypt + RBAC dependencies
│   ├── seed.py                  # Demo data seeder
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx              # Root redirect
│   │   │   ├── login/page.tsx        # Login page
│   │   │   ├── dashboard/page.tsx    # Analytics dashboard
│   │   │   ├── employees/page.tsx    # Employee directory
│   │   │   ├── tasks/page.tsx        # Kanban task board
│   │   │   ├── attendance/page.tsx   # Check-in/out + history
│   │   │   ├── reports/page.tsx      # Charts & reports
│   │   │   └── ai-insights/page.tsx  # AI insights + team builder
│   │   ├── components/
│   │   │   └── layout/Sidebar.tsx
│   │   └── lib/
│   │       ├── api.ts            # Axios client (all API calls)
│   │       └── auth-context.tsx  # React auth state
│   └── Dockerfile
└── docker-compose.yml
```

---

## 🚀 Quick Start

### Option A: Docker Compose (Recommended)

```bash
# 1. Clone / enter the project
cd ai-task-tracker

# 2. Start all services (db + backend + frontend)
docker-compose up -d

# 3. Seed demo data
docker exec ai_tracker_backend python seed.py

# 4. Open the app
open http://localhost:3000
```

### Option B: Local Development

**Prerequisites:** Python 3.12+, Node.js 20+, PostgreSQL 16

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — update DATABASE_URL with your PostgreSQL credentials

# Start FastAPI (auto-creates tables on startup)
uvicorn app.main:app --reload --port 8000

# (Optional) Seed demo data
python seed.py
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1" > .env.local

# Start Next.js dev server
npm run dev
```

---

## 🔐 Demo Credentials

| Role | Email | Password |
|---|---|---|
| **Admin** | alice@company.com | password123 |
| **Manager** | bob@company.com | password123 |
| **Employee** | david@company.com | password123 |

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/register` | Register new employee |
| POST | `/api/v1/auth/login` | Login → JWT token |
| GET | `/api/v1/auth/me` | Current user profile |

### Employees
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/employees` | List (paginated, filterable) |
| POST | `/api/v1/employees` | Create employee |
| GET | `/api/v1/employees/{id}` | Get by ID |
| PUT | `/api/v1/employees/{id}` | Update |
| DELETE | `/api/v1/employees/{id}` | Soft delete |
| GET | `/api/v1/employees/{id}/stats` | Task + attendance stats |

### Tasks
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/tasks` | List (filterable by status, priority) |
| POST | `/api/v1/tasks` | Create task |
| PUT | `/api/v1/tasks/{id}` | Update / move status |
| DELETE | `/api/v1/tasks/{id}` | Delete |
| POST | `/api/v1/tasks/{id}/comments` | Add comment |
| GET | `/api/v1/tasks/stats/dashboard` | Dashboard stats |

### Attendance
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/attendance/check-in` | Mark check-in |
| POST | `/api/v1/attendance/check-out` | Mark check-out |
| GET | `/api/v1/attendance/today` | Today's record |
| GET | `/api/v1/attendance/history` | History (filterable) |
| GET | `/api/v1/attendance/monthly-report` | Monthly report |
| GET | `/api/v1/attendance/team-summary` | Team attendance today |

### AI Analytics
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/ai/productivity/{id}` | Detailed productivity metrics |
| GET | `/api/v1/ai/insights/{id}` | AI insights + recommendations |
| GET | `/api/v1/ai/skill-gap/{id}` | Skill gap analysis |
| POST | `/api/v1/ai/suggest-employee` | Best employee for task |
| POST | `/api/v1/ai/build-team` | Optimal team builder |
| GET | `/api/v1/ai/company-analytics` | Company-wide analytics |

Full interactive docs: **http://localhost:8000/docs**

---

## 🤖 AI Module Details

### Productivity Score Algorithm

The `calculate_productivity_score()` function computes a 0–100 score weighted across:

| Factor | Weight | Data Source |
|---|---|---|
| Task completion rate | 40% | tasks table |
| On-time delivery rate | 30% | deadline vs completed_at |
| Attendance consistency + avg hours | 20% | attendance table (last 30 days) |
| Workload balance | 10% | active task count |

### Smart Task Assignment

`suggest_best_employee()` uses:
1. **Cosine similarity** between task required skills and employee skill vectors
2. **Workload penalty** based on current active tasks
3. **Productivity score** as a tiebreaker

### AI Team Builder

`build_optimal_team()` uses a **greedy skill coverage algorithm**:
- Iteratively selects the employee who covers the most uncovered required skills
- Uses productivity score to break ties
- Reports skill coverage % and any missing skills

---

## 🔧 Role-Based Access Control

| Feature | Employee | Manager | Admin |
|---|---|---|---|
| View own tasks | ✅ | ✅ | ✅ |
| View all tasks | ❌ | ✅ | ✅ |
| Create tasks | ❌ | ✅ | ✅ |
| View own attendance | ✅ | ✅ | ✅ |
| View team attendance | ❌ | ✅ | ✅ |
| Create employees | ❌ | ✅ | ✅ |
| Delete employees | ❌ | ❌ | ✅ |
| AI team builder | ❌ | ✅ | ✅ |
| Refresh AI scores | ❌ | ❌ | ✅ |

---

## 📊 Database Schema

```
employees ──┐                   ┌── tasks
            ├── manager_id      ├── assigned_to → employees.id
            └── department_id   ├── created_by  → employees.id
                                └── project_id  → projects.id

attendance
  └── employee_id → employees.id

task_comments
  ├── task_id    → tasks.id
  └── author_id  → employees.id

team_members
  ├── project_id  → projects.id
  └── employee_id → employees.id
```
