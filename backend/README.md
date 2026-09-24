# TechServe ERP — Spring Boot Backend

Backend for the ERP employee portal. Matches the UI spec:
Login → role-based routing → Dashboard (pie chart + todos) → Job Portal
(Accept + lateness colour) → My Jobs (auto-draft + QC/collection) →
Product (search + history + add) → Log Works → My Profile.

## Stack
- Java 21, Spring Boot 4.1.0 (Spring Framework 7), Maven build, Spring Security (JWT), Spring Data JPA
- MySQL (auto-creates the `erp_system` database and tables on first run)

## Run it
1. Start MySQL (XAMPP/WAMP is fine). Check `src/main/resources/application.properties`
   — default is `root` with an empty password on `localhost:3306`.
2. `mvn spring-boot:run`
3. API runs at `http://localhost:8080`

## Default logins (seeded on first run)
| Username | Password  | Role     |
|----------|-----------|----------|
| admin    | admin123  | ADMIN    |
| kasun    | kasun123  | EMPLOYEE |

## Auth flow
POST /api/auth/login  { "username": "kasun", "password": "kasun123" }
→ { token, role, employeeId, fullName, designation }

Send the token on every other request:
Authorization: Bearer <token>

React uses `role` to decide which portal to render
(EMPLOYEE → employee sections, ADMIN → admin UI).

## Endpoints

### 01 Dashboard
- GET    /api/dashboard                  → pie chart {completed, pending}, performance % (current month), counts, todo list
- POST   /api/dashboard/todos            { "text": "..." }
- PATCH  /api/dashboard/todos/{id}/toggle
- DELETE /api/dashboard/todos/{id}

### 02 Job Portal
- GET  /api/jobs/portal                  → open job cards + total/assigned/pending counters.
                                           Each card has hoursOpen + urgency: GREEN <1h, AMBER 1–4h, RED >4h
- POST /api/jobs/{id}/accept             → Accept button

### 03 My Jobs
- GET /api/jobs/my                       → my queue (pending / in-progress / completed)
- GET /api/jobs/{id}                     → job details + saved response
- PUT /api/jobs/{id}/response/draft      → auto-save / save draft (job becomes IN_PROGRESS)
- PUT /api/jobs/{id}/response/submit     → submit; qcPass=false creates a collection item,
                                           jobCompleted=true closes the job

### 04 Product
- GET  /api/items/search?q=...           → search by serial, item name, invoice, source/customer/company, brand, model
- GET  /api/items/{id}                   → warranty summary, product details, source,
                                           completed repair history + which officer completed each job
- POST /api/items                        → add product (serials, qty, source SUPPLIER/CUSTOMER/THIRD_PARTY, invoice lock)

### 05 Log Works  (POST to create, GET to list your own)
- /api/worklogs/design
- /api/worklogs/social
- /api/worklogs/internal-support
- /api/worklogs/software-job
- /api/worklogs/software-update
- /api/worklogs/hardware-update

### 06 My Profile
- GET /api/me

## Business rules implemented
- Performance is calculated per calendar month from completed vs pending jobs.
- Accepting a job assigns it to the logged-in employee; double-accept is blocked.
- Saving any part of a response as draft moves the job to IN_PROGRESS
  (matches: "if employee fills any areas and leaves the tab it auto-saves
  as draft and shows in my queue as in-progress job").
- Submitting with QC pass = No automatically creates a Collection Item.
- Submitting with Job completed = Yes stamps completedAt and closes the job.
- Item invoice section supports a lock flag.

## Customer Management department (/api/cm/** — ADMIN role required)

Digitizes the Micron paper forms. Tables auto-create on startup (cm_intake,
cm_diagnosis, cm_replaced_part, cm_delivery, cm_installation).

- GET /api/cm/overview — pipeline counts (Intake/Diagnosis/Repair/Ready/Delivered) + recent intakes
- /api/cm/intakes          GET · POST · PUT /{id} · DELETE /{id}   (Product Acceptance Form)
- /api/cm/diagnoses        GET · POST · PUT /{id} · DELETE /{id}   (Technical Verification + Repair Report & QC, with parts[] list)
- /api/cm/deliveries       GET · POST · PUT /{id} · DELETE /{id}   (Delivery & Customer Acceptance)
- /api/cm/installations    GET · POST · PUT /{id} · DELETE /{id}   (New Installation / Repair Job Sheet)

Business rules:
- Job numbers auto-generate as CM-0001, CM-0002… (shared series for intakes
  and installation sheets); leave jobNo blank on create. Job numbers are
  immutable after creation.
- Saving a diagnosis for a job advances the intake's pipeline stage:
  DIAGNOSIS → REPAIR (work performed / customer approved) → READY (both QC
  checks passed). Saving a delivery marks the intake DELIVERED. Stages never
  move backwards from DELIVERED.
- Diagnosis parts[] (parts replaced inventory) is saved/updated together with
  the record: send the full list, e.g.
  { "jobNo":"CM-0001", "parts":[{"partName":"RAM 8GB DDR4","quantity":1}] }
