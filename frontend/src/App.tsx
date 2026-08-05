import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import PortalLayout from './layout/PortalLayout';
import AdminLayout from './layout/AdminLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/it/DashboardPage';
import JobPortalPage from './pages/it/JobPortalPage';
import MyJobsPage from './pages/it/MyJobsPage';
import ProductPage from './pages/it/ProductPage';
import LogWorksPage from './pages/it/LogWorksPage';
import ProfilePage from './pages/it/ProfilePage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminEmployeesPage from './pages/admin/AdminEmployeesPage';
import AdminClientsPage from './pages/admin/AdminClientsPage';
import AdminSuppliersPage from './pages/admin/AdminSuppliersPage';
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
import InvItemsPage from './pages/inv/InvItemsPage';
import InvWarehousesPage from './pages/inv/InvWarehousesPage';
import InvStockPage from './pages/inv/InvStockPage';
import InvMovePage from './pages/inv/InvMovePage';
import InvSerialsPage from './pages/inv/InvSerialsPage';
import InvMovementsPage from './pages/inv/InvMovementsPage';
// Phase 3 (Procurement) + Phase 4 (Sales) — one shared portal
import CommercialLayout from './layout/CommercialLayout';
// Phase 8 — Store & Inventory portal
import StoreLayout from './layout/StoreLayout';
import StoreDashboard from './pages/store/StoreDashboard';
import StockPage from './pages/store/StockPage';
import AddStockPage from './pages/store/Addstockpage';
import StockHistoryPage from './pages/store/Stockhistorypage';
import GoodsPage from './pages/store/GoodsPage';
import SerialsPage from './pages/store/SerialsPage';
import RequestsPage from './pages/store/RequestsPage';
import TransfersPage from './pages/store/TransfersPage';
import DeliveryAdvicePage from './pages/store/DeliveryAdvicePage';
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

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            {/* Employee portal */}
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
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            {/* Admin portal */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="jobs" element={<AdminJobsPage />} />
              <Route path="employees" element={<AdminEmployeesPage />} />
              <Route path="clients" element={<AdminClientsPage />} />
              <Route path="suppliers" element={<AdminSuppliersPage />} />
              <Route path="items" element={<ProductPage />} />
              {/* Customer Management department */}
              <Route path="cm" element={<CmOverviewPage />} />
              <Route path="cm/intakes" element={<CmIntakesPage />} />
              <Route path="cm/diagnoses" element={<CmDiagnosesPage />} />
              <Route path="cm/deliveries" element={<CmDeliveriesPage />} />
              <Route path="cm/installations" element={<CmInstallationsPage />} />
              {/* System Admin (SYSTEM_ADMIN only - guarded in layout + backend) */}
              <Route path="sys/departments" element={<SysDepartmentsPage />} />
              <Route path="sys/roles" element={<SysRolesPage />} />
              <Route path="sys/users" element={<SysUsersPage />} />
              {/* Inventory (Phase 2) */}
              <Route path="inv" element={<InvOverviewPage />} />
              <Route path="inv/categories" element={<InvCategoriesPage />} />
              <Route path="inv/brands" element={<InvBrandsPage />} />
              <Route path="inv/types" element={<InvTypesPage />} />
              <Route path="inv/items" element={<InvItemsPage />} />
              <Route path="inv/warehouses" element={<InvWarehousesPage />} />
              <Route path="inv/stock" element={<InvStockPage />} />
              <Route path="inv/move" element={<InvMovePage />} />
              <Route path="inv/serials" element={<InvSerialsPage />} />
              <Route path="inv/movements" element={<InvMovementsPage />} />
            </Route>

            {/* Procurement & Sales — ONE shared portal (PROCUREMENT_OFFICER + SALES_OFFICER + admins) */}
            <Route path="/procurement" element={<CommercialLayout />}>
              <Route index element={<CommercialDashboard />} />
              <Route path="promise" element={<PromisePage />} />
              <Route path="key-customers" element={<KeyCustomersPage />} />
              <Route path="email-post" element={<EmailPostPage />} />
              <Route path="tenders" element={<TendersPage />} />
              <Route path="tender-readings" element={<TenderReadingsPage />} />
              <Route path="bonds" element={<BondsPage />} />
              <Route path="pos" element={<PosPage />} />
              <Route path="commissions" element={<CommissionsPage />} />
            </Route>

            {/* Store & Inventory — store keeper (LOGISTICS_OFFICER) + admins */}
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
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}