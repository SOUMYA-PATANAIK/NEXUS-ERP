
import { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Building2,
  Boxes,
  Tags,
  UserRound,
  Truck,
  ShoppingCart,
  Receipt,
  ChartNoAxesCombined,
  ChevronDown,
  LogOut,
  Globe,
  UserCircle,
  Menu,
  Search,
  Bell,
  Settings,
  PanelLeftOpen,
} from 'lucide-react'
import './AppNavbar.css'

interface UserData {
  full_name?: string
  name?: string
  email?: string
  role?: string
}

const navigation = [
  { label: 'Dashboard', path: '/app', icon: LayoutDashboard, end: true },
  { label: 'User Management', path: '/app/employees', icon: UserRound },
  { label: 'Employee Management', path: '/app/employees', icon: Users },
  { label: 'Department Management', path: '/app/departments', icon: Building2 },
  { label: 'Product Management', path: '/app/inventory', icon: Boxes },
  { label: 'Category Management', path: '/app/categories', icon: Tags },
  { label: 'Customer Management', path: '/app/customers', icon: UserRound },
  { label: 'Supplier Management', path: '/app/suppliers', icon: Truck },
  { label: 'Purchase Management', path: '/app/purchases', icon: ShoppingCart },
  { label: 'Sales Management', path: '/app/sales-invoices', icon: Receipt },
  { label: 'Invoice Details', path: '/app/sales-invoices', icon: Receipt },
  { label: 'Reports', path: '/app/reports', icon: ChartNoAxesCombined },
]

function getModuleTheme(path: string) {
  if (path.startsWith('/app/departments')) return 'departments'
  if (path.startsWith('/app/inventory')) return 'inventory'
  if (path.startsWith('/app/categories')) return 'categories'
  if (path.startsWith('/app/customers')) return 'customers'
  if (path.startsWith('/app/suppliers')) return 'suppliers'
  if (path.startsWith('/app/purchases')) return 'purchases'
  if (path.startsWith('/app/sales-invoices')) return 'sales'
  if (path.startsWith('/app/reports')) return 'reports'
  if (path.startsWith('/app/employees')) return 'employees'

  return 'dashboard'
}

export default function AppNavbar() {
  const navigate = useNavigate()
  const location = useLocation()

  const [profileOpen, setProfileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [search, setSearch] = useState('')

  const moduleTheme = getModuleTheme(location.pathname)

  let user: UserData = {}

  try {
    user = JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    user = {}
  }

  const name = user.full_name || user.name || 'Admin'
  const email = user.email || ''
  const role = user.role || 'Admin'

  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/login', { replace: true })
  }

  const handleSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return

    const value = search.toLowerCase().trim()
    if (!value) return

    const match = navigation.find(item =>
      item.label.toLowerCase().includes(value)
    )

    if (match) {
      navigate(match.path)
      setSearch('')
    }
  }

  return (
    <div className="erp-navigation-shell" data-theme={moduleTheme}>

      {/* LEFT SIDEBAR */}
      <aside className={`erp-sidebar ${collapsed ? 'collapsed' : ''}`}>

        <div className="erp-brand">
          <div className="erp-brand-symbol">
            <Boxes size={27} />
          </div>

          {!collapsed && (
            <div className="erp-brand-text">
              <strong>
                NEXUS <span>ERP</span>
              </strong>
              <small>Enterprise Resource Planning</small>
            </div>
          )}
        </div>

        <nav className="erp-sidebar-nav">
          {!collapsed && (
            <span className="erp-sidebar-label">WORKSPACE</span>
          )}

          {navigation.map(item => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.label}
                to={item.path}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `erp-sidebar-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={19} strokeWidth={2} />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        {!collapsed && (
          <div className="erp-sidebar-footer">
            <div className="erp-sidebar-footer-mark">
              <Globe size={19} />
            </div>

            <div>
              <strong>NEXUS Workspace</strong>
              <small>Business management</small>
            </div>
          </div>
        )}
      </aside>

      {/* TOP NAVBAR */}
      <header className={`erp-topbar ${collapsed ? 'expanded' : ''}`}>

        <div className="erp-topbar-left">
          <button
            type="button"
            className="erp-icon-button erp-menu-button"
            onClick={() => setCollapsed(previous => !previous)}
            aria-label="Toggle sidebar"
          >
            {collapsed
              ? <PanelLeftOpen size={21} />
              : <Menu size={22} />
            }
          </button>

          <div className="erp-topbar-welcome">
            <strong>Welcome Back, {name} 👋</strong>
            <span>Manage your business operations in one place.</span>
          </div>
        </div>

        <div className="erp-topbar-search">
          <Search size={19} />

          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            onKeyDown={handleSearch}
            placeholder="Search employees, products, invoices..."
          />

          <kbd>Enter</kbd>
        </div>

        <div className="erp-topbar-actions">

          <button
            type="button"
            className="erp-icon-button"
            title="Notifications"
          >
            <Bell size={20} />
            <i className="erp-notification-dot" />
          </button>

          <button
            type="button"
            className="erp-icon-button"
            title="Settings"
            onClick={() => navigate('/app/reports')}
          >
            <Settings size={20} />
          </button>

          <div className="erp-profile-container">

            <button
              type="button"
              className="erp-profile-button"
              onClick={() => setProfileOpen(previous => !previous)}
            >
              <span className="erp-avatar">{initials || 'A'}</span>

              <span className="erp-profile-info">
                <strong>{name}</strong>
                <small>{role}</small>
              </span>

              <ChevronDown size={16} />
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  className="erp-dropdown-overlay"
                  onClick={() => setProfileOpen(false)}
                  aria-label="Close profile menu"
                />

                <div className="erp-profile-dropdown">

                  <div className="erp-dropdown-user">
                    <span className="erp-avatar">{initials || 'A'}</span>

                    <div>
                      <strong>{name}</strong>
                      <small>{email}</small>
                    </div>
                  </div>

                  <div className="erp-dropdown-role">
                    <span>Account role</span>
                    <strong>{role}</strong>
                  </div>

                  <button
                    type="button"
                    className="erp-dropdown-item"
                    onClick={() => setProfileOpen(false)}
                  >
                    <UserCircle size={17} />
                    My Profile
                  </button>

                  <button
                    type="button"
                    className="erp-dropdown-item erp-logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    Sign out
                  </button>

                </div>
              </>
            )}

          </div>
        </div>
      </header>

    </div>
  )
}
