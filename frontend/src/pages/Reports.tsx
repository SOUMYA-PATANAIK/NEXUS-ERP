import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  RefreshCw, Users, Package, ShoppingCart, Wallet,
  Truck, UserRound, AlertTriangle, Activity,
  Clock3, CheckCircle2, BarChart3, Boxes,
  ArrowUpRight, TrendingUp, Building2, ShieldCheck
} from 'lucide-react'
import api from '../services/api'
import './SalesReports.css'

type Summary = {
  hrm?: {
    total_users?: number
    total_employees?: number
    active_employees?: number
    total_departments?: number
  }
  inventory?: {
    total_products?: number
    total_stock_units?: number
    low_stock_products?: number
    out_of_stock_products?: number
  }
  parties?: {
    total_customers?: number
    total_suppliers?: number
  }
  sales?: {
    total_sales?: number
    draft_sales?: number
    pending_sales?: number
    completed_sales?: number
    total_revenue?: number
  }
  purchases?: {
    total_purchases?: number
    pending_purchases?: number
    received_purchases?: number
    total_purchase_amount?: number
  }
}

type LowStockItem = {
  id: number
  name: string
  sku?: string
  unit?: string
  stock_quantity: number
  reorder_level: number
  status?: string
}

type ActivityItem = {
  type: string
  id: number
  reference?: string
  party_id?: number
  amount?: number
  status?: string
  created_at?: string
}

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

const dateTime = (value?: string) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

