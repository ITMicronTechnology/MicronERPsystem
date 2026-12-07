import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
<<<<<<< HEAD
import LoginPage from './pages/LoginPage';

/* ---------- layouts, one per section ---------- */
import PortalLayout from './layout/PortalLayout';
import AdminLayout from './layout/AdminLayout';
import CommercialLayout from './layout/CommercialLayout';
import LogisticsLayout from './layout/LogisticsLayout';
import ItAdminLayout from './layout/ItAdminLayout';
import StoreLayout from './layout/StoreLayout';
import AccountsLayout from './layout/AccountsLayout';

/* ---------- shared by every section ---------- */
import ProfilePage from './pages/common/ProfilePage';
import MessagesPage from './pages/common/MessagesPage';
import AdminAccountsJobsPage from './pages/admin/AdminAccountsJobsPage';
import AccountsMyJobsPage from './pages/accounts/AccountsMyJobsPage';
import DeliveryRequestsPage from './pages/accounts/DeliveryRequestsPage';
import AccountsDashboardPage from './pages/accounts/AccountsDashboardPage';
import LeavesPage from './pages/common/LeavesPage';
import AuditPage from './pages/common/AuditPage';

/* ---------- IT / employee portal ---------- */
=======
import PortalLayout from './layout/PortalLayout';
import AdminLayout from './layout/AdminLayout';
import LoginPage from './pages/LoginPage';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import DashboardPage from './pages/it/DashboardPage';
import JobPortalPage from './pages/it/JobPortalPage';
import MyJobsPage from './pages/it/MyJobsPage';
import ProductPage from './pages/it/ProductPage';
import LogWorksPage from './pages/it/LogWorksPage';
<<<<<<< HEAD
import EmployeeRequestsPage from './pages/it/EmployeeRequestsPage';
import ReturnsPage from './pages/it/ReturnsPage';
import EmergencyJobPage from './pages/it/EmergencyJobPage';
import LogisticsRequestPage from './pages/it/LogisticsRequestPage';

/* ---------- Admin ---------- */
=======
import ProfilePage from './pages/it/ProfilePage';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminEmployeesPage from './pages/admin/AdminEmployeesPage';
import AdminClientsPage from './pages/admin/AdminClientsPage';
import AdminSuppliersPage from './pages/admin/AdminSuppliersPage';
<<<<<<< HEAD
import AdminLeavesPage from './pages/admin/AdminLeavesPage';
import AdminDeliveryJobsPage from './pages/admin/AdminDeliveryJobsPage';
import AdminRepairItemsPage from './pages/admin/AdminRepairItemsPage';
import AdminSupplierStatsPage from './pages/admin/AdminSupplierStatsPage';

/* ---------- Customer Management ---------- */
import CustomerDashboardPage from './pages/customers/CustomerDashboardPage';
import CustomerListPage from './pages/customers/CustomerListPage';
import CustomerProfilePage from './pages/customers/CustomerProfilePage';
import CustomerOrdersPage from './pages/customers/CustomerOrdersPage';
import CustomerInvoicesPage from './pages/customers/CustomerInvoicesPage';
import CustomerDeliveriesPage from './pages/customers/CustomerDeliveriesPage';
import CustomerReturnsPage from './pages/customers/CustomerReturnsPage';
import CustomerCommunicationPage from './pages/customers/CustomerCommunicationPage';
import CustomerReportsPage from './pages/customers/CustomerReportsPage';
import CustomerAnalyticsPage from './pages/customers/CustomerAnalyticsPage';

/* ---------- IT Admin ---------- */
import ItAdminDashboardPage from './pages/itadmin/ItAdminDashboardPage';
import ItAdminJobsPage from './pages/itadmin/ItAdminJobsPage';
import ItAdminReturnsPage from './pages/itadmin/ItAdminReturnsPage';

/* ---------- Customer Management ---------- */
import CmIntakesPage from './pages/cm/forms/CmIntakesPage';
import CmDiagnosesPage from './pages/cm/forms/CmDiagnosesPage';
import CmDeliveriesPage from './pages/cm/forms/CmDeliveriesPage';
import CmInstallationsPage from './pages/cm/forms/CmInstallationsPage';

/* ---------- System Admin console ---------- */
import SysDepartmentsPage from './pages/systemadmin/SysDepartmentsPage';
import SysRolesPage from './pages/systemadmin/SysRolesPage';
import SysUsersPage from './pages/systemadmin/SysUsersPage';

