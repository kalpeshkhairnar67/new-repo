
import { useEffect, useMemo, useState } from 'react'
import { createEmployeeApi, createRoleApi, deleteEmployeeApi, deleteRoleApi, getEmployeesApi, getPermissionsApi, getRolesApi, updateEmployeeApi, updateRoleApi } from '../../services/roleManagementService'

const PERMISSION_CATALOG = [
  { id: 'dashboard.view', name: 'View dashboard', category: 'Dashboard', description: 'Access the admin dashboard' },

  { id: 'products.view', name: 'View products', category: 'Products', description: 'View product catalogue' },
  { id: 'products.create', name: 'Create products', category: 'Products', description: 'Add new products' },
  { id: 'products.edit', name: 'Edit products', category: 'Products', description: 'Modify existing products' },
  { id: 'products.delete', name: 'Delete products', category: 'Products', description: 'Remove products' },

  { id: 'orders.view', name: 'View orders', category: 'Orders', description: 'View customer orders' },
  { id: 'orders.manage', name: 'Manage orders', category: 'Orders', description: 'Update order status and details' },
  { id: 'orders.refund', name: 'Process refunds', category: 'Orders', description: 'Process eligible refunds' },

  { id: 'customers.view', name: 'View customers', category: 'Customers', description: 'View customer information' },
  { id: 'customers.manage', name: 'Manage customers', category: 'Customers', description: 'Manage customer accounts' },

  { id: 'promotions.view', name: 'View promotions', category: 'Marketing', description: 'View promotions and campaigns' },
  { id: 'promotions.manage', name: 'Manage promotions', category: 'Marketing', description: 'Create and edit promotions' },

  { id: 'reports.view', name: 'View reports', category: 'Reports', description: 'Access business reports' },
  { id: 'reports.export', name: 'Export reports', category: 'Reports', description: 'Export report data' },

  { id: 'business_applications.view', name: 'View business applications', category: 'Business approvals', description: 'View business registrations and uploaded documents' },
  { id: 'business_applications.approve', name: 'Approve business applications', category: 'Business approvals', description: 'Approve verified business registrations' },
  { id: 'business_applications.reject', name: 'Reject business applications', category: 'Business approvals', description: 'Reject business registrations with a reason' },
  { id: 'competitions.view', name: 'View competitions', category: 'Competitions', description: 'View competitions and events' },
  { id: 'competitions.manage', name: 'Manage competitions', category: 'Competitions', description: 'Create and manage competitions and events' },
  { id: 'registrations.view', name: 'View registrations', category: 'Registrations', description: 'View competition registrations' },
  { id: 'registrations.manage', name: 'Manage registrations', category: 'Registrations', description: 'Update competition registration status' },
  { id: 'reviews.view', name: 'View reviews', category: 'Reviews', description: 'View product reviews' },
  { id: 'reviews.manage', name: 'Manage reviews', category: 'Reviews', description: 'Manage product reviews' },
  { id: 'homepage.view', name: 'View homepage content', category: 'Homepage', description: 'View homepage content' },
  { id: 'homepage.manage', name: 'Manage homepage content', category: 'Homepage', description: 'Manage homepage content' },
  { id: 'notifications.view', name: 'View notifications', category: 'Notifications', description: 'View notifications' },
  { id: 'notifications.manage', name: 'Manage notifications', category: 'Notifications', description: 'Manage notifications' },

  { id: 'employees.view', name: 'View employees', category: 'Employees', description: 'View employee accounts' },
  { id: 'employees.create', name: 'Create employees', category: 'Employees', description: 'Create employee accounts' },
  { id: 'employees.manage', name: 'Manage employees', category: 'Employees', description: 'Edit or deactivate employees' },

  { id: 'roles.view', name: 'View roles', category: 'Access management', description: 'View available roles' },
  { id: 'roles.create', name: 'Create roles', category: 'Access management', description: 'Create custom roles' },
  { id: 'roles.manage', name: 'Manage permissions', category: 'Access management', description: 'Edit role permissions' },
]

const EMPTY_ROLE = {
  name: '',
  description: '',
  permissions: [],
}

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#B5245F] focus:ring-2 focus:ring-[#B5245F]/10'

const secondaryButton =
  'rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-[#B5245F] hover:text-[#B5245F]'

