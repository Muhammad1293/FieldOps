# FieldOps — Architecture Document

## System Overview

FieldOps is a two-tier web application:

```
Browser (Next.js)  ──HTTP──▶  Express API  ──Mongoose──▶  MongoDB
                                   │
                              JWT Auth Layer
```

All three layers run locally with no external services required.

---

## Component Interaction

```
┌─────────────────────────────────────────────────┐
│                  Next.js Frontend               │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Auth     │  │ Job      │  │ Notification │  │
│  │ Store    │  │ Pages    │  │ Pages        │  │
│  │ (Zustand)│  │          │  │              │  │
│  └────┬─────┘  └────┬─────┘  └──────┬───────┘  │
│       └─────────────┴────────────────┘          │
│                     │ axios                     │
└─────────────────────┼───────────────────────────┘
                       │ HTTP / REST
┌─────────────────────▼───────────────────────────┐
│               Express.js Backend                │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ /auth    │  │ /jobs    │  │ /users       │  │
│  │ router   │  │ router   │  │ router       │  │
│  └──────────┘  └──────────┘  └──────────────┘  │
│  ┌────────────────────────────────────────────┐ │
│  │     JWT Auth Middleware (protect/authorize) │ │
│  └────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────┐ │
│  │     Notification Utility (in-process)      │ │
│  └────────────────────────────────────────────┘ │
└─────────────────────┬───────────────────────────┘
                       │ Mongoose ODM
┌─────────────────────▼───────────────────────────┐
│                   MongoDB                       │
│  Collections: users · jobs · notifications      │
└─────────────────────────────────────────────────┘
```

---

## Tech Stack Choices

### Backend: Express.js + Node.js
**Why**: Lightweight, minimal boilerplate, massive ecosystem. Given the scope (REST API with auth + CRUD), a full framework like NestJS would be over-engineered. Express gives full control with less ceremony.

### Database: MongoDB + Mongoose
**Why**: Job documents are naturally document-shaped (embedded notes, embedded activity log, nested location). A relational schema would require 3–4 joins to reconstruct a full job view. MongoDB collocates this data, making reads fast and writes atomic per document. Mongoose adds schema validation and a clean ODM interface.

### Frontend: Next.js 14 (App Router)
**Why**: React with server-side routing out of the box. App Router provides layout nesting (shared sidebar without re-mounting on navigation), which matches the multi-role dashboard structure perfectly. Could have used plain Vite + React, but Next.js gives us routing, layouts, and a production build pipeline for free.

### State Management: Zustand
**Why**: Auth state needs to persist across page navigations and be accessible from any component. Zustand is 1KB, has no boilerplate, and doesn't require wrapping the tree in a provider. Context API would work but becomes verbose for this use case.

### Auth: JWT (jsonwebtoken)
**Why**: Stateless — no session storage needed on the server. Tokens are sent as `Authorization: Bearer` headers, which works cleanly with the REST API. Simple to implement, easy to test with tools like Postman/Bruno.

---

## Database Schema Design

### `users`
```
_id, name, email, password (hashed), role, 
skills[], availability, companyName, phone, address,
isActive, deletedAt, createdAt, updatedAt
```
- Single collection for all roles. Role field drives access control.
- Password excluded from default queries (`select: false`).
- Indexed on: `email`, `{role, isActive}`.

### `jobs`
```
_id, title, description, status, priority,
client (ref User), technician (ref User),
scheduledAt, completedAt,
location { address, city, notes },
notes [{ content, author (ref User), authorRole, createdAt }],
activityLog [{ action, field, oldValue, newValue, performedBy (ref User), performedByRole, createdAt }],
isDeleted, deletedAt, createdAt, updatedAt
```
- Notes and activity log are **embedded subdocuments** — they are always fetched with the job and never queried independently.
- Status and technician are indexed for dashboard aggregations.
- Indexed on: `{client, status}`, `{technician, status}`, `{isDeleted}`, `scheduledAt`.

### `notifications`
```
_id, recipient (ref User), type, title, message,
job (ref Job), read, readAt, createdAt
```
- Indexed on `{recipient, read}` — the primary query is "unread notifications for user X".

### Key Design Rationale: Embedded vs Referenced
| Data | Decision | Reason |
|---|---|---|
| Job notes | Embedded | Always fetched with job; never queried alone |
| Activity log | Embedded | Same; provides atomic write with job update |
| Users on jobs | Referenced | Users are shared entities; need independent queries |
| Notifications | Separate collection | High volume; queried independently from jobs |

---

## Auth Strategy

1. User POSTs credentials to `POST /api/auth/login`
2. Server validates password with bcrypt, issues JWT signed with `JWT_SECRET`
3. Client stores token in `localStorage`, attaches it via axios interceptor on every request
4. Server middleware (`protect`) verifies token, loads user from DB, attaches to `req.user`
5. Route-level `authorize(...roles)` middleware enforces role constraints

**Token expiry**: 7 days. No refresh token implemented (see Trade-offs in README).

**Registration**: Admin-only via `POST /api/users`. No public signup.

**Rate limiting**: Login endpoint is rate-limited to 10 attempts per 15 minutes per IP to prevent brute-force attacks.

---

## What We Deliberately Did NOT Build

### WebSocket / Real-time Updates
**Decision**: Polling or manual refresh instead of WebSocket.
**Why**: WebSockets require a persistent connection manager, careful handling of reconnects, and complicate horizontal scaling. For an internal tool used by a small team (< 50 users), polling every 30 seconds would be acceptable. The notification system is already designed to support a polling endpoint. Adding WebSockets is a future enhancement, not a day-one requirement.

### Email Notifications
**Decision**: In-app notifications only.
**Why**: Email requires an SMTP server or a third-party service (SendGrid, SES), both of which break the "no paid services, runs locally" constraint. The notification utility is abstracted (`utils/notifications.js`) so that adding an email transport later is a matter of adding a function call — the interface is already there.

### Separate Client Portal
**Decision**: Single app with role-based UI rendering.
**Why**: A separate Next.js app for clients would double deployment complexity. Since the API already enforces access at the data layer (clients can only see their own jobs), the frontend just needs to render the appropriate navigation and pages. The risk of "a client accidentally seeing admin data" is eliminated at the API level, not the URL level.

---

## Scaling Considerations

- **MongoDB indexes** on all high-frequency query patterns (status, client, technician, scheduled date) keep aggregations performant as job volume grows.
- **Pagination** is implemented on the jobs listing endpoint (`page`, `limit` query params).
- The Express server is **stateless** — multiple instances can run behind a load balancer without session affinity.
- Notification writes are **non-blocking** (fire-and-forget, errors are caught and logged but don't fail the request).
- If notification volume becomes a bottleneck, the `createNotification` utility can be replaced with a queue (BullMQ + Redis) without changing any call sites.

