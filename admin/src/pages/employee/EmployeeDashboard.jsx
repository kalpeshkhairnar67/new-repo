import {Card} from '../../components/ui'
import {Link} from 'react-router-dom'
import {useAuth} from '../../auth'

export function EmployeeDashboard() {
  const {user} = useAuth()
  const modules = [
    ['products.view', 'Products', 'View the product catalogue', '/employee/products'],
    ['orders.view', 'Orders', 'View customer orders', '/employee/orders'],
    ['customers.view', 'Customers', 'View customer accounts', '/employee/customers'],
    ['promotions.view', 'Promotions', 'View promotions and campaigns', '/employee/promotions'],
    ['reports.view', 'Reports', 'View business reports', '/employee/reports'],
    ['business_applications.view', 'Business approvals', 'Review business applications', '/employee/business-approvals'],
    ['competitions.view', 'Competitions', 'View competitions and events', '/employee/competitions'],
    ['registrations.view', 'Registrations', 'View competition registrations', '/employee/registrations'],
    ['reviews.view', 'Reviews', 'View product reviews', '/employee/reviews'],
    ['homepage.view', 'Homepage content', 'View homepage content', '/employee/homepage'],
  ].filter(([permission]) => user?.permissions?.includes(permission))

  return <div>
    <h1 className="text-3xl font-bold text-gray-900">Welcome, {user?.name}</h1>
    <p className="mt-2 text-sm text-gray-500">Use the modules assigned to your role.</p>
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {modules.map(([, title, description, path]) => <Link key={title} to={path}><Card className="p-5 transition hover:border-[#B5245F] hover:bg-pink-50"><h2 className="font-semibold text-gray-900">{title}</h2><p className="mt-2 text-sm text-gray-500">{description}</p><p className="mt-4 text-xs font-semibold text-[#B5245F]">Open module →</p></Card></Link>)}
    </div>
    {!modules.length && <Card className="mt-6 p-6 text-sm text-gray-500">No modules are assigned to your role yet.</Card>}
  </div>
}
