# Micron ERP — what changed in this update

Six sections, each with its own portal: **Admin**, **System Admin**, **IT**,
**Procurement**, **Logistics**, **Store**.

---

## 1. Leave management (new, end to end)

Every employee applies from their own portal; **only ADMIN and SYSTEM_ADMIN can
approve or reject** — enforced in the UI *and* in the backend, because the
approval endpoint lives under `/api/admin/**`.

**My Leaves** — one shared page, wired into all six portals:

| Portal | Route |
|---|---|
| IT / employee | `/leaves` |
| Procurement | `/procurement/leaves` |
| Logistics | `/logistics/leaves` |
| Store | `/store/leaves` |
| Admin & System Admin | `/admin/my-leaves` |

It shows total leaves for the month, taken/remaining, pending count, the apply
form (leave type · from date · to date · half-day tick · reason · contact during
leave) and the All / Pending / Approved / Rejected / Cancelled tabs. A pending
request can be withdrawn. Built from the spec in
`frontend/src/pages/logistics/Logistic Update details.txt`.

**Admin > Leaves** (`/admin/leaves`) — Pending, Approved this month, Rejected
this month, On leave today (with names), search over employee/department/reason,
and Approve/Reject with optional remarks. Every decision records **who** made
it and when, which the requester sees in the "Actioned by" column.

Rules enforced server-side: a reason is required; a half day is always one date
and counts as 0.5; overlapping pending/approved requests are refused; only
`PENDING` can be decided or cancelled; monthly entitlement is configurable via
`app.leave.monthly-entitlement` (default 2).

New backend: `LeaveRequest`, `LeaveType`, `LeaveStatus`, `LeaveRequestRepository`,
`LeaveService`, `LeaveController` (`/api/leaves`), `AdminLeaveController`
(`/api/admin/leaves`) and 5 DTOs.

---

## 2. My Profile on every section

`ProfilePage` moved to `frontend/src/pages/common/ProfilePage.tsx` and is now
mounted in all six portals (`/profile`, `/admin/profile`,
`/procurement/profile`, `/logistics/profile`, `/store/profile`). Identical
two-card structure to the original IT profile page, with Department added.

**This required a backend fix**: `/api/me` resolves the logged-in *employee*, so
accounts with no employee record (previously `admin` and `Store01`) could not
open a profile or apply for leave at all. The seeder now creates an employee
record for every login.

---

## 3. Logistics portal (new section)

`LOGISTICS_OFFICER` used to land on the Store portal. It now has its own portal
at `/logistics`, and Store belongs to `STORE_OFFICER`. Same shell, sidebar and
colours as the other portals.

- **Dashboard** — pending deliveries, completed deliveries, today's jobs
  (completed/pending), to-do list, and a 6-month completed-vs-pending graph.
  Pending cards **redden gradually** as they age: the backend returns
  `latePercent` (0 at the warn threshold → 100 at the danger threshold) and the
  card tint and left border scale with it. Thresholds:
  `app.job.late-warn-hours` / `app.job.late-danger-hours`.
- **My Jobs** — tabs for My queue, Emergency jobs, IT department jobs, Drafts,
  Completed, in the same left-list/right-detail style as the IT My Jobs page.
  Job details: customer, address, product details, quantity, invoice, delivery
  officer (the logged-in name), delivery mode (Vehicle / Pick me), delivery
  issue date & time, customer handover date & time, delay reason box.
  **Delay reason tick boxes**: Traffic, Vehicle issue, Stores busy, Customer
  staff off, Security check, Supplier unavailable, Other (Other requires
  written text — refused by both frontend and backend without it).
  **Save as draft**, update, mark completed, and **Reject job** — rejection
  without a written reason is refused on both sides.
  A **red count badge** appears on the sidebar "My Jobs" entry whenever Admin or
  the IT department have jobs waiting in the queue.