/* ---------- Inventory ---------- */
import InvOverviewPage from './pages/inv/InvOverviewPage';
import InvCatalogPage from './pages/inv/InvCatalogPage';
=======
import CmOverviewPage from './pages/cm/CmOverviewPage';
import CmIntakesPage from './pages/cm/CmIntakesPage';
import CmDiagnosesPage from './pages/cm/CmDiagnosesPage';
import CmDeliveriesPage from './pages/cm/CmDeliveriesPage';
import CmInstallationsPage from './pages/cm/CmInstallationsPage';
import SysDepartmentsPage from './pages/sysadmin/SysDepartmentsPage';
import SysRolesPage from './pages/sysadmin/SysRolesPage';
import SysUsersPage from './pages/sysadmin/SysUsersPage';
import InvOverviewPage from './pages/inv/InvOverviewPage';
import InvCategoriesPage from './pages/inv/InvCategoriesPage';
import InvBrandsPage from './pages/inv/InvBrandsPage';
import InvTypesPage from './pages/inv/InvTypesPage';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import InvItemsPage from './pages/inv/InvItemsPage';
import InvWarehousesPage from './pages/inv/InvWarehousesPage';
import InvStockPage from './pages/inv/InvStockPage';
import InvMovePage from './pages/inv/InvMovePage';
import InvSerialsPage from './pages/inv/InvSerialsPage';
import InvMovementsPage from './pages/inv/InvMovementsPage';
<<<<<<< HEAD

/* ---------- Procurement ---------- */
import CommercialDashboard from './pages/procrument/CommercialDashboard';
import PromisePage from './pages/procrument/PromisePage';
import ProcurementMyJobsPage from './pages/procrument/MyJobsPage';
import AdminProcurementJobsPage from './pages/admin/AdminProcurementJobsPage';
import KeyCustomersPage from './pages/procrument/KeyCustomersPage';
import EmailPostPage from './pages/procrument/EmailPostPage';
import TendersPage from './pages/procrument/TendersPage';
import TenderReadingsPage from './pages/procrument/TenderReadingsPage';
import BondsPage from './pages/procrument/BondsPage';
import PosPage from './pages/procrument/PosPage';
import CommissionsPage from './pages/procrument/CommissionsPage';

/* ---------- Logistics ---------- */
import LogisticsDashboard from './pages/logistics/LogisticsDashboard';
import LogisticsMyJobsPage from './pages/logistics/LogisticsMyJobsPage';
import LogisticsMileagePage from './pages/logistics/LogisticsMileagePage';
import LogisticsReturnsPage from './pages/logistics/LogisticsReturnsPage';

/* ---------- Store & Inventory ---------- */
=======
// Phase 3 (Procurement) + Phase 4 (Sales) — one shared portal
import CommercialLayout from './layout/CommercialLayout';
// Phase 8 — Store & Inventory portal
import StoreLayout from './layout/StoreLayout';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import StoreDashboard from './pages/store/StoreDashboard';
import StockPage from './pages/store/StockPage';
import AddStockPage from './pages/store/Addstockpage';
import StockHistoryPage from './pages/store/Stockhistorypage';
import GoodsPage from './pages/store/GoodsPage';
import SerialsPage from './pages/store/SerialsPage';
import RequestsPage from './pages/store/RequestsPage';
import TransfersPage from './pages/store/TransfersPage';
import DeliveryAdvicePage from './pages/store/DeliveryAdvicePage';
<<<<<<< HEAD

/* ---------- Accounts ---------- */

/**
 * All routing for the six sections. Every stylesheet now lives in
 * src/styles/app.css, imported once from main.tsx — no page or layout
 * imports CSS of its own any more.
 */
=======
import CommercialDashboard from './pages/procrument/CommercialDashboard';
import PromisePage from './pages/procrument/PromisePage';
import KeyCustomersPage from './pages/procrument/KeyCustomersPage';
import EmailPostPage from './pages/procrument/EmailPostPage';
import TendersPage from './pages/procrument/TendersPage';
import TenderReadingsPage from './pages/procrument/TenderReadingsPage';
import BondsPage from './pages/procrument/BondsPage';
import PosPage from './pages/procrument/PosPage';
import CommissionsPage from './pages/procrument/CommissionsPage';
import './cm.css';
import './commercial.css';
import './store.css';
import EmployeeRequestsPage from './pages/it/Employeerequestspage ';

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
<<<<<<< HEAD

            {/* ============ IT / employee portal ============ */}
