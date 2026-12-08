import {AdminAccounts} from './pages/super-admin/AdminAccounts'
import {AdminBusinessApprovals} from './pages/admin/AdminBusinessApprovals'
import {AdminCompetitions} from './pages/admin/AdminCompetitions'
import {AdminDashboard} from './pages/admin/AdminDashboard'
import {CompetitionForm} from './pages/admin/CompetitionForm'
import {AdminEvents} from './pages/admin/AdminEvents'
import AdminSupportPanel from './pages/admin/support/AdminSupportPanel'
import {EventForm} from './pages/admin/EventForm'
import {AdminOrderManagement} from './pages/admin/AdminOrderManagement'
import AdminLogisticsSimulator from './pages/admin/AdminLogisticsSimulator'
import {AdminReports} from './pages/admin/AdminReports'
import {AdminPayments} from './pages/admin/AdminPayments'
import AdminBusinessApplications from './pages/admin/AdminBusinessApplications'
import {AdminProducts} from './pages/admin/AdminProducts'
import AdminPromotions from './pages/admin/AdminPromotions'
import AdminProductOffers from './pages/admin/AdminProductOffers'
import AdminHomepagePlacements from './pages/admin/AdminHomepagePlacements'
import AdminHomepageCampaigns from './pages/admin/AdminHomepageCampaigns'
import AdminInventoryLogs from './pages/admin/AdminInventoryLogs'
import {AdminRegs} from './pages/admin/AdminRegs'
import {AdminServices} from './pages/admin/AdminServices'
import {AdminServiceForm} from './pages/admin/AdminServiceForm'
import AdminRoleManagement from './pages/admin/AdminRoleManagement'
import {AdminStoreSettings} from './pages/admin/AdminStoreSettings'
import {AdminReviews} from './pages/admin/AdminReviews'
import {AuditLog} from './pages/super-admin/AuditLog'
import {BillingPage} from './pages/super-admin/BillingPage'
import {Login} from './pages/auth/Login'
import {Navigate, Route, Routes} from 'react-router-dom'
import {PanelLayout} from './pages/admin/PanelLayout'
import {ProductForm} from './pages/admin/ProductForm'
import {SiteSettings} from './pages/super-admin/SiteSettings'
import {SuperOverview} from './pages/super-admin/SuperOverview'
import {useAuth} from './auth'
import {EmployeeDashboard} from './pages/employee/EmployeeDashboard'
import {EmployeeLayout} from './pages/employee/EmployeeLayout'
import {AdminCompanyPolicies} from './pages/admin/AdminCompanyPolicies'
import AdminChatbot from './pages/admin/AdminChatbot'