- **Stocks / Stock History** — the existing stock pages.
- **Daily Mileage** — start Km, end Km, Km computed and totalled (this month,
  all time, today). One row per officer per day: saving the same date again
  updates it, so the start can be logged in the morning and the end at night.
- **Delivery Advice** — the existing delivery-advice page with print and search.
- **My Leaves**, **My Profile**.

New backend: `DeliveryJob`, `DeliveryMode`, `DeliveryJobStatus`,
`DeliveryJobSource`, `DailyMileage`, two repositories, `LogisticsService`,
`LogisticsController` (`/api/logistics`) and `AdminDeliveryJobController`
(`/api/admin/delivery-jobs`, so Admin/System Admin can create, edit, assign and
delete logistics jobs — assigning is what puts a job in the officer's queue).

`POST /api/logistics/it-requests` also exists so an IT officer can ask logistics
to move a product for warranty; those land in the officer's "IT department jobs"
tab. **The IT-side screen for this is not built yet** — see "Not in this
update" below.

---

## 4. Warehouses: exactly three

Maharagama, Seeduwa, Head Office. The legacy `Main Store` row is **not
deleted** — stock rows and transactions still point at it — it is folded in
safely:

- no `Head Office` row yet → `Main Store` is renamed to `Head Office`
- both already exist → `Main Store` is set to `Inactive`

`InventoryService.allWarehouses()` now returns Active warehouses only, so every
warehouse dropdown shows exactly the three. `ItemService` posts system stock to
Head Office instead of Main Store. Canonical names live in
`entity/WarehouseName.java`.

---

## 5. One CSS file

Seven stylesheets merged into **`frontend/src/styles/app.css`** (2348 lines),
imported once from `main.tsx`. Divided into banner-commented sections with a
table of contents:

`00` fonts + `:root` palette · `01` sidebar nav · `02` add-stock ·
`03` delivery advice (de-duplicated) · `04` customer management ·
`05` commercial · `06` store & inventory · `07` global base/layout/components

Deleted: `index.css`, `cm.css`, `commercial.css`, `store.css`,
`layout/store-nav.css`, `pages/store/Addstockpage.css`,
`pages/store/DeliveryAdvice .css`.

**No design change.** The merge preserved the real runtime cascade (ES modules
evaluate `App.tsx`'s imports *before* `main.tsx`'s `index.css`, so `index.css`
was always last, not first). It was verified by building the app both ways and
diffing the emitted CSS: the only differences are 30 de-duplicated rules —
`DeliveryAdvice .css` was byte-identical to a block already in `store.css` and
had never been winning. Two rules genuinely conflict (`.mono` in `store.css` vs
`index.css`); both are kept in original order with an `OVERRIDE` comment, so
`index.css` still wins exactly as before. All 21 custom properties preserved
with unchanged values.

Palette untouched: red `--accent #C0142C` primary, white, near-black, with green
and grey/blue only for status badges. Side panels and all designs unchanged.

---

## 6. "Backend not supported" errors — fixed

These were mostly **403 role-matrix gaps**, not missing endpoints.
`api/client.ts` turns 401 and 403 into the same thrown error, so a permission
denial looked identical to a missing endpoint.

| Problem | Fix |
|---|---|
| `STORE_OFFICER` was locked out of the entire Store portal — `types.ts` routed the role to `/store` but `SecurityConfig` never granted it `/api/store/**` or `/api/inv/**` | granted |
| `ADMIN` could not use Employees or Client Contacts — those pages call `/api/sysadmin/departments`, `/api/sysadmin/roles` and `/api/sysadmin/clients/**`, which were `SYSTEM_ADMIN` only | narrow rules added for exactly those paths; the console itself stays System-Admin-only |
| IT employees got 403 on the `/stock` pages mounted in their portal (they call `/api/inv/**`) | `IT_OFFICER` granted `/api/inv/**` |
| `GET /api/inv/items/{id}` did not exist — the Stock page called it on every item open and got a 405 | added (`InventoryController.item` + `InventoryService.getItem`) |
| `App.tsx` imported `./pages/sysadmin/...` but the folder is `systemadmin` — **the frontend could not build at all** | fixed |
| `Addstockpage.tsx` imported `./AddStockPage.css` (wrong case) and `EmployeeRequestsPage` imported `./MicronLogo.png` (wrong case) — both failed on Linux/CI | fixed |
| `application.properties` and `application.yml` declared **different databases** (`micron_erp` vs `erp_system`); `.properties` silently won | `application.yml` deleted, one config file with the job/leave thresholds merged in |
| `pom.xml` declared `mysql-connector-j` three times | de-duplicated |
| `Employeerequestspage .tsx` had a space in the filename | renamed `EmployeeRequestsPage.tsx` |

---

## 7. Database

**`micron-erp-full-schema.sql`** — the whole database in one file: 44 tables
(one per `@Entity`, verified 1:1), 41 named foreign keys, secondary indexes on
FKs and on the columns the repositories actually filter and sort by, then a seed
section.

Verified against a real MariaDB 10.11 server in this session: imports cleanly
from an empty server, and re-runs cleanly twice more (the DROP/CREATE path is
re-runnable). Seeds 8 roles, 6 departments, **exactly 3 warehouses**, 5 employees,
5 logins and the 3 demo delivery jobs. Every BCrypt hash was round-trip verified
with `bcrypt.checkpw`.

Import in phpMyAdmin, or:

```bash
mysql -u root < micron-erp-full-schema.sql
```

`ddl-auto=update` still runs, so the app also creates the schema by itself on
first boot — the SQL file is for a clean, documented import.

### Demo logins

| Username | Password | Role | Lands on |
|---|---|---|---|
| `admin` | `admin123` | SYSTEM_ADMIN | `/admin` |
| `Test01` | `test123` | IT_OFFICER | `/` |
| `Proc01` | `proc123` | PROCUREMENT_OFFICER | `/procurement` |
| `Logi01` | `logi123` | LOGISTICS_OFFICER | `/logistics` |
| `Store01` | `store123` | STORE_OFFICER | `/store` |

`Store01` was `LOGISTICS_OFFICER` before the two portals were split; the seeder
moves it to `STORE_OFFICER` automatically on the next boot.

---

## Running it

```bash
# backend
cd backend && mvn spring-boot:run          # http://localhost:8080

# frontend
cd frontend && npm install && npm run dev  # http://localhost:5173
```

---

## Verification done

- **Frontend**: `tsc -b` clean, production `vite build` clean (273 modules, one
  55 kB CSS bundle).
- **Backend**: Maven Central is blocked in the environment this was built in, so
  `mvn compile` could not run. Instead all **192** Java files were compiled with
  `javac` against generated stubs for every third-party import plus a
  Lombok emulator (714 fields → 2673 generated members): **0 errors**. That
  harness was itself validated by injecting 9 defects (typo'd method, wrong
  arity, wrong argument type, deleted import, wrong record accessor, wrong enum
  constant, …) and confirming it caught all 9.
- **Endpoints**: all 149 unique frontend API calls were matched against the 194
  backend mappings — every one resolves.
- **Database**: imported and re-imported against real MariaDB, table/FK/seed
  counts and password hashes all verified.

### Still worth doing on your machine

`mvn compile` locally (it could not run here), then click through each portal
once. The compile check cannot verify Spring bean wiring, JPQL inside `@Query`
strings, or whether a derived query name maps to a real entity property — those
only surface at startup.

---

---

# Second update — the rest of the `.txt` specs

Everything previously listed as outstanding is now built.

## 8. Customer Management (Admin)

From `Admin Update details.txt` / `System Admin.txt` lines 75–202. New nav group
with eight screens under `/admin/customers`:

- **Customer Dashboard** — total / active / inactive / new / key / regular,
  recent customer activities, and Top Customers **monthly** and **annually**
  (ranked by orders then units, cancellations excluded).
- **Customer List** — search + Key/Regular + status filters; customer ID, name,
  contact person, phone, email, address, type, status, assigned officer, last
  order date, with View / Edit / Delete. Add Customer captures every field the
  spec lists, with an auto-generated `CUS-00001` code.
- **Customer Profile** (`/admin/customers/:id`) — information, contacts, billing
  and delivery addresses, type, then order history, delivery history, returns,
  notes and an activity timeline.
- **Customer Orders** — order no, date, product lines, quantity, order status,
  delivery status, assigned employee.
- **Customer Invoices** — invoice number, date, customer, related order, status
  and View/Download. **Reference information only: the entity carries no money
  columns at all**, exactly as the spec asks.
- **Delivery Management** — connected to Logistics: address, products, quantity,
  assigned officer, delivery date and status.
- **Returns** — return no, customer, order, product, quantity, reason, date,
  condition, return status, replacement status.
- **Customer Communication** — emails, calls, follow-ups, complaints, notes,
  reminders and the history.
- **Customer Reports** — all ten reports in one page.

New backend: `CustomerOrder(+Line)`, `CustomerInvoice`, `ProductReturn`,
`CustomerCommunication`, 8 enums, 4 repositories, 8 DTOs, `AdminCustomerService`
and `AdminCustomerController` (`/api/admin/customers`). `Client` gained
customerCode, contactPerson, billing/delivery address, taxVatNo, notes,
customerType (KEY/REGULAR), assignedOfficer and lastOrderDate.

## 9. Procurement — quotation printing and the rest

From `Procument update details.txt`, built against your two photographed
quotations:

- **Print format reproduced exactly** — MICRON letterhead with the address,
  hot line and underlined email/web; customer block with `Our Ref` opposite;
  the letter date as "31st July 2026"; the three bold underlined subject lines
  including `Closing on 5th of August 2026 at 10.00 A.M.`; the bordered
  `No / Descripion / Qty / Unit Price (Rs.) / Total Price (Rs.)` table with the
  multi-line item description, the bold page-yield line and the product image
  inside the cell; Sub Total / VAT (18%) / Total Price; the VAT number; the bold
  italic currency-appreciation note; Terms & Conditions; and page 2 with the
  signatory block. `window.print()` with proper `@page` A4 rules.
- **Our Ref auto-generates** as `MTH/YY/MM/DD-NN` (`MT/...` when the entity is
  MT) with a per-day sequence — the MT/MTH dropdown the spec asks for.
- **Images when entering a quotation** — per line, uploaded through the browser
  and stored as base64 (`LONGTEXT`), with a thumbnail and remove.
- **Quotation status** — DRAFT / SENT / PENDING / WON / LOST / CANCELLED, shown
  as a badge and changeable from the list.
- **Dashboard** — pending quotations, this month, won, lost, plus the pending
  list with a Print action; and a **read-only Stock section** at
  `/procurement/stock` showing stock details and stock history.
- **Add customers** from the quotation screen; Email & Post now reaches both
  quotation and tender.
- Money maths corrected to match the document: line total excludes VAT, VAT is
  applied once at the bottom (4 × 15,500 = 62,000 → 11,160 → 73,160).

## 10. User activity (audit trail)

New `AuditLog` table plus an `AuditFilter` that records **every** state-changing
request (POST/PUT/PATCH/DELETE) with the user, role, department, module, path,
HTTP status, IP and timestamp — so "what was updated by users" is captured
without each service having to remember. `AuthService` records every login and
**failed** login separately. Viewer at `/admin/audit` for Admin and System
Admin, and at `/it-admin/audit` scoped to the IT department only.

## 11. IT Admin section

New `IT_ADMIN` role, assignable when creating users, with its own portal at
`/it-admin`: dashboard, IT jobs (create, assign, edit, delete, search by
employee or customer), items in repair and repair history, IT user activity,
leaves and profile. SecurityConfig gives it exactly that slice of
`/api/admin/**` — jobs, audit and repair items, plus read access to the
dashboard, employees and customer lookups — and nothing more.

## 12. IT portal additions

- **Returns** — master/detail with search: the customer, the reason, condition,
  quantity, serial, statuses, and the **repair history** for that unit (matched
  on serial, falling back to the related job number).
- **Emergency Jobs** — the same fields an admin-created job carries; the server
  flags it as an emergency and assigns it to whoever logged it.
- **Send to Logistics** — request a delivery officer to move a product for
  warranty, plus the list of requests already sent and their status.

## 13. Admin: jobs by department, Stocks, suppliers

- Jobs split into **Jobs — IT Department** and **Jobs — Logistic Department**,
  the latter a new page to create, search, edit, delete and **assign** delivery
  jobs (assigning is what puts one in the officer's My Jobs queue).
- **Items renamed to Stocks**, with a new **Repair Items / Repair Items History**
  page, each with its own search.
- **Supplier Analytics** — which suppliers supplied the most, monthly and
  annually.

## Database

`micron-erp-full-schema.sql` regenerated: **50 tables for 50 entities**
(verified 1:1 by script, field-level parity checked too), 49 named foreign keys,
nine roles including IT_ADMIN, six demo logins. Imported into a real MariaDB
10.11 from empty and then re-imported to prove it is re-runnable; all six BCrypt
hashes verified with `bcrypt.checkpw`.

`ITAdmin01` / `itadmin123` is the new IT Admin login.

## Verification for this update

- Frontend `tsc -b` clean; production `vite build` clean (275 modules, one CSS
  bundle).
- Backend: **235 Java files compile with 0 errors** under the stub + Lombok
  harness.
- **All 182 unique frontend API calls resolve** against the 233 backend
  mappings — checked by script, zero unmatched.
- SQL imported and re-imported against a live MariaDB.

Still worth doing on your machine: run `mvn spring-boot:run` once. The harness
cannot verify Spring bean wiring, JPQL inside `@Query` strings, or whether a
derived query name maps to a real entity property.

---

# Third update — the six `.txt` specs in this upload

The requirement files read for this round, and where each one landed:

| Requirement file | Built as |
|---|---|
| `frontend/src/pages/accounts/Account section.txt` | the new **Accounts** portal |
| `frontend/src/pages/admin/Admin new.txt` | the Admin changes, §15 below |
| `frontend/src/pages/it/Return section.txt` | IT > Returns |
| `frontend/src/pages/itadmin/Return section.txt` | IT Admin > Returns & Repairs |
| `frontend/src/pages/logistics/logistics return section.txt` | Logistics > Returns |
| `frontend/src/pages/procrument/Procument update details.txt` | already built in the second update |

Nothing was redesigned. No CSS file was added, no existing class was renamed,
and the side panel is untouched — the only style change is a new numbered
section appended to the single `app.css`.

## 14. Accounts section (new portal)

Login **`Acc01` / `acc123`**, role `ACCOUNTS_OFFICER`, portal at `/accounts`.
The spec asks for stock visibility, exports, search, a details pop-up, leave
and profile — and nothing else, so the section is **read-only by design**:
`AccountsService` exposes no write endpoint at all and stock can still only
move through the Store module.

- **Stock** (`/accounts`) — every item's quantity per store, with cost price,
  selling price and stock value (quantity × cost), low-stock flagged against
  the reorder level. Filters for item search, store, date range and a
  quantity range, plus a low-stock-only tick; **Export CSV** respects whatever
  is filtered.
- **Details pop-up** — click a row for the full item card plus that item's
  **stock movement history**, newest first.
- **My Leaves** (`/accounts/leaves`) and **My Profile** (`/accounts/profile`) —
  the same shared pages every other portal uses, not copies.

New: `AccountsService`, `AccountsController` (`/api/accounts/**`),
`AccountsStockRow`, `AccountsStockPage`, `AccountsLayout`.

## 15. Returns and repairs (IT · IT Admin · Logistics)

All three `Return section.txt` files describe the same register seen from three
desks, so there is **one** screen — `pages/common/ReturnsWorkspace.tsx` — and
three thin wrappers that switch the permissions on. Behaviour matches each file
line by line:

- **Add return items** with the details the spec lists (customer, product,
  brand, model, item code, reason, condition, quantity).
- **The serial box works as described**: type a serial, press Enter, it joins a
  numbered 1, 2, 3 list; on submit **each serial becomes its own product row in
  the database**, quantity 1, the rows sharing one batch number
  (`RB-yyMMddHHmmss`) so a batch can still be seen together. Pasting a list
  splits it, duplicates are rejected, and the count is capped at the quantity
  entered.
- **The repair flow**: *Repair Pending* → **Start Repair** → *In Progress* with
  **Save as Draft** → **Complete Repair**. Completing requires a diagnosis, and
  records who completed it and when. A row can only be deleted while pending.
- **CSV export and search on all three tabs**, as each file asks.
- **IT Admin can assign** a returned unit to an IT-department technician —
  the one line only the IT Admin file has.
- **Logistics can see and add but not edit or delete.** This is enforced in the
  backend (`ReturnWorkflowService.denyLogistics`), not just hidden in the UI.

New: `RepairStage`, `ReturnSource`, `ReturnWorkflowService`,
`ReturnWorkflowController` (`/api/returns/**`), `ReturnsWorkspace` and the three
wrapper pages. `ProductReturn` gained the workflow columns and its customer link
became optional, because a unit off the van does not always have a customer
record yet.

## 16. Admin changes (`Admin new.txt`)

- **IT Jobs** — contact person auto-fills from the customer, a contact number
  field, **job level** High/Medium/Low, the serial field moved **before**
  product type, and the serial **autocompletes from units the store has issued
  out** and auto-fills brand, model, product type, invoice and warranty.
  Completed / pending / in-progress filter, search bar and CSV.
- **Logistics Jobs** — status filter and CSV, the delivery officer **locked**
  once assigned, customer autocomplete from the customer database, expected
  delivery date, priority, edit and delete.
- **Clients renamed Customers** — company shown first, priority Low/Medium/High,
  client type off the form, filters by name / company / city, search bar, CSV.
- **Suppliers** — warranty removed, **VAT number** and **BR number** added,
  separate **store address** and **office address**, filter and CSV.
- **Supplier Analytics** — suppliers this month, the "delivered at once" wording
  gone, a small inline bar graph, search, filter and CSV.
- **Customer Analytics** (`/admin/customers/analytics`) — this month's products,
  fast-moving and lowest-moving items, top customers with a graph, and the
  high/low customer-interaction split (split on the average, so it stays
  meaningful at any volume).
- **Stocks** — repair history removed from the page, products added with the
  quantity and **a serial for every unit**, filters by product, quantity and
  serial, CSV.
- **Repair Items / Returns** — the spare-parts request removed as asked, filters
  and exports added, **double-click a row for the details pop-up**.
- **User Activity** — CSV, a create/update/delete filter, double-click for
  details.
- **Leaves** — remaining leaves per employee against the real entitlements
  (**casual 7 · medical 7 · maternity 84 · parents 3**), with short leave and
  half days deducted as fractions; CSV and filters, including a CSV filtered by
  short leave / half day / other.
- **Customer Management** — add, edit and delete customers with CSV; a
  previous-months / this-month selector with a CSV per month; warranty shown
  below; top items; an interactive high/low customer insight; and the customer
  order carrying **order no, quotation no, expected delivery date, warranty and
  the assigned job** (IT / Logistics / Procurement) as real columns — see
  `docs/NOTES-customer-orders.md`.
- **Logistic management** — returns can be added, and returns are approved in
  the Admin section.
- **Communication** — pick an existing customer, or tick the box to enter a new
  one inline.

## 17. Shared pieces, so the sections behave the same way

Three small primitives were added once and reused instead of being written
per screen:

- `lib/csv.ts` — one `exportCsv()` used by **18** pages. UTF-8 BOM so Excel
  opens Sinhala and Tamil text correctly, proper quoting, and a guard against
  formula injection in exported cells.
- `components/DetailsModal.tsx` — the "see all details as a pop-up window" and
  "double-click and see details" window, used by **12** pages, built on the
  existing `.modal-*` classes.
- `components/SerialListInput.tsx` — the Enter-to-add serial list.

## Database

Two files, both tested against a live MariaDB 10.11:

- **`micron-erp-full-schema.sql`** — a clean install. Creates `micron_erp`,
  50 tables, and now includes every column this update adds plus the `Acc01`
  Accounts login.
- **`micron-erp-update.sql`** — run this if you already have data. It only adds
  what is missing: guarded by `erp_add_col` / `erp_add_index` /
  `erp_drop_notnull` helper procedures, so **running it twice changes nothing**
  and running it on an already-current database changes nothing either. It ends
  with a VERIFY block that prints `OK` for each change.

Use one or the other, not both.

What the update adds: the `product_return` repair-workflow columns and a
nullable `customer_id`; `support_job.priority` and `contact_no`;
`delivery_job.customer_id`, `expected_delivery_date`, `priority` and
`officer_locked`; `customer.priority`; `supplier.vat_no`, `br_no`,
`store_address` and `office_address`; `customer_order.quotation_no`,
`expected_delivery_date`, `warranty` and `assigned_job`;
`customer_order_line.warranty`; and the `ACCOUNTS_OFFICER` role with the
`Acc01` login.

Existing rows are back-filled where a blank would be wrong — in particular a
legacy return's repair stage is derived from its old status (`COMPLETED` →
Completed, `INSPECTING` → In Progress, everything else → Repair Pending) so
finished repairs do not reappear on the pending bench.

## Verification for this update

- Backend: **253 Java files compile with 0 errors** under the stub + delombok
  harness (328 files including the stubs).
- Frontend: `tsc --noEmit` clean; production `vite build` clean — **one** CSS
  bundle, 59 kB. The delivered zip was extracted to an empty folder and built
  from scratch with nothing but `npm install` — clean.
- **All 193 unique frontend API calls resolve** against the 256 backend request
  mappings, checked by script (nine template-literal cases hand-verified).
- SQL, executed against a real MariaDB 10.11:
  1. clean install of the full schema → 50 tables, all new columns and indexes
     present;
  2. the update script run on that fresh database → **no-op**, every VERIFY line
     `OK`;
  3. the update script run on a copy of your *previous* schema, seeded with
     legacy orders and returns → all columns added, legacy data untouched, new
     fields blank;
  4. the same script run a **second** time → nothing added, still all `OK`;
  5. the legacy return back-fill checked row by row, giving the correct
     Completed / In Progress / Repair Pending split;
  6. **column-by-column diff of the migrated database against a clean install →
     identical.**

Still worth doing on your machine: `mvn spring-boot:run` once. The harness
cannot check Spring bean wiring, JPQL inside `@Query` strings, or whether a
derived query name resolves to a real entity property.

## Logins

| Username | Password | Role | Section |
|---|---|---|---|
| `admin` | `admin123` | SYSTEM_ADMIN | System Admin — also reaches the Admin screens |
| `ITAdmin01` | `itadmin123` | IT_ADMIN | IT Admin |
| `Test01` | `test123` | IT_OFFICER | IT |
| `Proc01` | `proc123` | PROCUREMENT_OFFICER | Procurement |
| `Logi01` | `logi123` | LOGISTICS_OFFICER | Logistics |
| `Store01` | `store123` | STORE_OFFICER | Store |
| `Acc01` | `acc123` | ACCOUNTS_OFFICER | Accounts (new) |

**CHANGE THESE BEFORE GOING LIVE.** Note also that
`app.seed.reset-default-passwords` re-hashes these back to the defaults on every
startup — set it to `false` once you have changed them.
