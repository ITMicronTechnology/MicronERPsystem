package com.micron.backend.config;

import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.math.BigDecimal;

/**
 * Phase 1 seeder.
 *
 * Per project decisions:
 *  - Seeds the 6 DEPARTMENTS automatically.
 *  - Does NOT seed ROLES — the admin creates roles manually. Role assignment
 *    below is therefore conditional: a user is linked to a role ONLY if that
 *    role already exists in the roles table. This means the seeder never fails
 *    when roles are missing, and once you create SYSTEM_ADMIN / IT_OFFICER the
 *    assignments take effect on the next startup.
 *  - Ensures the default 'admin' login exists and (if the SYSTEM_ADMIN role
 *    exists) links it. Existing 'Test01' user is linked to IT_OFFICER when that
 *    role exists, and placed in the IT department.
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final EmployeeRepository employeeRepo;
    private final ClientRepository clientRepo;
    private final SupportJobRepository jobRepo;
    private final IntakeRecordRepository intakeRepo;
    private final RoleRepository roleRepo;
    private final DepartmentRepository departmentRepo;
    private final WarehouseRepository warehouseRepo;
    private final ItemRepository itemRepo;
    private final StockRepository stockRepo;
    private final StockTransactionRepository txnRepo;
    private final PasswordEncoder encoder;

    @Value("${app.seed.reset-default-passwords:true}")
    private boolean resetDefaultPasswords;

    @Override
    public void run(String... args) {
        /* ---- Departments (seeded) ---- */
        Department it = ensureDept("IT", "Information technology, service & repairs");
        ensureDept("Sales", "Sales & client relations");
        ensureDept("Accounts", "Accounts & finance");
        ensureDept("Procurement", "Purchasing & supplier relations");
        ensureDept("Logistics", "Delivery, collection & stores");
        ensureDept("Administration", "Company administration");

        /* ---- Roles (seeded — all seven, created on first boot) ---- */
        ensureRole(RoleName.SYSTEM_ADMIN,        "Full system access incl. sysadmin console");
        ensureRole(RoleName.ADMIN,               "Full admin-portal access");
        ensureRole(RoleName.IT_OFFICER,          "Service desk, repairs & CM");
        ensureRole(RoleName.SALES_OFFICER,       "Quotations, orders & invoicing");
        ensureRole(RoleName.ACCOUNTS_OFFICER,    "Invoices & payments");
        ensureRole(RoleName.PROCUREMENT_OFFICER, "Purchase orders & goods receiving");
        ensureRole(RoleName.LOGISTICS_OFFICER,   "Stores, stock & deliveries");
        Role systemAdmin = roleRepo.findByRoleNameIgnoreCase(RoleName.SYSTEM_ADMIN).orElse(null);
        Role itOfficer   = roleRepo.findByRoleNameIgnoreCase(RoleName.IT_OFFICER).orElse(null);

        /* ---- Default admin login (password always ensured) ---- */
        ensureUser("admin", "admin123", systemAdmin, null, false);

        /* ---- Store keeper demo login (LOGISTICS_OFFICER) ---- */
        Role logisticsRole = roleRepo.findByRoleNameIgnoreCase(RoleName.LOGISTICS_OFFICER).orElse(null);
        ensureUser("Store01", "store123", logisticsRole, null, false);

        /* ---- Test01 (IT officer) — created with an employee record if missing ---- */
        if (userRepo.findByUsername("Test01").isEmpty()) {
            Employee testEmp = employeeRepo.save(Employee.builder()
                    .firstName("Test").lastName("Abc")
                    .designation("IT Officer").department(it)
                    .joinedDate(LocalDate.now()).build());
            ensureUser("Test01", "test123", itOfficer, testEmp, false);
        }
        userRepo.findByUsername("Test01").ifPresent(u -> {
            boolean changed = false;
            if (itOfficer != null && u.getRole() == null) { u.setRole(itOfficer); changed = true; }
            if (u.getEmployee() != null && u.getEmployee().getDepartment() == null) {
                u.getEmployee().setDepartment(it);
                employeeRepo.save(u.getEmployee());
            }
            if (changed) {
                userRepo.save(u);
                System.out.println("[seeder] linked 'Test01' to role IT_OFFICER");
            }
        });

        /* ---- Backfill: any admin user missing a role gets SYSTEM_ADMIN once it exists ---- */
        if (systemAdmin != null) {
            userRepo.findByUsername("admin").ifPresent(u -> {
                if (u.getRole() == null) {
                    u.setRole(systemAdmin);
                    userRepo.save(u);
                    System.out.println("[seeder] linked 'admin' to role SYSTEM_ADMIN");
                }
            });
        }

        seedSampleData(it);
        seedPhase2Inventory();
    }

    private Department ensureDept(String name, String desc) {
        return departmentRepo.findByDepartmentNameIgnoreCase(name)
                .orElseGet(() -> {
                    System.out.println("[seeder] created department " + name);
                    return departmentRepo.save(Department.builder()
                            .departmentName(name).description(desc).build());
                });
    }

    private void ensureRole(String roleName, String desc) {
        if (roleRepo.findByRoleNameIgnoreCase(roleName).isEmpty()) {
            roleRepo.save(Role.builder().roleName(roleName).description(desc).status("Active").build());
            System.out.println("[seeder] created role " + roleName);
        }
    }

    /** Idempotent warehouse seed used for the Store > Stock branch dropdown. */
    private Warehouse ensureWarehouse(String name, String desc) {
        return warehouseRepo.findByWarehouseNameIgnoreCase(name)
                .orElseGet(() -> {
                    System.out.println("[seeder] created warehouse " + name);
                    return warehouseRepo.save(Warehouse.builder()
                            .warehouseName(name).location(name).description(desc).build());
                });
    }

    /**
     * @param linkRoleIfPresent role to attach (may be null → left unassigned)
     * @param onlyIfMissing     when true, never overwrite an existing password
     */
    private void ensureUser(String username, String rawPassword, Role linkRoleIfPresent,
                            Employee employee, boolean onlyIfMissing) {
        User user = userRepo.findByUsername(username).orElse(null);
        if (user == null) {
            userRepo.save(User.builder()
                    .username(username)
                    .password(encoder.encode(rawPassword))
                    .role(linkRoleIfPresent)
                    .employee(employee)
                    .build());
            System.out.println("[seeder] created user '" + username + "'");
        } else {
            boolean changed = false;
            if (resetDefaultPasswords && !onlyIfMissing) {
                user.setPassword(encoder.encode(rawPassword));
                changed = true;
            }
            if (linkRoleIfPresent != null && user.getRole() == null) {
                user.setRole(linkRoleIfPresent);
                changed = true;
            }
            if (user.getEmployee() == null && employee != null) {
                user.setEmployee(employee);
                changed = true;
            }
            if (changed) {
                userRepo.save(user);
                System.out.println("[seeder] updated user '" + username + "'");
            }
        }
    }

    private void seedSampleData(Department it) {
        if (jobRepo.count() > 0) return;
        Client c1 = clientRepo.save(Client.builder()
                .customerName("Nimal Silva").company("ABC Traders")
                .contactNo("0779876543").email("nimal@abctraders.lk")
                .city("Colombo").clientType("Corporate").build());
        Client c2 = clientRepo.save(Client.builder()
                .customerName("Sanduni Fernando").company("Lanka Foods")
                .contactNo("0765554443").email("sanduni@lankafoods.lk")
                .city("Gampaha").clientType("Corporate").build());
        jobRepo.save(SupportJob.builder()
                .jobNo("JOB-0001").client(c1).contactPerson("Nimal Silva")
                .reportedIssue("Laptop not booting after Windows update")
                .productType("Laptop").productName("Dell Latitude 5540")
                .serial("SN-00123").invoice("INV-2091")
                .supportType(SupportType.PHYSICAL).build());
        jobRepo.save(SupportJob.builder()
                .jobNo("JOB-0002").client(c2).contactPerson("Sanduni Fernando")
                .reportedIssue("POS printer offline")
                .productType("Printer").productName("Epson TM-T82")
                .serial("SN-00287").invoice("INV-2102")
                .supportType(SupportType.REMOTE).build());
    }

    /* ==================== Phase 2: inventory bootstrap ==================== */

    /**
     * - Ensures a default "Main Store" warehouse exists.
     * - Backfills itemCode (ITM-0001...) for items created before Phase 2.
     * - One-time migration: legacy Item.quantity values become proper Stock
     *   rows in Main Store, each recorded as an OPENING transaction, so the
     *   audit trail starts clean. Runs only while stock_transactions is empty.
     */
    private void seedPhase2Inventory() {
        Warehouse main = warehouseRepo.findByWarehouseNameIgnoreCase("Main Store")
                .orElseGet(() -> {
                    System.out.println("[seeder] created warehouse Main Store");
                    return warehouseRepo.save(Warehouse.builder()
                            .warehouseName("Main Store")
                            .location("Head office")
                            .description("Default warehouse created by Phase 2")
                            .build());
                });

        /* Branch warehouses used by the Store > Stock warehouse dropdown.
         * Added alongside "Main Store" rather than replacing it, so existing
         * stock rows and transactions keep the warehouse they already point to. */
        ensureWarehouse("Maharagama", "Maharagama branch stores");
        ensureWarehouse("Seeduwa", "Seeduwa branch stores");
        ensureWarehouse("Head Office", "Head office stores");

        long code = 1;
        for (Item item : itemRepo.findAll()) {
            if (item.getItemCode() == null || item.getItemCode().isBlank()) {
                String c;
                do { c = String.format("ITM-%04d", code++); }
                while (itemRepo.existsByItemCodeIgnoreCase(c));
                item.setItemCode(c);
                itemRepo.save(item);
            }
        }

        if (txnRepo.count() == 0 && stockRepo.count() == 0) {
            long migrated = 0;
            long t = 1;
            for (Item item : itemRepo.findAll()) {
                int qty = item.getQuantity() == null ? 0 : item.getQuantity();
                if (qty <= 0) continue;
                Stock stock = Stock.builder().item(item).warehouse(main).quantity(qty).build();
                stockRepo.save(stock);
                String no;
                do { no = String.format("STK-%05d", t++); } while (txnRepo.existsByTxnNo(no));
                txnRepo.save(StockTransaction.builder()
                        .txnNo(no).item(item).warehouse(main)
                        .txnType(TxnType.OPENING).quantity(qty).balanceAfter(qty)
                        .reference("Phase 2 opening balance")
                        .remarks("Migrated from legacy item quantity")
                        .performedBy("seeder")
                        .build());
                migrated++;
            }
            if (migrated > 0)
                System.out.println("[seeder] migrated opening stock for " + migrated + " item(s) into Main Store");
        }
    }

    /* ==================== Phase 5: unified service-ticket migration ==================== */
    /** Fold the CM accessory checkboxes into a single human-readable summary. */
    private String summariseAccessories(IntakeRecord r) {
        java.util.List<String> got = new java.util.ArrayList<>();
        if (Boolean.TRUE.equals(r.getAccPower()))   got.add("Power cable");
        if (Boolean.TRUE.equals(r.getAccUsb()))     got.add("USB");
        if (Boolean.TRUE.equals(r.getAccNetwork())) got.add("Network cable");
        if (Boolean.TRUE.equals(r.getAccDriver()))  got.add("Driver/CD");
        if (Boolean.TRUE.equals(r.getAccTray()))    got.add("Tray");
        if (Boolean.TRUE.equals(r.getAccOther()))   got.add("Other");
        return got.isEmpty() ? null : String.join(", ", got);
    }

}
