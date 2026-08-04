=====================================================================
 PHASE 1 — FOUNDATION  (Roles, Departments, Users, Clients, Suppliers)
=====================================================================

WHAT CHANGED (backend only; upgrades the running system in place)

New tables (auto-created by Hibernate on startup):
  departments        6 seeded automatically
  roles              NOT seeded — you create them manually (decision #4)
  client_contacts    multiple contacts per client

Upgraded tables (columns added; existing data preserved):
  app_user     -> now has role_id  (was the old ADMIN/EMPLOYEE enum)
  employee     -> now has department_id
  customer     -> new columns: mobile, address, city, client_type, status
                  (the table is still named `customer`; the entity is Client,
                   so all existing support_job.customer_id links keep working)
  supplier     -> new columns: supplier_code, warranty_contact_person,
                  warranty_contact_no

ROLES ARE NOT SEEDED
  The seeder creates departments only. Create your roles yourself, e.g.:
    SYSTEM_ADMIN, ADMIN, IT_OFFICER, SALES_OFFICER, ACCOUNTS_OFFICER,
    PROCUREMENT_OFFICER, LOGISTICS_OFFICER
  Once SYSTEM_ADMIN and IT_OFFICER exist, on the next startup the seeder
  auto-links:  admin -> SYSTEM_ADMIN   and   Test01 -> IT_OFFICER (IT dept).

DEPARTMENTS SEEDED
  IT, Sales, Accounts, Procurement, Logistics, Administration

=====================================================================
 FIRST-RUN STEPS
=====================================================================
1. Replace your micron-backend folder with this one. Keep the same
   application.properties (still points at micron_erp).
2. Start the app. Watch the console:
     [seeder] created department IT ... (x6)
     [seeder] updated user 'admin'
   Departments and the upgraded columns are created automatically.
3. Log in as admin / admin123  (admin still works; password re-ensured).
   NOTE: until you create the SYSTEM_ADMIN role, admin has no role, so
   role-restricted endpoints (/api/sysadmin, /api/admin) will return 403.
   That's expected — do step 4 first.
4. Create your roles. Two ways:

   EASIEST (SQL, one time, in phpMyAdmin -> micron_erp -> SQL tab):
     INSERT INTO roles (role_name, description, status) VALUES
      ('SYSTEM_ADMIN','Full system control','Active'),
      ('ADMIN','Administration','Active'),
      ('IT_OFFICER','IT department','Active'),
      ('SALES_OFFICER','Sales department','Active'),
      ('ACCOUNTS_OFFICER','Accounts department','Active'),
      ('PROCUREMENT_OFFICER','Procurement department','Active'),
      ('LOGISTICS_OFFICER','Logistics department','Active');

   OR via API once SYSTEM_ADMIN exists (chicken-and-egg: use SQL for the
   first SYSTEM_ADMIN role, then the rest can be added in the UI later).

5. RESTART the app once. Now the seeder links:
     admin  -> SYSTEM_ADMIN
     Test01 -> IT_OFFICER (and Test Abc employee -> IT department)
   Console shows: [seeder] linked 'admin' to role SYSTEM_ADMIN

6. Log in again as admin -> the JWT now carries SYSTEM_ADMIN and all
   admin/sysadmin endpoints work.

=====================================================================
 NEW ENDPOINTS  (System Admin — requires SYSTEM_ADMIN role)
=====================================================================
  /api/sysadmin/departments      GET POST · PUT/{id} · DELETE/{id}
  /api/sysadmin/roles            GET POST · PUT/{id} · DELETE/{id}
  /api/sysadmin/users            GET POST · PUT/{id} · DELETE/{id}
  /api/sysadmin/clients/{id}/contacts   GET POST
  /api/sysadmin/contacts/{id}    PUT · DELETE

Login response now returns: token, role, department, employeeId,
fullName, designation.

Employees (existing /api/admin/employees) now accept departmentId and a
role NAME (must already exist) when creating a login.

=====================================================================
 SECURITY MATRIX (Phase 1)
=====================================================================
  /api/sysadmin/**  -> SYSTEM_ADMIN
  /api/admin/**     -> SYSTEM_ADMIN, ADMIN
  /api/cm/**        -> SYSTEM_ADMIN, ADMIN, IT_OFFICER
  everything else   -> any logged-in user
Sales/Accounts/Procurement/Logistics roles can log in now; their module
access arrives with Phases 2–5.

=====================================================================
 QUICK TEST CHECKLIST
=====================================================================
[ ] App starts, 6 departments seeded, no errors
[ ] Existing jobs (JOB-0001/0002) still load (customer_id preserved)
[ ] After creating roles + restart, admin login returns role SYSTEM_ADMIN
[ ] GET /api/sysadmin/roles lists your roles
[ ] POST /api/sysadmin/departments creates a department
[ ] Test01 login returns role IT_OFFICER, department IT
