
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import Login from './pages/Login'
import Signup from './pages/Signup'

import Dashboard from './pages/Dashboard'
import EmployeeDashboard from './pages/EmployeeDashboard'

import AppNavbar from './components/layout/AppNavbar'
import ProtectedRoute from './components/ProtectedRoute'

import Employees from './pages/Employees'
import Departments from './pages/Departments'
import Inventory from './pages/Inventory'
import Categories from './pages/Categories'
import { Customers, Suppliers } from './pages/Parties'
import Purchases from './pages/Purchases'
import Sales from './pages/Sales'
import Reports from './pages/Reports'

import './styles/landing.css'

function getRole(): string {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const role = user.role?.toLowerCase()

    // Compatibility with previously created accounts
    if (role === 'employee' || role === 'manager') {
      return 'user'
    }

    return role || ''
  } catch {
    return ''
  }
}

function RoleRoute({ allowed }: { allowed: string[] }) {
  const role = getRole()

  if (!role) {
    return <Navigate to="/login" replace />
  }

  if (!allowed.includes(role)) {
    return <Navigate to="/app" replace />
  }

  return <Outlet />
}

function RoleHome() {
  const role = getRole()

  if (role === 'admin') {
    return <Dashboard />
  }

  if (role === 'user') {
    return <EmployeeDashboard />
  }

  return <Navigate to="/login" replace />
}

function Workspace() {
  const role = getRole()

  return (
    <div className="workspace-page">
      {role === 'admin' && <AppNavbar />}

      <main className="workspace-content">
        <Routes>
          <Route index element={<RoleHome />} />

          {/* Admin-only modules */}
          <Route element={<RoleRoute allowed={['admin']} />}>
            <Route path="employees" element={<Employees />} />
            <Route path="departments" element={<Departments />} />
            <Route path="categories" element={<Categories />} />
            <Route path="customers" element={<Customers />} />
            <Route path="suppliers" element={<Suppliers />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="purchases" element={<Purchases />} />
            <Route path="sales-invoices" element={<Sales />} />
            <Route path="reports" element={<Reports />} />
          </Route>

          {/* User dashboard */}
          <Route element={<RoleRoute allowed={['user']} />}>
            <Route path="user" element={<EmployeeDashboard />} />
            <Route path="employee" element={<Navigate to="/app" replace />} />
          </Route>

          {/* Old manager URL redirects to role-based home */}
          <Route
            path="manager"
            element={<Navigate to="/app" replace />}
          />

          <Route
            path="admin"
            element={<Navigate to="/app" replace />}
          />

          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<Login />} />

      <Route path="/signup" element={<Signup />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/app/*" element={<Workspace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