function Reports() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [lowStock, setLowStock] = useState<LowStockItem[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReports = async () => {
    setLoading(true)
    setError('')

    try {
      const [summaryRes, stockRes, activityRes] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/dashboard/low-stock', { params: { skip: 0, limit: 8 } }),
        api.get('/dashboard/recent-activities', { params: { limit: 8 } }),
      ])

      setSummary(summaryRes.data)
      setLowStock(
        Array.isArray(stockRes.data)
          ? stockRes.data
          : stockRes.data?.items || []
      )
      setActivities(
        Array.isArray(activityRes.data)
          ? activityRes.data
          : activityRes.data?.activities || []
      )
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        'Unable to load reports. Please check your access permissions and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReports()
  }, [])

  const hrm = summary?.hrm || {}
  const inventory = summary?.inventory || {}
  const parties = summary?.parties || {}
  const sales = summary?.sales || {}
  const purchases = summary?.purchases || {}

  const activityIcon = (type: string) => {
    if (type === 'sale') return <Wallet size={18} />
    if (type === 'purchase') return <Truck size={18} />
    if (type === 'employee') return <Users size={18} />
    return <Package size={18} />
  }

  const activityTitle = (type: string) => {
    if (type === 'sale') return 'Sales transaction'
    if (type === 'purchase') return 'Purchase transaction'
    if (type === 'employee') return 'Employee activity'
    return 'Inventory activity'
  }

  const overviewCards = [
    {
      title: 'HUMAN RESOURCES',
      icon: <Users size={21} />,
      value: hrm.total_employees ?? 0,
      description: 'Total Employees',
      firstLabel: 'Active Employees',
      firstValue: hrm.active_employees ?? 0,
      secondLabel: 'Departments',
      secondValue: hrm.total_departments ?? 0,
      theme: 'hr',
    },
    {
      title: 'INVENTORY',
      icon: <Boxes size={21} />,
      value: inventory.total_products ?? 0,
      description: 'Total Products',
      firstLabel: 'Stock Units',
      firstValue: inventory.total_stock_units ?? 0,
      secondLabel: 'Low Stock Products',
      secondValue: inventory.low_stock_products ?? 0,
      theme: 'inventory',
    },
    {
      title: 'BUSINESS PARTIES',
      icon: <UserRound size={21} />,
      value: (parties.total_customers ?? 0) + (parties.total_suppliers ?? 0),
      description: 'Connected Parties',
      firstLabel: 'Customers',
      firstValue: parties.total_customers ?? 0,
      secondLabel: 'Suppliers',
      secondValue: parties.total_suppliers ?? 0,
      theme: 'parties',
    },
    {
      title: 'PURCHASES',
      icon: <Truck size={21} />,
      value: purchases.total_purchases ?? 0,
      description: 'Total Purchase Orders',
      firstLabel: 'Received',
      firstValue: purchases.received_purchases ?? 0,
      secondLabel: 'Pending',
      secondValue: purchases.pending_purchases ?? 0,
      theme: 'purchase',
    },
  ]

  return (
    <motion.div
      className="reports-page"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className="reports-orb reports-orb-one" />
      <div className="reports-orb reports-orb-two" />

      <div className="reports-content">

        {/* PAGE HEADER */}
        <header className="reports-header">
          <div className="reports-header-title">
            <span className="reports-eyebrow">
              <BarChart3 size={15} />
              BUSINESS INTELLIGENCE
            </span>
            <h1>Reports & Analytics</h1>
            <p>
              Monitor business performance and get a clear view of your operations.
            </p>
          </div>

          <button
            className="reports-refresh"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'reports-spinning' : ''} />
            {loading ? 'Refreshing...' : 'Refresh Reports'}
          </button>
        </header>

        {error && (
          <motion.div
            className="reports-error"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AlertTriangle size={18} />
            {error}
          </motion.div>
        )}

        {/* HERO */}
        <section className="reports-hero">
          <div className="reports-hero-content">
            <div className="reports-hero-tag">
              <span className="reports-live-dot" />
              YOUR BUSINESS AT A GLANCE
            </div>

            <h2>Performance Overview</h2>

            <p>
              Your business, your numbers, your growth — all in one place.
            </p>

            <div className="reports-hero-bottom">
              <div className="reports-hero-stat">
                <TrendingUp size={17} />
                <span>Live business insights</span>
              </div>
              <div className="reports-hero-stat">
                <ShieldCheck size={17} />
                <span>ERP database connected</span>
              </div>
            </div>
          </div>

          <div className="reports-hero-visual">
            <div className="reports-hero-circle reports-circle-back" />
            <div className="reports-hero-circle reports-circle-front">
              <BarChart3 size={47} />
            </div>
            <div className="reports-floating-icon reports-float-one">
              <Wallet size={20} />
            </div>
            <div className="reports-floating-icon reports-float-two">
              <Boxes size={20} />
            </div>
            <div className="reports-floating-icon reports-float-three">
              <TrendingUp size={20} />
            </div>
          </div>

          <div className="reports-hero-decoration">NEXUS</div>
        </section>

        {/* FINANCIAL PERFORMANCE */}
        <div className="reports-section-title">
          <div>
            <span className="reports-section-label">FINANCIAL PERFORMANCE</span>
            <h2>Revenue & Transactions</h2>
            <p>Track your financial activity and transaction status.</p>
          </div>
          <span className="reports-live-badge">
            <i /> LIVE DATA
          </span>
        </div>

        <section className="reports-financial-grid">
          <motion.div
            className="reports-financial-card revenue-card"
            whileHover={{ y: -5 }}
          >
            <div className="reports-card-top">
              <div className="reports-financial-icon">
                <Wallet size={21} />
              </div>
              <span className="reports-card-index">01</span>
            </div>
            <span className="reports-card-label">TOTAL REVENUE</span>
            <strong className="reports-financial-value">
              {loading ? '—' : money(sales.total_revenue || 0)}
            </strong>
            <div className="reports-card-footer">
              <span>Completed sales only</span>
              <ArrowUpRight size={17} />
            </div>
          </motion.div>

          <motion.div
            className="reports-financial-card sales-card"
            whileHover={{ y: -5 }}
          >
            <div className="reports-card-top">
              <div className="reports-financial-icon">
                <ShoppingCart size={21} />
              </div>
              <span className="reports-card-index">02</span>
            </div>
            <span className="reports-card-label">TOTAL SALES</span>
            <strong className="reports-financial-value">
              {loading ? '—' : sales.total_sales ?? 0}
            </strong>
            <div className="reports-card-footer">
              <span>{sales.completed_sales ?? 0} completed</span>
              <ArrowUpRight size={17} />
            </div>
          </motion.div>

          <motion.div
            className="reports-financial-card pending-card"
            whileHover={{ y: -5 }}
          >
            <div className="reports-card-top">
              <div className="reports-financial-icon">
                <Clock3 size={21} />
              </div>
              <span className="reports-card-index">03</span>
            </div>
            <span className="reports-card-label">PENDING SALES</span>
            <strong className="reports-financial-value">
              {loading ? '—' : sales.pending_sales ?? 0}
            </strong>
            <div className="reports-card-footer">
              <span>Awaiting completion</span>
              <ArrowUpRight size={17} />
            </div>
          </motion.div>

          <motion.div
            className="reports-financial-card purchase-card"
            whileHover={{ y: -5 }}
          >
            <div className="reports-card-top">
              <div className="reports-financial-icon">
                <Truck size={21} />
              </div>
              <span className="reports-card-index">04</span>
            </div>
            <span className="reports-card-label">PURCHASE AMOUNT</span>
            <strong className="reports-financial-value">
              {loading ? '—' : money(purchases.total_purchase_amount || 0)}
            </strong>
            <div className="reports-card-footer">
              <span>Received purchases</span>
              <ArrowUpRight size={17} />
            </div>
          </motion.div>
        </section>

        {/* BUSINESS OVERVIEW */}
        <div className="reports-section-title reports-overview-title">
          <div>
            <span className="reports-section-label">OPERATIONAL SUMMARY</span>
            <h2>Business Overview</h2>
            <p>A quick snapshot of your core business departments.</p>
          </div>
          <div className="reports-overview-mark">
            <Building2 size={21} />
            <span>WORKSPACE OVERVIEW</span>
          </div>
        </div>

        <section className="reports-overview-grid">
          {overviewCards.map((card, index) => (
            <motion.div
              className={`reports-overview-card ${card.theme}`}
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
              whileHover={{ y: -5 }}
            >
              <div className="reports-overview-top">
                <div className="reports-overview-icon">{card.icon}</div>
                <span className="reports-overview-number">
                  0{index + 1}
                </span>
              </div>

              <span className="reports-overview-category">{card.title}</span>

              <strong className="reports-overview-value">
                {loading ? '—' : card.value}
              </strong>

              <p className="reports-overview-description">
                {card.description}
              </p>

              <div className="reports-overview-divider" />

              <div className="reports-overview-detail">
                <span>{card.firstLabel}</span>
                <b>{card.firstValue}</b>
              </div>

              <div className="reports-overview-detail">
                <span>{card.secondLabel}</span>
                <b className={
                  card.theme === 'inventory' && Number(card.secondValue) > 0
                    ? 'reports-warning-value'
                    : ''
                }>
                  {card.secondValue}
                </b>
              </div>
            </motion.div>
          ))}
        </section>

        {/* LOWER DASHBOARD */}
        <section className="reports-bottom-grid">

          {/* LOW STOCK */}
          <div className="reports-panel reports-stock-panel">
            <div className="reports-panel-header">
              <div>
                <span className="reports-section-label">INVENTORY HEALTH</span>
                <h2>Low Stock Alerts</h2>
                <p>Products that need your attention.</p>
              </div>

              <div className="reports-panel-icon warning-panel-icon">
                <AlertTriangle size={20} />
              </div>
            </div>

            <div className="reports-panel-counter">
              <span>{lowStock.length}</span> items need attention
            </div>

            {loading ? (
              <div className="reports-empty">Loading inventory alerts...</div>
            ) : lowStock.length === 0 ? (
              <div className="reports-empty-state">
                <CheckCircle2 size={34} />
                <strong>Inventory looks good!</strong>
                <span>No low-stock products found.</span>
              </div>
            ) : (
              <div className="reports-stock-list">
                {lowStock.map((item, index) => {
                  const percentage = item.reorder_level > 0
                    ? Math.min(
                        100,
                        Math.max(0, (item.stock_quantity / item.reorder_level) * 100)
                      )
                    : 100

                  return (
                    <motion.div
                      className="reports-stock-item"
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.06 }}
                    >
                      <div className="reports-stock-product-icon">
                        <Package size={19} />
                      </div>

                      <div className="reports-stock-info">
                        <strong>{item.name}</strong>
                        <span>{item.sku || `Product #${item.id}`}</span>
                        <div className="reports-stock-progress">
                          <div
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>

                      <div className="reports-stock-quantity">
                        <strong>{item.stock_quantity} {item.unit || ''}</strong>
                        <span>Reorder at {item.reorder_level}</span>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>

          {/* RECENT ACTIVITIES */}
          <div className="reports-panel reports-activity-panel">
            <div className="reports-panel-header">
              <div>
                <span className="reports-section-label">LATEST UPDATES</span>
                <h2>Recent Activities</h2>
                <p>Latest transactions across your workspace.</p>
              </div>

              <div className="reports-panel-icon activity-panel-icon">
                <Activity size={20} />
              </div>
            </div>

            {loading ? (
              <div className="reports-empty">Loading activities...</div>
            ) : activities.length === 0 ? (
              <div className="reports-empty-state">
                <Activity size={34} />
                <strong>No recent activities</strong>
                <span>New business activity will appear here.</span>
              </div>
            ) : (
              <div className="reports-activity-list">
                {activities.map((activity, index) => (
                  <motion.div
                    className="reports-activity-item"
                    key={`${activity.type}-${activity.id}-${index}`}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.06 }}
                  >
                    <div className={`reports-activity-icon ${activity.type}`}>
                      {activityIcon(activity.type)}
                    </div>

                    <div className="reports-activity-info">
                      <strong>{activityTitle(activity.type)}</strong>
                      <span>{activity.reference || `Record #${activity.id}`}</span>
                      <small>{dateTime(activity.created_at)}</small>
                    </div>

                    <div className="reports-activity-amount">
                      {activity.amount != null ? money(activity.amount) : '—'}
                      <span className={`reports-status ${String(activity.status || '').toLowerCase()}`}>
                        {activity.status || 'Updated'}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="reports-footer">
          <div>
            <span className="reports-footer-symbol">
              <BarChart3 size={17} />
            </span>
            <strong>NEXUS WORKSPACE ANALYTICS</strong>
          </div>
          <span>Data sourced from your ERP records</span>
        </footer>
      </div>
    </motion.div>
  )
}

export default Reports