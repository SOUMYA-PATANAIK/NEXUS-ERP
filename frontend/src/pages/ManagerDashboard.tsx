
import { motion } from 'framer-motion'
import {
  Users, Package, ShoppingCart, Truck,
  BarChart3, ArrowUpRight, ClipboardCheck
} from 'lucide-react'
import { Link } from 'react-router-dom'
import './RoleDashboard.css'

const items = [
  { title: 'Employees', desc: 'Coordinate your team', icon: Users, path: '/app/employees' },
  { title: 'Inventory', desc: 'Monitor stock availability', icon: Package, path: '/app/inventory' },
  { title: 'Sales', desc: 'Review sales and invoices', icon: ShoppingCart, path: '/app/sales-invoices' },
  { title: 'Purchases', desc: 'Monitor purchase operations', icon: Truck, path: '/app/purchases' },
  { title: 'Reports', desc: 'Review business performance', icon: BarChart3, path: '/app/reports' },
]

export default function ManagerDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  return (
    <div className="role-dashboard">
      <div className="role-topline">
        <div>
          <span className="role-eyebrow">NEXUS WORKSPACE / MANAGEMENT</span>
          <h1>Manager Workspace</h1>
          <p>Monitor daily operations and coordinate your team.</p>
        </div>
        <div className="role-avatar">
          {(user.full_name || 'M').charAt(0).toUpperCase()}
        </div>
      </div>

      <motion.section className="role-welcome manager-welcome"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}>
        <div>
          <span>MANAGEMENT PORTAL</span>
          <h2>Welcome back, {user.full_name || 'Manager'}!</h2>
          <p>Your operational overview, all in one place.</p>
        </div>
        <ClipboardCheck size={76} strokeWidth={1} />
      </motion.section>

      <div className="role-section-heading">
        <h2>Operations</h2>
        <p>Access your management workspaces</p>
      </div>

      <div className="role-card-grid">
        {items.map((item, index) => {
          const Icon = item.icon
          return (
            <motion.div className="role-feature-card" key={item.title}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}>
              <div className="role-icon"><Icon size={23} /></div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <Link className="role-card-footer" to={item.path}>
                <span>Open workspace</span>
                <ArrowUpRight size={17} />
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
