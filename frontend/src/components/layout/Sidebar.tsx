
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Users, Package, ShoppingCart,
  Receipt, Truck, Building2, BarChart3, Settings,
  ChevronDown, Boxes, Tags, Layers3, Sparkles
} from 'lucide-react'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard, color: 'purple', active: true },
  { label: 'Employees', icon: Users, color: 'blue' },
  { label: 'Departments', icon: Building2, color: 'orange' },
  { label: 'Inventory', icon: Package, color: 'green' },
  { label: 'Categories', icon: Tags, color: 'pink' },
  { label: 'Customers', icon: Users, color: 'cyan' },
  { label: 'Suppliers', icon: Truck, color: 'yellow' },
  { label: 'Purchases', icon: ShoppingCart, color: 'indigo' },
  { label: 'Sales & Invoices', icon: Receipt, color: 'red' },
  { label: 'Reports', icon: BarChart3, color: 'teal' },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <motion.div
          className="brand-icon"
          whileHover={{ rotate: -8, scale: 1.08 }}
        >
          <Boxes size={23} />
        </motion.div>
        <div className="brand-text">
          <h2>nexus<span>.</span></h2>
          <p>ENTERPRISE SUITE</p>
        </div>
      </div>

      <motion.div
        className="workspace"
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
      >
        <div className="workspace-avatar">
          <Layers3 size={19} />
        </div>
        <div className="workspace-info">
          <strong>My Organization</strong>
          <span>Enterprise workspace</span>
        </div>
        <ChevronDown size={16} className="workspace-arrow" />
      </motion.div>

      <div className="sidebar-section-heading">
        <span>WORKSPACE</span>
        <Sparkles size={13} />
      </div>

      <nav className="nav-list">
        {navigation.map((item, index) => {
          const Icon = item.icon

          return (
            <motion.button
              key={item.label}
              type="button"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.035 }}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.97 }}
              className={`nav-item ${item.active ? 'active' : ''}`}
            >
              <span className={`nav-icon-box ${item.color}`}>
                <Icon size={17} strokeWidth={1.9} />
              </span>
              <span className="nav-item-label">{item.label}</span>
              {item.active && (
                <motion.div
                  layoutId="active-nav"
                  className="active-indicator"
                />
              )}
            </motion.button>
          )
        })}
      </nav>

      <div className="sidebar-bottom">
        <button className="nav-item settings-item" type="button">
          <span className="nav-icon-box grey">
            <Settings size={17} />
          </span>
          <span className="nav-item-label">Settings</span>
        </button>

        <div className="sidebar-profile">
          <div className="profile-avatar">SP</div>
          <div className="profile-info">
            <strong>Soumya Patanaik</strong>
            <span>Administrator</span>
          </div>
          <span className="online-dot" />
        </div>

        <div className="sidebar-version">
          <span className="version-dot" />
          Nexus ERP · Workspace
        </div>
      </div>
    </aside>
  )
}
