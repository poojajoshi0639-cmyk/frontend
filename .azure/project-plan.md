# Project Plan

**Status**: Planning
**Created**: 2026-09-18 
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build a role-based attendance management system for employees and administrators with secure login, daily check-in/check-out tracking, and admin reporting. The project is designed so that every module is independently testable.

**App Type**: SPA + API

**API Login**: Yes

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Backend — API Service

| Component | Technology |
|-----------|-----------|
| **Language** | JavaScript |
| **Runtime** | Node |
| **Package Manager** | npm |
| **Test Runner** | jest |
| **Mocking Library** | jest.mock |
| **Test Command** | npm test |
| **Orchestration** | docker-compose |

---

## 3. Frontend — Web App

| Component | Technology |
|-----------|-----------|
| **Language** | JavaScript |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

---

## 4. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| Azure Database for MySQL | Primary data store for employee records, roles, credentials, and time-tracking history | DATABASE_URL | mysql://attendance:attendance@localhost:3306/attendance_db | Essential |

---

## 5. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | Backend, Frontend | ✅ | 22.x |
| npm | Backend, Frontend | ✅ | 10.x |
| MySQL server | Backend | ❓ | Unknown |
| Docker Desktop / Compose | Backend, Frontend | ❓ | Unknown |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| VS Code JavaScript Debugger | Backend, Frontend | ✅ | current |
| Docker Desktop / Compose | Backend, Frontend | ❓ | Unknown |
| MySQL client tooling | Backend | ❓ | Unknown |

---

## 6. Design System & UI

**Component Library**: Fluent UI v9
**Style Direction**: Modern workforce dashboard with clear hierarchy, subtle shadows, calm blue accents, and status-driven visuals that make attendance health easy to scan at a glance.
**Typography**: Segoe UI Variable

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | #2563eb | Primary actions, login CTA, active dashboard highlights |
| `accent` | #14b8a6 | Positive status accents, on-time indicators, secondary actions |
| `surface` | #f8fafc | Page backgrounds and panel surfaces |
| `text` | #111827 | Body text and headings |
| `muted` | #6b7280 | Timestamps, helper text, muted metadata |
| `border` | #e5e7eb | Input borders, dividers, card outlines |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Dashboard | `/` | Daily attendance overview and workforce status | `header, stats, card-list, table` |
| Employee Portal | `/attendance` | Individual check-in/check-out and timecard state | `header, two-column(info+actions), form` |
| Admin Reports | `/reports` | Manager review of attendance logs and lateness trends | `header, table, actions` |

### Sample Content

```
Dashboard — employee:
| Employee Name | Department | Shift | Status |
| Rahul Sharma | Engineering | 09:00 AM - 06:00 PM | Present |
| Pooja Joshi | Design | 09:00 AM - 06:00 PM | Late |
| Aditi Verma | Operations | 09:00 AM - 06:00 PM | Present |

Employee Portal — shift status: Checked in · check-in: 08:58 AM · status: Present
Admin Reports — date: 2026-09-18 · manager: HR Admin · late arrivals: 2
```

---

## 7. Project Structure

```
project/
├── backend/
│   ├── package.json
│   ├── server.js
│   └── src/
│       └── routes/
├── frontend/
│   ├── package.json
│   ├── public/
│   └── src/
│       ├── App.js
│       ├── components/
│       └── styles/
├── .azure/
│   ├── project-plan.md
│   └── .preview-temp/
├── README.md
└── .gitignore
```

---

## 8. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|-------------|
| 1 | GET | `/api/health` | Health check | — | `{ status, services }` | 200, 503 |
| 2 | POST | `/api/login` | Authenticate a user and return a JWT | `{ username, password }` | `{ token, user }` | 200, 401 |
| 3 | GET | `/api/attendance/status/:userId` | Fetch the current employee attendance state for the day | — | `{ checkIn, checkOut, workingHours, status }` | 200 |
| 4 | POST | `/api/attendance/checkin` | Record employee check-in and attendance status | `{ userId, name, position }` | `{ message, data }` | 200, 400 |
| 5 | POST | `/api/attendance/checkout` | Record employee check-out and total working time | `{ userId }` | `{ message, data }` | 200, 400 |
| 6 | GET | `/api/admin/logs` | Retrieve attendance history and current sessions filtered by date | `date` query | `[{ ...attendance log... }]` | 200 |

---

## 9. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
