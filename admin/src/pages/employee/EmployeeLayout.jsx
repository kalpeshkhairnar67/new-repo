import {Outlet} from 'react-router-dom'
import {PanelShell} from '../../components/panel/PanelShell'
import {useAuth} from '../../auth'

export function EmployeeLayout() {
  const {user} = useAuth()
  const all = [
    ['/employee', 'Dashboard', 'dashboard'],
    ['/employee/products', 'Products', 'box', 'products.view'],
    ['/employee/orders', 'Orders', 'cart', 'orders.view'],
    ['/employee/customers', 'Customers', 'users', 'customers.view'],
    ['/employee/promotions', 'Promotions', 'tag', 'promotions.view'],
    ['/employee/reports', 'Reports', 'trend', 'reports.view'],
    ['/employee/business-approvals', 'Business approvals', 'users', 'business_applications.view'],
    ['/employee/competitions', 'Competitions', 'trophy', 'competitions.view'],
    ['/employee/registrations', 'Registrations', 'clipboard', 'registrations.view'],
    ['/employee/reviews', 'Reviews', 'star', 'reviews.view'],
    ['/employee/homepage', 'Homepage content', 'home', 'homepage.view'],
  ]
  const links = all.filter(([, , , permission]) => !permission || user.permissions?.includes(permission))
  return <PanelShell title="Employee portal" links={links} />
}