=======
            {/* Employee portal */}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <Route element={<PortalLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/jobs" element={<JobPortalPage />} />
              <Route path="/my-jobs" element={<MyJobsPage />} />
              {/* Stock (replaces the old /products link — same pages the Store portal uses) */}
              <Route path="/stock" element={<StockPage />} />
              <Route path="/stock/add" element={<AddStockPage />} />
              <Route path="/stock/history" element={<StockHistoryPage />} />
              <Route path="/log-works" element={<LogWorksPage />} />
              <Route path="/stock-requests" element={<EmployeeRequestsPage />} />
<<<<<<< HEAD
              <Route path="/returns" element={<ReturnsPage />} />
              <Route path="/emergency-job" element={<EmergencyJobPage />} />
              <Route path="/logistics-request" element={<LogisticsRequestPage />} />
              <Route path="/leaves" element={<LeavesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/messages" element={<MessagesPage />} />
            </Route>

            {/* ============ Admin & System Admin ============ */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="jobs" element={<AdminJobsPage />} />
              <Route path="delivery-jobs" element={<AdminDeliveryJobsPage />} />
              <Route path="procurement-jobs" element={<AdminProcurementJobsPage />} />
              <Route path="accounts-jobs" element={<AdminAccountsJobsPage />} />
=======
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            {/* Admin portal */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="jobs" element={<AdminJobsPage />} />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <Route path="employees" element={<AdminEmployeesPage />} />
              <Route path="clients" element={<AdminClientsPage />} />
              <Route path="suppliers" element={<AdminSuppliersPage />} />
              <Route path="items" element={<ProductPage />} />
<<<<<<< HEAD
              <Route path="repair-items" element={<AdminRepairItemsPage />} />
              <Route path="supplier-stats" element={<AdminSupplierStatsPage />} />
              <Route path="audit" element={<AuditPage />} />
              {/* Customer Management — literal children are declared before the
                  :id route so /admin/customers/orders never resolves to a profile */}
              <Route path="customers" element={<CustomerListPage />} />
              <Route path="customers/dashboard" element={<CustomerDashboardPage />} />
              <Route path="customers/orders" element={<CustomerOrdersPage />} />
              <Route path="customers/invoices" element={<CustomerInvoicesPage />} />
              <Route path="customers/deliveries" element={<CustomerDeliveriesPage />} />
              <Route path="customers/returns" element={<CustomerReturnsPage />} />
              <Route path="customers/communication" element={<CustomerCommunicationPage />} />
              <Route path="customers/reports" element={<CustomerReportsPage />} />
              <Route path="customers/analytics" element={<CustomerAnalyticsPage />} />
              <Route path="customers/:id" element={<CustomerProfilePage />} />
              {/* Leave approvals — ADMIN + SYSTEM_ADMIN only, enforced in the backend too */}
              <Route path="leaves" element={<AdminLeavesPage />} />
              {/* Customer Management department */}
=======
              {/* Customer Management department */}
              <Route path="cm" element={<CmOverviewPage />} />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <Route path="cm/intakes" element={<CmIntakesPage />} />
              <Route path="cm/diagnoses" element={<CmDiagnosesPage />} />
              <Route path="cm/deliveries" element={<CmDeliveriesPage />} />
              <Route path="cm/installations" element={<CmInstallationsPage />} />
<<<<<<< HEAD
              {/* System Admin (SYSTEM_ADMIN only — guarded in layout + backend) */}
              <Route path="sys/departments" element={<SysDepartmentsPage />} />
              <Route path="sys/roles" element={<SysRolesPage />} />
              <Route path="sys/users" element={<SysUsersPage />} />
              {/* Inventory */}
              <Route path="inv" element={<InvOverviewPage />} />
              {/* Categories, brands and product types share one page. The old
                  paths still resolve so existing links keep working. */}
              <Route path="inv/catalog" element={<InvCatalogPage />} />
              <Route path="inv/categories" element={<InvCatalogPage />} />
              <Route path="inv/brands" element={<InvCatalogPage />} />
              <Route path="inv/types" element={<InvCatalogPage />} />
=======
              {/* System Admin (SYSTEM_ADMIN only - guarded in layout + backend) */}
              <Route path="sys/departments" element={<SysDepartmentsPage />} />
              <Route path="sys/roles" element={<SysRolesPage />} />
              <Route path="sys/users" element={<SysUsersPage />} />
              {/* Inventory (Phase 2) */}
              <Route path="inv" element={<InvOverviewPage />} />
              <Route path="inv/categories" element={<InvCategoriesPage />} />
              <Route path="inv/brands" element={<InvBrandsPage />} />
              <Route path="inv/types" element={<InvTypesPage />} />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <Route path="inv/items" element={<InvItemsPage />} />
              <Route path="inv/warehouses" element={<InvWarehousesPage />} />
              <Route path="inv/stock" element={<InvStockPage />} />
              <Route path="inv/move" element={<InvMovePage />} />
              <Route path="inv/serials" element={<InvSerialsPage />} />
              <Route path="inv/movements" element={<InvMovementsPage />} />
<<<<<<< HEAD
              {/* My own leave + profile, for admins too */}
              <Route path="my-leaves" element={<LeavesPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>

            {/* ============ Procurement ============ */}
            <Route path="/procurement" element={<CommercialLayout />}>
              <Route index element={<CommercialDashboard />} />
              <Route path="my-jobs" element={<ProcurementMyJobsPage />} />
=======
            </Route>

            {/* Procurement & Sales — ONE shared portal (PROCUREMENT_OFFICER + SALES_OFFICER + admins) */}
            <Route path="/procurement" element={<CommercialLayout />}>
              <Route index element={<CommercialDashboard />} />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <Route path="promise" element={<PromisePage />} />
              <Route path="key-customers" element={<KeyCustomersPage />} />
              <Route path="email-post" element={<EmailPostPage />} />
              <Route path="tenders" element={<TendersPage />} />
              <Route path="tender-readings" element={<TenderReadingsPage />} />
              <Route path="bonds" element={<BondsPage />} />
              <Route path="pos" element={<PosPage />} />
              <Route path="commissions" element={<CommissionsPage />} />
<<<<<<< HEAD
              {/* Store's own stock pages, read-only — same data and look as the Store section. */}
              <Route path="stock" element={<StockPage readOnly />} />
              <Route path="stock/history" element={<StockHistoryPage />} />
              <Route path="leaves" element={<LeavesPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>

            {/* ============ Logistics (delivery officer) ============ */}
            <Route path="/logistics" element={<LogisticsLayout />}>
              <Route index element={<LogisticsDashboard />} />
              <Route path="my-jobs" element={<LogisticsMyJobsPage />} />
              <Route path="stock" element={<StockPage />} />
              <Route path="stock/history" element={<StockHistoryPage />} />
              <Route path="mileage" element={<LogisticsMileagePage />} />
              {/* Returns — Logistics may view and add; repairs belong to IT */}
              <Route path="returns" element={<LogisticsReturnsPage />} />
              <Route path="delivery" element={<DeliveryAdvicePage />} />
              <Route path="leaves" element={<LeavesPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>

            {/* ============ IT Admin ============ */}
            <Route path="/it-admin" element={<ItAdminLayout />}>
              <Route index element={<ItAdminDashboardPage />} />
              <Route path="jobs" element={<ItAdminJobsPage />} />
              {/* Returns & repairs — IT Admin can also assign units to technicians */}
              <Route path="returns" element={<ItAdminReturnsPage />} />
              <Route path="audit" element={<AuditPage department="IT" title="IT user activity" />} />
              <Route path="leaves" element={<LeavesPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>

            {/* ============ Store & Inventory (store keeper) ============ */}
=======
            </Route>

            {/* Store & Inventory — store keeper (LOGISTICS_OFFICER) + admins */}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <Route path="/store" element={<StoreLayout />}>
              <Route index element={<StoreDashboard />} />
              <Route path="stock" element={<StockPage />} />
              <Route path="stock/add" element={<AddStockPage />} />
              <Route path="stock/history" element={<StockHistoryPage />} />
              <Route path="goods" element={<GoodsPage />} />
              <Route path="serials" element={<SerialsPage />} />
              <Route path="requests" element={<RequestsPage />} />
              <Route path="transfers" element={<TransfersPage />} />
              <Route path="delivery" element={<DeliveryAdvicePage />} />
<<<<<<< HEAD
              <Route path="leaves" element={<LeavesPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>

            {/* ============ Accounts ============
                Stock is the Store module's own list and movement log, mounted
                read-only — the same pages the store keeper works in, so the
                two sections can never show different numbers. */}
            <Route path="/accounts" element={<AccountsLayout />}>
              <Route path="my-jobs" element={<AccountsMyJobsPage />} />
              <Route path="delivery-requests" element={<DeliveryRequestsPage />} />
              <Route index element={<AccountsDashboardPage />} />
              <Route path="stock" element={<StockPage readOnly />} />
              <Route path="stock/history" element={<StockHistoryPage />} />
              <Route path="leaves" element={<LeavesPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>

=======
              <Route path="profile" element={<ProfilePage />} />
            </Route>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
