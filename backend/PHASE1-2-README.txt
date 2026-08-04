=====================================================================
 MICRON ERP — PHASE 1 & 2 PACKAGE (standalone)
 Phase 1: foundation & access · Phase 2: catalog & inventory
=====================================================================
This is the system scoped to phases 1 and 2 only, carved from the
final build — so it includes EVERY later correction:
  * seeder creates all 7 roles + links users automatically
  * logins: admin / admin123 (SYSTEM_ADMIN), Test01 / test123 (IT_OFFICER)
  * password reset flag (app.seed.reset-default-passwords=true)
  * datasource -> micron_erp; NO explicit hibernate.dialect (auto-detect,
    avoids the MariaDB "alter table if exists" DDL bug)
  * red/black/gray theme, collapsible sidebar groups, sidebar scroll fix,
    the InvStockPage </Fragment> fix, port 8080

WHAT'S IN
  Backend (118 java files):
    auth/JWT, system admin (users/roles/departments), clients+contacts,
    employees, suppliers, the legacy CM & support-job modules, and the
    full Phase 2 inventory: categories, brands, product types, items,
    warehouses, stock, serialized units, and the stock-transaction
    engine (goods in / out / adjust / transfer).
  Frontend (43 ts/tsx files):
    login, employee portal, admin console with MAIN / CUSTOMER
    MANAGEMENT / INVENTORY / SYSTEM ADMIN groups only.
  Database:
    micron-erp-phase1-2-schema.sql — 30 tables, 26 FKs, role/department
    seeds. The backend also creates all of it automatically on boot.

WHAT'S DELIBERATELY ABSENT (phases 3-7)
  Procurement, sales, service & warranty claims, returns, audit log,
  reports, tenders/bonds/commissions — no entities, no endpoints, no
  pages, no nav entries, no security rules. 93 backend files and 5 page
  groups removed; swept afterwards: zero dangling imports, all braces
  balanced, every remaining frontend API call has a matching endpoint.

NOTES
  * Runs against your existing micron_erp safely: extra tables from
    later phases are simply ignored (ddl-auto=update never drops).
  * The Phase 5 service migration was removed with the service module,
    so legacy support_job / cm_intake data stays untouched and visible
    through the legacy CM screens, exactly as it was in the phase 2 era.
  * The full 7-phase system remains available as micron-backend-final /
    micron-frontend-final from the previous message.

QUICK TEST
  [ ] Boot backend -> "Started BackendApplication", tables created.
  [ ] Login admin / admin123 -> admin console shows exactly 4 nav groups.
  [ ] Inventory -> Items: create an item; Stock Movements -> goods IN;
      Serial Lookup finds the serials; Movement Log shows the txn.
  [ ] Sys Admin -> Users: create an officer with a role + department.