function PermissionSelector({ selected, onChange }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const categories = useMemo(
    () => ['All', ...new Set(PERMISSION_CATALOG.map(p => p.category))],
    []
  )

  const available = useMemo(() => {
    const query = search.trim().toLowerCase()

    return PERMISSION_CATALOG.filter(permission => {
      const isSelected = selected.includes(permission.id)
      const matchesCategory =
        category === 'All' || permission.category === category
      const matchesSearch =
        !query ||
        permission.name.toLowerCase().includes(query) ||
        permission.id.toLowerCase().includes(query) ||
        permission.category.toLowerCase().includes(query)

      return !isSelected && matchesCategory && matchesSearch
    })
  }, [selected, search, category])

  const selectedPermissions = PERMISSION_CATALOG.filter(p =>
    selected.includes(p.id)
  )

  const addPermission = id => {
    if (!selected.includes(id)) {
      onChange([...selected, id])
    }
  }

  const removePermission = id => {
    onChange(selected.filter(item => item !== id))
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-gray-900">
          Assign permissions
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Add the permissions this role should have access to.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Available permissions */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 p-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-900">
                Available permissions
              </h4>
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                {available.length} available
              </span>
            </div>

            <div className="relative mt-3">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                ⌕
              </span>
              <input
                className={`${inputClass} pl-9`}
                placeholder="Search permissions..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              {categories.map(item => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setCategory(item)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    category === item
                      ? 'bg-[#B5245F] text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-pink-50 hover:text-[#B5245F]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[360px] overflow-y-auto p-3">
            {available.length ? (
              <div className="space-y-2">
                {available.map(permission => (
                  <div
                    key={permission.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 transition hover:border-pink-200 hover:bg-pink-50/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800">
                        {permission.name}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {permission.description}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-gray-400">
                        {permission.category} · {permission.id}
                      </p>
                    </div>

                    <button
                      type="button"
                      title={`Add ${permission.name}`}
                      onClick={() => addPermission(permission.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-pink-200 bg-white text-xl font-medium text-[#B5245F] transition hover:border-[#B5245F] hover:bg-[#B5245F] hover:text-white"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="text-3xl text-gray-300">⌕</span>
                <p className="mt-2 text-sm font-semibold text-gray-700">
                  No permissions found
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Try another search or category.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Selected permissions */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 p-4">
            <div>
              <h4 className="font-semibold text-gray-900">
                Selected permissions
              </h4>
              <p className="mt-1 text-xs text-gray-500">
                Permissions assigned to this role
              </p>
            </div>

            <span className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-bold text-[#B5245F]">
              {selected.length} selected
            </span>
          </div>

          <div className="h-[360px] overflow-y-auto p-3">
            {selectedPermissions.length ? (
              <div className="space-y-2">
                {selectedPermissions.map(permission => (
                  <div
                    key={permission.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-pink-100 bg-pink-50/40 p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#B5245F]" />
                        <p className="text-sm font-semibold text-gray-800">
                          {permission.name}
                        </p>
                      </div>
                      <p className="ml-4 mt-1 text-xs text-gray-500">
                        {permission.category}
                      </p>
                    </div>

                    <button
                      type="button"
                      title={`Remove ${permission.name}`}
                      onClick={() => removePermission(permission.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-50 text-2xl text-[#B5245F]">
                  +
                </div>
                <p className="mt-3 text-sm font-semibold text-gray-700">
                  No permissions selected
                </p>
                <p className="mt-1 max-w-[220px] text-xs text-gray-400">
                  Search the available permissions and press + to add them here.
                </p>
              </div>
            )}
          </div>

          {selected.length > 0 && (
            <div className="border-t border-gray-100 p-3">
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs font-semibold text-red-500 transition hover:text-red-700"
              >
                Clear all permissions
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default function AdminRoleManagement({initialTab = 'roles'}) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [roles, setRoles] = useState([])
  const [role, setRole] = useState(EMPTY_ROLE)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const [employee, setEmployee] = useState({
    name: '',
    email: '',
    phone: '',
    roleId: '',
    active: true,
  })
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false)
  const [editingEmployeeId, setEditingEmployeeId] = useState(null)

  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [createdEmployee, setCreatedEmployee] = useState(null)
  const [employees, setEmployees] = useState([])
  const [permissionIdsByCode, setPermissionIdsByCode] = useState(new Map())

  const normalizeRole = item => ({
    ...item,
    description: item.description || '',
    permissions: (item.permissions || []).map(p => typeof p === 'string' ? p : p.code),
  })
  const customRoles = roles.filter(item => !item.system)

  useEffect(() => {
    Promise.all([getRolesApi(), getPermissionsApi()])
      .then(([savedRoles, permissions]) => {
        const byCode = new Map(permissions.map(p => [p.code, p.id]))
        setPermissionIdsByCode(byCode)
        setRoles(savedRoles.map(normalizeRole))
      })
      .catch(error => setNotice(error.message || 'Could not load roles'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (activeTab !== 'employees') return
    getEmployeesApi().then(setEmployees).catch(error => setNotice(error.message || 'Could not load employees'))
  }, [activeTab])

  const saveRole = async event => {
    event.preventDefault()
    setNotice('')

    if (!role.name.trim()) {
      setNotice('Please enter a role name.')
      return
    }

    if (!role.permissions.length) {
      setNotice('Please assign at least one permission.')
      return
    }

    const payload = {
      ...role,
      id: editingId || crypto.randomUUID(),
      name: role.name.trim(),
      description: (role.description || '').trim(),
    }

    try {
      const permissionIds = role.permissions.map(code => permissionIdsByCode.get(code)).filter(Boolean)
      const saved = editingId
        ? await updateRoleApi(editingId, {name: payload.name, description: payload.description, permissionIds})
        : await createRoleApi({name: payload.name, description: payload.description, permissionIds})
      setRoles(current => editingId ? current.map(item => item.id === editingId ? normalizeRole(saved) : item) : [...current, normalizeRole(saved)])
      setNotice('Role saved successfully.')
    } catch (error) {
      setNotice(error.message || 'Could not save role.')
      return
    }

    setRole(EMPTY_ROLE)
    setEditingId(null)
    setShowForm(false)
  }

  const editRole = item => {
    setRole({
      name: item.name,
       description: item.description || '',
      permissions: [...item.permissions],
    })
    setEditingId(item.id)
    setShowForm(true)
    setNotice('')
  }

  const deleteRole = async id => {
    if (!window.confirm('Delete this role?')) return
    try {
      await deleteRoleApi(id)
      setRoles(current => current.filter(item => item.id !== id))
      setNotice('Role deleted successfully.')
    } catch (error) {
      setNotice(error.message || 'Could not delete role.')
    }
    setEmployee(current =>
      current.roleId === id ? { ...current, roleId: '' } : current
    )
  }

  const openCreateEmployeeModal = () => {
    setEditingEmployeeId(null)
    setCreatedEmployee(null)
    setEmployee({ name: '', email: '', phone: '', roleId: '', active: true })
    setEmployeeModalOpen(true)
  }

  const openEditEmployeeModal = item => {
    setEditingEmployeeId(item.id)
    setCreatedEmployee(null)
    const matchedRole = customRoles.find(r => (item.roles || []).includes(r.name))
    setEmployee({
      name: item.name || '',
      email: item.email || '',
      phone: item.phone || '',
      roleId: matchedRole ? String(matchedRole.id) : '',
      active: item.active !== false,
    })
    setEmployeeModalOpen(true)
  }

  const saveEmployee = async event => {
    event.preventDefault()
    setNotice('')

    if (editingEmployeeId) {
      if (!employee.name.trim() || !employee.roleId) {
        setNotice('Please provide employee name and role.')
        return
      }
      try {
        const updated = await updateEmployeeApi(editingEmployeeId, {
          name: employee.name.trim(),
          phone: employee.phone.trim(),
          roleId: Number(employee.roleId),
          active: Boolean(employee.active),
        })
        setEmployees(current =>
          current.map(emp => (emp.id === editingEmployeeId ? { ...emp, ...updated } : emp))
        )
        setNotice('Employee account updated successfully.')
        setEmployeeModalOpen(false)
        setEditingEmployeeId(null)
      } catch (error) {
        setNotice(error.message || 'Could not update employee account.')
      }
      return
    }

    if (!employee.name.trim() || !employee.email.trim() || !employee.roleId) {
      setNotice('Please complete all employee details.')
      return
    }

    try {
      const created = await createEmployeeApi({
        name: employee.name.trim(),
        email: employee.email.trim(),
        phone: employee.phone.trim() || undefined,
        roleId: Number(employee.roleId),
      })
      setCreatedEmployee(created)
      setEmployees(current => [
        ...current,
        {
          id: created.id,
          name: created.name,
          email: created.email,
          phone: created.phone,
          roles: [created.roleName],
          active: true,
        },
      ])
      setNotice('Employee account created successfully.')
      setEmployee({ name: '', email: '', phone: '', roleId: '', active: true })
    } catch (error) {
      setNotice(error.message || 'Could not create employee account.')
    }
  }

  const removeEmployee = async item => {
    if (!window.confirm(`Delete employee "${item.name}" (${item.email})?`)) return
    setNotice('')
    try {
      await deleteEmployeeApi(item.id)
      setEmployees(current => current.filter(emp => emp.id !== item.id))
      setNotice('Employee account deleted successfully.')
    } catch (error) {
      setNotice(error.message || 'Could not delete employee account.')
    }
  }

  const downloadCredentials = () => {
    if (!createdEmployee) return
    const csv = [
      ['Name', 'Email', 'Role', 'Temporary password'],
      [createdEmployee.name, createdEmployee.email, createdEmployee.roleName, createdEmployee.temporaryPassword],
    ].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}))
    const link = document.createElement('a')
    link.href = url
    link.download = `employee-credentials-${createdEmployee.email}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const selectedRole = roles.find(item => String(item.id) === String(employee.roleId))

  return (
    <div className="min-h-full space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B5245F]">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
            Roles & Permissions
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage employee access and create custom roles for your business.
          </p>
        </div>
      </div>

      {/* Notice */}
      {notice && (
        <div className="rounded-xl border border-pink-100 bg-pink-50 px-4 py-3 text-sm text-[#9F1F52]">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => {
            setActiveTab('roles')
            setNotice('')
          }}
          className={`border-b-2 px-1 pb-3 text-sm font-semibold transition ${
            activeTab === 'roles'
              ? 'border-[#B5245F] text-[#B5245F]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Roles
          <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
            {customRoles.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('employees')
            setNotice('')
          }}
          className={`border-b-2 px-1 pb-3 text-sm font-semibold transition ${
            activeTab === 'employees'
              ? 'border-[#B5245F] text-[#B5245F]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Employee accounts
        </button>
      </div>

      {activeTab === 'roles' && (
        <div className="space-y-5">
          {/* Role list header */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Custom roles
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Define permissions for different employee responsibilities.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setRole(EMPTY_ROLE)
                setEditingId(null)
                setShowForm(true)
                setNotice('')
              }}
              className="btn-sheen inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-md shadow-pink-900/10 transition hover:brightness-105"
            >
              <span className="text-lg leading-none">+</span>
              Create new role
            </button>
          </div>

          {/* Role form */}
          {showForm && (
            <form
              onSubmit={saveRole}
              className="space-y-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {editingId ? 'Edit role' : 'Create new role'}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Give the role a name and choose its permissions.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setRole(EMPTY_ROLE)
                    setEditingId(null)
                  }}
                  className="rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100"
                >
                  Close ×
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-gray-700">
                    Role name *
                  </span>
                  <input
                    className={inputClass}
                    placeholder="e.g. Store Manager"
                    value={role.name}
                    onChange={e =>
                      setRole(current => ({ ...current, name: e.target.value }))
                    }
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-gray-700">
                    Description
                  </span>
                  <input
                    className={inputClass}
                    placeholder="What does this role do?"
                    value={role.description}
                    onChange={e =>
                      setRole(current => ({
                        ...current,
                        description: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <PermissionSelector
                selected={role.permissions}
                onChange={permissions =>
                  setRole(current => ({ ...current, permissions }))
                }
              />

              <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setRole(EMPTY_ROLE)
                    setEditingId(null)
                  }}
                  className={secondaryButton}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn-sheen rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-md shadow-pink-900/10"
                >
                   {editingId ? 'Update role' : 'Save role'}
                </button>
              </div>
            </form>
          )}

          {/* Role cards */}
          {customRoles.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {customRoles.map(item => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-50 text-xl text-[#B5245F]">
                      ◈
                    </div>
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                      Custom role
                    </span>
                  </div>

                  <h3 className="mt-4 font-bold text-gray-900">
                    {item.name}
                  </h3>
                  <p className="mt-1 min-h-10 text-sm text-gray-500">
                    {item.description || 'No description provided'}
                  </p>

                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <p className="text-sm font-semibold text-gray-800">
                      {item.permissions.length} permissions
                    </p>
                    <p className="mt-1 truncate text-xs text-gray-400">
                      {item.permissions.slice(0, 3).join(', ')}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => editRole(item)}
                      className={`${secondaryButton} flex-1`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRole(item.id)}
                      className="rounded-xl border border-red-100 px-4 py-2.5 text-sm font-semibold text-red-500 transition hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            !showForm && (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-50 text-2xl text-[#B5245F]">
                  ◈
                </div>
                <h3 className="mt-4 font-bold text-gray-900">
                  No custom roles created
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  Start by creating a role and assigning the permissions
                  required for that employee.
                </p>
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="btn-sheen mt-5 rounded-xl px-5 py-3 text-sm font-semibold text-white"
                >
                  + Create your first role
                </button>
              </div>
            )
          )}
        </div>
      )}

      {activeTab === 'employees' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Employee accounts</h2>
                <p className="mt-1 text-sm text-gray-500">Employees assigned to custom roles.</p>
              </div>
              <button
                type="button"
                onClick={openCreateEmployeeModal}
                className="btn-sheen rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-pink-900/10"
              >
                + Create employee
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase tracking-wide text-gray-400">
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Email</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map(item => (
                    <tr key={item.id} className="border-b border-gray-50">
                      <td className="px-3 py-3 font-semibold">{item.name}</td>
                      <td className="px-3 py-3">{item.email}</td>
                      <td className="px-3 py-3">{(item.roles || []).join(', ') || '—'}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.active === false
                              ? 'bg-gray-100 text-gray-600'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {item.active === false ? 'Disabled' : 'Active'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditEmployeeModal(item)}
                            className="font-semibold text-[#B5245F] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => removeEmployee(item)}
                            className="font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!employees.length && (
                <p className="py-8 text-center text-sm text-gray-500">No employee accounts found.</p>
              )}
            </div>
          </div>

          {employeeModalOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              onClick={() => setEmployeeModalOpen(false)}
            >
              <div
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      {editingEmployeeId ? 'Edit employee account' : 'Create employee account'}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {editingEmployeeId
                        ? 'Update employee details, role assignment, or account status.'
                        : 'Enter employee details and assign a custom role.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmployeeModalOpen(false)}
                    className="rounded-lg p-1.5 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    &times;
                  </button>
                </div>

                <form onSubmit={saveEmployee} className="mt-5 space-y-4">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Employee name *
                    </span>
                    <input
                      className={inputClass}
                      placeholder="Enter full name"
                      value={employee.name}
                      onChange={e =>
                        setEmployee(current => ({ ...current, name: e.target.value }))
                      }
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Email address *
                    </span>
                    <input
                      type="email"
                      className={`${inputClass} ${editingEmployeeId ? 'bg-gray-50 text-gray-500' : ''}`}
                      placeholder="employee@example.com"
                      value={employee.email}
                      disabled={Boolean(editingEmployeeId)}
                      onChange={e =>
                        setEmployee(current => ({ ...current, email: e.target.value }))
                      }
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Phone (optional)
                    </span>
                    <input
                      className={inputClass}
                      placeholder="Mobile number"
                      value={employee.phone}
                      onChange={e =>
                        setEmployee(current => ({ ...current, phone: e.target.value }))
                      }
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Assign role *
                    </span>
                    <select
                      className={inputClass}
                      value={employee.roleId}
                      onChange={e =>
                        setEmployee(current => ({
                          ...current,
                          roleId: e.target.value,
                        }))
                      }
                      required
                    >
                      <option value="">Select employee role</option>
                      {customRoles.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {editingEmployeeId && (
                    <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                      <input
                        type="checkbox"
                        checked={Boolean(employee.active)}
                        onChange={e =>
                          setEmployee(current => ({ ...current, active: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-gray-300 text-[#B5245F]"
                      />
                      Account active
                    </label>
                  )}

                  {selectedRole && (
                    <div className="rounded-xl border border-pink-100 bg-pink-50/50 p-4">
                      <p className="font-semibold text-gray-800">{selectedRole.name}</p>
                      <p className="mt-1 text-sm text-gray-500">
                        {selectedRole.permissions.length} permissions will be assigned.
                      </p>
                    </div>
                  )}

                  {!editingEmployeeId && (
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                      <p className="text-sm font-semibold text-gray-800">Login credentials</p>
                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        The backend will generate a secure password and provide a one-time CSV download after account creation.
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setEmployeeModalOpen(false)}
                      className={secondaryButton}
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={!customRoles.length}
                      className="btn-sheen rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-pink-900/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {editingEmployeeId ? 'Update employee' : 'Create employee account'}
                    </button>
                  </div>
                </form>

                {createdEmployee && (
                  <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4">
                    <p className="font-semibold text-green-800">Employee account created</p>
                    <p className="mt-2 text-sm text-green-700">Email: {createdEmployee.email}</p>
                    <p className="text-sm text-green-700">
                      Temporary password: <code className="font-semibold">{createdEmployee.temporaryPassword}</code>
                    </p>
                    <button
                      type="button"
                      onClick={downloadCredentials}
                      className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
                    >
                      Download credentials CSV
                    </button>
                    <p className="mt-2 text-xs text-green-700">
                      Save this password now. It is returned only at account creation.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
