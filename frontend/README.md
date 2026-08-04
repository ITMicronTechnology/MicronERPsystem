# Micron ERP — Frontend (React + TypeScript + Vite)

Admin + Employee portals plus the Customer Management department and the
Phase 1 System Admin area (departments, roles, users).

## Run
```bash
npm install
npm run dev
```
Open http://localhost:5173

The backend (Spring Boot, port 8080) must be running first. API calls go to
`http://localhost:8080` and also work through the Vite dev proxy at `/api`.

## Logins
- `admin / admin123`  → Admin / System Admin console (role SYSTEM_ADMIN)
- `Test01 / test`     → IT portal (role IT_OFFICER) — after backend role setup

See the backend's PHASE1-README for the one-time role bootstrap.

## Structure
- `src/api/` — fetch client (sends JWT) and TypeScript types
- `src/auth/` — auth context + protected routes
- `src/layout/` — PortalLayout (employees) and AdminLayout (admin/sysadmin)
- `src/pages/` — employee pages
- `src/pages/admin/` — Dashboard, Jobs, Employees, Clients, Suppliers
- `src/pages/cm/` — Customer Management (intake → diagnosis → delivery → install)
- `src/pages/sysadmin/` — Departments, Roles, Users (SYSTEM_ADMIN only)
- `src/index.css` — global styles + brand colors (red/black/gray)
- `src/cm.css` — Customer Management paper-form styles
