# FieldOps — Field Service Management Platform

A full-stack internal platform for managing field service jobs, technicians, and clients. Built with Next.js (App Router) and Express.js, backed by MongoDB.

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongod`)

### 1. Clone & install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env if needed (defaults work for local MongoDB)

# Frontend
# .env.local is already set to http://localhost:5000/api
```

### 3. Seed the database

```bash
cd backend
npm run seed
```

### 4. Start the servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Demo Credentials

| Role       | Email                  | Password    |
|------------|------------------------|-------------|
| Admin      | admin@fieldops.com     | password123 |
| Technician | alice@fieldops.com     | password123 |
| Technician | bob@fieldops.com       | password123 |
| Client     | client@fieldops.com    | password123 |
| Client     | jane@fieldops.com      | password123 |

---

## Role Decisions & Assumptions

### Who can create a job?
- **Admin**: Can create jobs for any client and optionally assign a technician at creation time.
- **Client**: Can create (request) jobs for themselves; technician assignment is done by admin.
- **Technician**: Cannot create jobs. Their role is execution, not intake.

**Rationale**: Keeping job creation out of technician hands avoids unsanctioned work orders. Clients need self-service to submit requests without waiting for an admin.

### Who can update a job?
- **Admin**: Can edit all fields (title, description, priority, schedule, location, status, technician).
- **Technician**: Can only transition the job status within allowed transitions for their assigned job.
- **Client**: Can add notes only. No status or assignment control.

**Rationale**: Limiting client mutations prevents accidental status corruption. Technicians have a controlled status workflow (assigned → in_progress → completed/on_hold) that mirrors real-world constraints.

### Job Status Lifecycle

```
pending → assigned → in_progress → completed
                  ↘           ↘
                cancelled    on_hold → in_progress
```

Admins can set any status transition. Technicians follow the restricted path above.

### Can a job be reassigned?
Yes — admin can reassign (or unassign) a technician on any job that isn't completed or cancelled. A notification is sent to the new technician automatically.

### What if a technician is unavailable?
Technicians have an `availability` boolean field. The assign technician UI in job creation only shows available technicians. Admins can still override this and assign any technician they choose.

### Authentication
- Single auth flow for all roles (email + password → JWT).
- Registration is invite-only: only admins can create new user accounts.
- JWTs expire in 7 days. No refresh token — users re-login after expiry.
- **Rationale**: Refresh tokens add complexity (rotation, revocation). For an internal tool with a 7-day window this is a fair trade-off.

### Notifications
Implemented as in-app notifications stored in MongoDB. When a job is assigned, status changes, or a note is added, a notification document is written for the relevant user(s). Users see these on the `/notifications` page with unread counts.

**Why not email?** The brief says "run locally without paid services." Email requires SMTP/SES. In-app notifications satisfy the spirit of the requirement with zero external dependencies, and the notification service is cleanly abstracted so email could be added later.

### Data Integrity
- Soft deletes on both `User` and `Job` (`isActive`, `isDeleted` flags). Records are never destroyed — they're hidden from normal queries.
- All job mutations are recorded in an `activityLog` array embedded in the job document (who changed what, when, and from/to which value).
- MongoDB atomic document-level writes prevent partial state corruption on job updates.

### Client-Facing View
Clients use the same app with a restricted navigation set and API-level access controls. They can only see their own jobs (enforced server-side). A separate portal was considered but rejected as over-engineering for this scope.

---

## Trade-offs

| Decision | Trade-off |
|---|---|
| JWT without refresh | Simpler implementation; users logged out after 7 days |
| In-app notifications only | No email; easier local setup |
| Embedded activity log in Job | Atomic writes; harder to query across jobs |
| Single Next.js app for all roles | Less infra; some UI branching logic |
| No real-time updates | No WebSocket; users must refresh to see changes |

---

## What's Missing

- **Real-time updates** (WebSocket / polling): job list doesn't auto-refresh when another user makes changes.
- **Email notifications**: abstracted but not implemented.
- **File attachments** on jobs (photos, reports).
- **Job export** (CSV/PDF) for admin reporting.
- **Invite-based registration flow** with email links.
- **Fine-grained RBAC**: current implementation uses role-level checks, not per-resource permissions.
- **Full test suite**: no unit or integration tests written.
- **Docker Compose**: not included but straightforward to add.

