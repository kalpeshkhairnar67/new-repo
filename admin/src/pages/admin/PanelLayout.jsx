import { PanelShell } from '../../components/panel/PanelShell'
import { useAuth } from '../../auth'

const PolicyIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-5 w-5 shrink-0"
    aria-hidden="true"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M8 13h8M8 17h5" />
  </svg>
)

const BotIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-5 w-5 shrink-0"
    aria-hidden="true"
  >
    <rect x="3" y="8" width="18" height="12" rx="3" />
    <path d="M12 4v4M9 14h.01M15 14h.01" />
  </svg>
)

const adminLinks = [
  ['/admin', 'Dashboard', 'dashboard'],
  ['/admin/role-management', 'Roles & Permissions', 'shield'],
  ['/admin/products', 'Products', 'box'],
  ['/admin/inventory-logs', 'Stock History', 'clipboard'],
  ['/admin/product-offers', 'Product offers', 'tag'],
  ['/admin/homepage-sections', 'Homepage sections', 'home'],
  ['/admin/orders', 'Order Management', 'cart'],
  ['/admin/logistics', 'Warehouse & Rider', 'box'],
  ['/admin/services', 'Services', 'box'],
  ['/admin/competitions', 'Competitions', 'trophy'],
  ['/admin/events', 'Events & Awareness', 'calendar'],
  ['/admin/promotions', 'Promotions', 'tag'],
  ['/admin/reviews', 'Reviews', 'star'],
  ['/admin/registrations', 'Registrations', 'clipboard'],
  ['/admin/reports', 'Reports', 'trend'],
  ['/admin/business-approvals', 'Business approvals', 'users'],
  ['/admin/support', 'Support Centre', 'user'],
  ['/admin/settings', 'Store Settings', 'cog'],
  ['/admin/company-policies', 'Companies Policies', PolicyIcon],
]

const superLinks = [
  ['/super-admin', 'Dashboard', 'dashboard'],
  ['/super-admin/accounts', 'Admin accounts', 'users'],
  ['/admin/role-management', 'Roles & Permissions', 'shield'],
  ['/admin/employees', 'Employee accounts', 'users'],
  ['/admin/products', 'Products', 'box'],
  ['/admin/inventory-logs', 'Stock History', 'clipboard'],
  ['/admin/product-offers', 'Product offers', 'tag'],
  ['/admin/homepage-sections', 'Homepage sections', 'home'],
  ['/admin/orders', 'Order Management', 'cart'],
  ['/admin/logistics', 'Warehouse & Rider', 'box'],
  ['/admin/competitions', 'Competitions', 'trophy'],
  ['/admin/events', 'Events & Awareness', 'calendar'],
  ['/admin/promotions', 'Promotions', 'tag'],
  ['/admin/reviews', 'Reviews', 'star'],
  ['/admin/registrations', 'Registrations', 'clipboard'],
  ['/admin/reports', 'Reports', 'trend'],
  ['/super-admin/settings', 'Settings', 'cog'],
  ['/admin/business-approvals', 'Business approvals', 'users'],
  ['/admin/support', 'Support Centre', 'user'],
  ['/admin/settings', 'Store Settings', 'cog'],
  ['/admin/company-policies', 'Companies Policies', PolicyIcon],
  ['/admin/chatbot', 'Chatbot Analytics', BotIcon],
]

export function PanelLayout() {
  const { user } = useAuth()
  const sup = user?.role === 'super'

  const permissionFor = {
    '/admin/products': 'products.view',
    '/admin/orders': 'orders.view',
    '/admin/promotions': 'promotions.view',
    '/admin/reports': 'reports.view',
    '/admin/business-approvals': 'business_applications.view',
    '/admin/services': 'services.view',
    '/admin/support': 'support.view',
  }

  const sourceLinks = sup ? superLinks : adminLinks

  const links = user?.role === 'employee'
    ? sourceLinks.filter(
      ([path]) =>
        path !== '/admin' &&
        (!permissionFor[path] ||
          user.permissions?.includes(permissionFor[path]))
    )
    : sourceLinks

  return (
    <PanelShell
      title={
        sup
          ? 'Super admin'
          : user?.role === 'employee'
            ? 'Employee portal'
            : 'Admin panel'
      }
      links={links}
    />
  )
}