const Guard = ({roles, permissions = [], children}) => {
  const {user} = useAuth() || {}
  const roleAllowed = user && roles.includes(user.role)
  const permissionAllowed = user && permissions.some(permission => user.permissions?.includes(permission))
  return !user || (!roleAllowed && !permissionAllowed) ? <Navigate to="/login" /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/employee" element={<Guard roles={['employee']}><EmployeeLayout /></Guard>}>
        <Route index element={<EmployeeDashboard />} />
        <Route path="products" element={<Guard roles={['employee']} permissions={['products.view']}><AdminProducts /></Guard>} />
        <Route path="products/new" element={<Guard roles={['employee']} permissions={['products.create']}><ProductForm /></Guard>} />
        <Route path="products/:id" element={<Guard roles={['employee']} permissions={['products.edit']}><ProductForm /></Guard>} />
        <Route path="orders" element={<Guard roles={['employee']} permissions={['orders.view']}><AdminOrderManagement /></Guard>} />
        <Route path="promotions" element={<Guard roles={['employee']} permissions={['promotions.view']}><AdminPromotions /></Guard>} />
        <Route path="reports" element={<Guard roles={['employee']} permissions={['reports.view']}><AdminReports /></Guard>} />
        <Route path="business-approvals" element={<Guard roles={['employee']} permissions={['business_applications.view']}><AdminBusinessApprovals /></Guard>} />
        <Route path="competitions" element={<Guard roles={['employee']} permissions={['competitions.view']}><AdminCompetitions /></Guard>} />
        <Route path="registrations" element={<Guard roles={['employee']} permissions={['registrations.view']}><AdminRegs /></Guard>} />
        <Route path="reviews" element={<Guard roles={['employee']} permissions={['reviews.view']}><AdminReviews /></Guard>} />
        <Route path="homepage" element={<Guard roles={['employee']} permissions={['homepage.view']}><AdminHomepagePlacements /></Guard>} />
      </Route>
      <Route
        element={
          <Guard roles={['admin', 'super', 'employee']}>
            <PanelLayout />
          </Guard>
        }
      >
        <Route path="/admin" element={<Guard roles={['admin', 'super']}><AdminDashboard /></Guard>} />
        <Route path="/admin/competitions" element={<AdminCompetitions />} />
        <Route path="/admin/competitions/new" element={<CompetitionForm />} />
        <Route path="/admin/competitions/:id" element={<CompetitionForm />} />
        <Route path="/admin/promotions" element={<AdminPromotions />} />
        <Route path="/admin/product-offers" element={<AdminProductOffers />} />
        <Route path="/admin/homepage-sections" element={<AdminHomepagePlacements />} />
        <Route path="/admin/homepage-campaigns" element={<AdminHomepageCampaigns />} />
        <Route path="/admin/products" element={<Guard roles={['admin', 'super']} permissions={['products.view']}><AdminProducts /></Guard>} />
        <Route path="/admin/inventory-logs" element={<Guard roles={['admin', 'super']}><AdminInventoryLogs /></Guard>} />
        <Route path="/admin/products/new" element={<Guard roles={['admin', 'super']} permissions={['products.create']}><ProductForm /></Guard>} />
        <Route path="/admin/products/:id" element={<Guard roles={['admin', 'super']} permissions={['products.edit']}><ProductForm /></Guard>} />
        <Route path="/admin/orders" element={<AdminOrderManagement />} />
        <Route path="/admin/logistics" element={<AdminLogisticsSimulator />} />
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
        <Route path="/admin/reviews" element={<AdminReviews />} />
        <Route path="/admin/registrations" element={<AdminRegs />} />
        <Route path="/admin/business-approvals" element={<AdminBusinessApprovals />} />
        <Route
  path="/admin/business-applications"
  element={<AdminBusinessApplications />}
/>
        <Route
  path="/admin/role-management"
  element={<AdminRoleManagement />}
/>
<Route
  path="/admin/events"
  element={<AdminEvents />}
/>

<Route
  path="/admin/events/new"
  element={<EventForm />}
/>
<Route path="/admin/support" element={<AdminSupportPanel />} />
<Route path="/admin/settings" element={<AdminStoreSettings />} />
<Route
  path="/admin/events/:id"
  element={<EventForm />}
/>

<Route
  path="/admin/company-policies"
  element={
  
      <AdminCompanyPolicies />
    
  }
/>
<Route path="/admin/services" element={<AdminServices />} />
<Route path="/admin/chatbot" element={<AdminChatbot />} />
<Route path="/admin/services/new" element={<AdminServiceForm />} />
<Route path="/admin/services/:id" element={<AdminServiceForm />} />
        <Route path="/admin/employees" element={<AdminRoleManagement initialTab="employees" />} />
        <Route
          path="/super-admin"
          element={
            <Guard roles={['super']}>
              <SuperOverview />
            </Guard>
          }
        />
        <Route
          path="/super-admin/billing"
          element={
            <Guard roles={['super']}>
              <BillingPage />
            </Guard>
          }
        />
        <Route
          path="/super-admin/accounts"
          element={
            <Guard roles={['super']}>
              <AdminAccounts />
            </Guard>
          }
        />
        <Route
          path="/super-admin/settings"
          element={
            <Guard roles={['super']}>
              <SiteSettings />
            </Guard>
          }
        />
        <Route
          path="/super-admin/audit"
          element={
            <Guard roles={['super']}>
              <AuditLog />
            </Guard>
          }
        />
      </Route>
      <Route path="/" element={<Navigate to="/admin" />} />
      <Route path="*" element={<Navigate to="/admin" />} />
    </Routes>
  )
}
