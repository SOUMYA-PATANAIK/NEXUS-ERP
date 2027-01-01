import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import {
  Users, Wallet, Package, ShoppingCart, BarChart3, ChevronRight,
  Sparkles, TrendingUp, CalendarDays, Clock3, FileText,
  AlertTriangle, UserPlus, Plus, Receipt, Truck, Boxes,
} from 'lucide-react'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

type DashboardSummary = {
  hrm: {
    total_users: number
    total_employees: number
    active_employees: number
    total_departments: number
  }
  inventory: {
    total_products: number
    total_stock_units: number
    low_stock_products: number
    out_of_stock_products: number
  }
  parties: {
    total_customers: number
    total_suppliers: number
  }
  sales: {
    total_sales: number
    draft_sales: number
    pending_sales: number
    completed_sales: number
    total_revenue: number
  }
  purchases: {
    total_purchases: number
    pending_purchases: number
    received_purchases: number
    total_purchase_amount: number
  }
}

type Activity = {
  type: 'sale' | 'purchase'
  id: number
  reference: string
  party_id: number
  amount: number
  status: string
  created_at: string
}

type LowStockProduct = {
  id: number
  name: string
  sku: string
  unit: string
  stock_quantity: number
  reorder_level: number
  status: 'out_of_stock' | 'low_stock'
}

type CurrentUser = {
  full_name?: string
  name?: string
  email?: string
  role?: string
}

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0)

const shortTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`

  const days = Math.floor(hours / 24)
  return `${days} ${days === 1 ? 'day' : 'days'} ago`
}

function getCurrentUser(): CurrentUser {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    return {}
  }
}

/* INTERACTIVE ERP ROAD — KEEPING THE EXISTING ROAD DESIGN AND POSITIONS */
function RoadJourney({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const stops = [
    { label: 'Users', x: 220, y: 105, path: '/app/employees', symbol: 'U' },
    { label: 'Employees', x: 390, y: 65, path: '/app/employees', symbol: 'E' },
    { label: 'Departments', x: 570, y: 65, path: '/app/departments', symbol: 'D' },
    { label: 'Products', x: 770, y: 105, path: '/app/inventory', symbol: 'P' },
    { label: 'Categories', x: 825, y: 255, path: '/app/categories', symbol: 'C' },
    { label: 'Customers', x: 770, y: 365, path: '/app/customers', symbol: 'C' },
    { label: 'Suppliers', x: 570, y: 405, path: '/app/suppliers', symbol: 'S' },
    { label: 'Purchases', x: 390, y: 405, path: '/app/purchases', symbol: 'P' },
    { label: 'Sales', x: 220, y: 365, path: '/app/sales-invoices', symbol: 'S' },
    { label: 'Invoices', x: 105, y: 255, path: '/app/sales-invoices', symbol: 'I' },
  ]

  const roadPath =
    'M105 245 C75 145 160 105 280 135 C390 165 445 105 540 105 C665 105 760 125 850 175 C950 230 900 325 810 350 C700 385 640 345 535 355 C420 370 350 415 235 375 C125 340 80 310 105 245 Z'

  return (
    <div className="road-journey">
      <svg viewBox="0 0 1000 490" role="img"
        aria-label="Interactive NEXUS ERP module road"
        preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="road-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e8f7e9" />
            <stop offset="50%" stopColor="#c9edcf" />
            <stop offset="100%" stopColor="#e3f5e6" />
          </linearGradient>
          <linearGradient id="road-surface" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#394b4a" />
            <stop offset="100%" stopColor="#263c3b" />
          </linearGradient>
          <filter id="road-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="sign-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#315d4b" floodOpacity=".2" />
          </filter>
        </defs>

        <rect width="1000" height="490" rx="24" fill="url(#road-land)" />

        {[
          [75, 80], [135, 165], [920, 75], [945, 175],
          [80, 410], [910, 420], [300, 445], [700, 35],
          [860, 445], [170, 40],
        ].map(([x, y], i) => (
          <g key={i} opacity=".9">
            <ellipse cx={x} cy={y + 12} rx="19" ry="6" fill="#9bcda2" />
            <path d={`M${x} ${y + 10} V${y - 10}`} stroke="#795f42" strokeWidth="4" />
            <circle cx={x} cy={y - 17} r="15" fill="#399b61" />
            <circle cx={x - 8} cy={y - 10} r="9" fill="#65b96c" />
          </g>
        ))}

        <path d={roadPath} fill="none" stroke="#38d8bd"
          strokeWidth="78" opacity=".5" filter="url(#road-glow)" />
        <path d={roadPath} fill="none" stroke="#76d9ba" strokeWidth="76" />
        <path d={roadPath} fill="none" stroke="url(#road-surface)"
          strokeWidth="60" strokeLinecap="round" />
        <path d={roadPath} fill="none" stroke="#e6f3eb"
          strokeWidth="3" strokeDasharray="16 15" opacity=".9" />

        <g transform="translate(390 190)">
          <ellipse cx="110" cy="151" rx="145" ry="12" fill="#9ccda4" />
          <rect x="0" y="30" width="220" height="112" rx="9" fill="#80bba0" />
          <rect x="12" y="45" width="196" height="97" rx="5" fill="#d9eee0" />
          <rect x="78" y="75" width="64" height="67" fill="#0d7567" />
          <rect x="86" y="83" width="48" height="59" fill="#a7d9c4" />
          <rect x="25" y="58" width="40" height="40" rx="3" fill="#72b9ad" />
          <rect x="155" y="58" width="40" height="40" rx="3" fill="#72b9ad" />
          <path d="M0 45 L110 0 L220 45" fill="#287b6d" />
          <rect x="42" y="12" width="136" height="35" rx="5" fill="#075e55" />
          <text x="110" y="35" textAnchor="middle" fill="white"
            fontSize="18" fontWeight="800">NEXUS ERP</text>
          <rect x="0" y="142" width="220" height="8" rx="4" fill="#579d76" />
        </g>

        {stops.map((stop) => (
          <g key={stop.label}
            transform={`translate(${stop.x} ${stop.y})`}
            onClick={() => navigate(stop.path)}
            style={{ cursor: 'pointer' }}
            role="link"
            tabIndex={0}
            aria-label={`Open ${stop.label}`}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                navigate(stop.path)
              }
            }}>
            <path d="M0 40 V62" stroke="#12bca5" strokeWidth="5" strokeLinecap="round" />
            <circle cx="0" cy="63" r="8" fill="#20d9bd"
              stroke="#eafff8" strokeWidth="3" />
            <rect x="-67" y="-3" width="134" height="49" rx="15"
              fill="#ffffff" stroke="#a5e8d8" strokeWidth="2"
              filter="url(#sign-shadow)" />
            <circle cx="-43" cy="21" r="16" fill="#078b7c" />
            <text x="-43" y="27" fill="white" fontSize="17"
              fontWeight="800" textAnchor="middle">{stop.symbol}</text>
            <text x="-20" y="27" fill="#182f2b" fontSize="15"
              fontWeight="750">{stop.label}</text>
          </g>
        ))}

        <g transform="translate(95 185)">
          <rect width="105" height="42" rx="12" fill="#087e69"
            stroke="#a9f1ce" strokeWidth="3" />
          <text x="52" y="27" textAnchor="middle" fill="white"
            fontSize="17" fontWeight="800">▶ START</text>
        </g>
      </svg>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [currentUser] = useState<CurrentUser>(getCurrentUser)
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const displayName =
    currentUser.full_name?.trim() ||
    currentUser.name?.trim() ||
    currentUser.email?.split('@')[0] ||
    'Admin'

  const displayRole = currentUser.role
    ? currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)
    : 'Admin'

  useEffect(() => {
    let active = true

    const loadDashboard = async () => {
      setLoading(true)
      setError('')

      const results = await Promise.allSettled([
        api.get('/dashboard/summary'),
        api.get('/dashboard/low-stock?limit=5'),
        api.get('/dashboard/recent-activities?limit=6'),
      ])

      if (!active) return

      const [summaryResult, stockResult, activityResult] = results

      if (summaryResult.status === 'fulfilled') {
        setSummary(summaryResult.value.data)
      } else {
        setError(
          summaryResult.reason?.response?.status === 403
            ? 'Dashboard access is not available for this account.'
            : 'Unable to load dashboard summary. Please check the backend connection.',
        )
      }

      if (stockResult.status === 'fulfilled') {
        setLowStock(stockResult.value.data.items || [])
      }

      if (activityResult.status === 'fulfilled') {
        setActivities(activityResult.value.data.activities || [])
      }

      setLoading(false)
    }

    loadDashboard()
    return () => { active = false }
  }, [])

  const statCards = useMemo(() => [
    {
      title: 'Total Revenue',
      value: money(summary?.sales.total_revenue || 0),
      note: 'Completed sales revenue',
      icon: Wallet,
      tone: 'green',
    },
    {
      title: 'Total Employees',
      value: String(summary?.hrm.total_employees ?? 0),
      note: 'Across all departments',
      icon: Users,
      tone: 'blue',
    },
    {
      title: 'Inventory Products',
      value: String(summary?.inventory.total_products ?? 0),
      note: `${summary?.inventory.total_stock_units ?? 0} total stock units`,
      icon: Package,
      tone: 'purple',
    },
    {
      title: 'Pending Orders',
      value: String(
        (summary?.sales.pending_sales ?? 0) +
        (summary?.purchases.pending_purchases ?? 0),
      ),
      note: 'Pending sales and purchases',
      icon: ShoppingCart,
      tone: 'orange',
    },
  ], [summary])

  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const totalRevenue = summary?.sales.total_revenue || 0
  const totalPurchase = summary?.purchases.total_purchase_amount || 0
  const purchaseWidth = totalPurchase
    ? Math.min(100, (totalPurchase / Math.max(totalRevenue, totalPurchase, 1)) * 100)
    : 0

  return (
    <motion.div className="dashboard page-enter"
      variants={container} initial="hidden" animate="show">
      <style>{`
        .dashboard {
          width:100%; min-width:0; min-height:calc(100vh - 82px);
          padding:20px 22px 26px; margin:0; box-sizing:border-box;
          overflow-x:hidden; color:#17352b; background:#edf7f0;
          font-family:inherit;
        }
        .dashboard * { box-sizing:border-box; }
        .dashboard .dash-intro {
          display:flex; justify-content:space-between; align-items:center;
          gap:15px; margin:0 0 16px; padding:2px 3px;
        }
        .dashboard .intro-label {
          display:flex; align-items:center; gap:7px; color:#087e69;
          font-size:11px; font-weight:900; letter-spacing:1.3px;
        }
        .dashboard .dash-intro h1 {
          margin:7px 0 5px; color:#153b30; font-size:clamp(22px,2.4vw,30px);
          font-weight:900; letter-spacing:-.7px;
        }
        .dashboard .dash-intro h1 span { color:#078b75; }
        .dashboard .dash-intro p {
          margin:0; color:#526c60; font-size:13px; font-weight:700;
        }
        .dashboard .intro-meta {
          display:flex; flex-wrap:wrap; gap:15px; margin-top:11px;
          color:#526c60; font-size:11px; font-weight:800;
        }
        .dashboard .intro-meta span { display:flex; align-items:center; gap:6px; }
        .dashboard .workspace-active {
          display:inline-flex; align-items:center; gap:7px;
          padding:8px 12px; border:1px solid #c7e5d2; border-radius:20px;
          color:#087e69; background:#e1f3e7; font-weight:850;
        }
        .dashboard .workspace-active i {
          width:7px; height:7px; background:#13a56f; border-radius:50%;
        }
        .dashboard .stats-grid {
          display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
          gap:12px; margin-bottom:17px;
        }
        .dashboard .stat-card {
          min-width:0; padding:15px 16px; background:#fff;
          border:1px solid #dcebe1; border-radius:14px;
          box-shadow:0 4px 15px #255c3a0b;
        }
        .dashboard .stat-top { display:flex; justify-content:space-between; align-items:center; }
        .dashboard .stat-icon {
          display:grid; place-items:center; width:39px; height:39px;
          border-radius:11px;
        }
        .dashboard .tone-green .stat-icon { color:#07866c; background:#dcf4e9; }
        .dashboard .tone-blue .stat-icon { color:#2475ca; background:#e2f0ff; }
        .dashboard .tone-purple .stat-icon { color:#7954c9; background:#eee8ff; }
        .dashboard .tone-orange .stat-icon { color:#d17a19; background:#fff0db; }
        .dashboard .stat-title {
          margin:11px 0 5px; color:#50665a; font-size:11px; font-weight:850;
        }
        .dashboard .stat-card h2 {
          margin:0; color:#17392c; font-size:clamp(19px,2vw,25px);
          font-weight:950; letter-spacing:-.5px; overflow-wrap:anywhere;
        }
        .dashboard .stat-note {
          margin:5px 0 0; color:#71867a; font-size:10px; font-weight:700;
        }
        .dashboard .main-dashboard-grid {
          display:grid; grid-template-columns:minmax(0,1fr) 285px;
          gap:15px; align-items:stretch; margin-bottom:18px;
        }
        .dashboard .road-column { min-width:0; }
        .dashboard .road-heading { margin:2px 0 12px; }
        .dashboard .section-eyebrow {
          color:#07836d; font-size:10px; font-weight:950; letter-spacing:1.3px;
        }
        .dashboard .road-heading h2 {
          margin:5px 0 4px; color:#17392c; font-size:22px; font-weight:950;
        }
        .dashboard .road-heading p {
          margin:0; color:#5b7164; font-size:11px; font-weight:700;
        }
        .dashboard .road-journey {
          width:100%; max-width:100%; min-width:0; overflow:hidden;
          border-radius:19px; background:#dff2e4;
          border:1px solid #cce7d4;
          box-shadow:0 8px 25px rgba(30,105,72,.08);
        }
        .dashboard .road-journey svg {
          display:block; width:100%; height:auto; max-width:100%;
        }
        .dashboard .road-journey g[role="link"] { outline:none; transition:filter .2s ease; }
        .dashboard .road-journey g[role="link"]:hover {
          filter:brightness(1.07) drop-shadow(0 5px 7px rgba(0,100,80,.2));
        }
        .dashboard .road-journey g[role="link"]:focus-visible {
          filter:drop-shadow(0 0 5px #087e69);
        }
        .dashboard .side-stack { display:flex; flex-direction:column; gap:13px; min-width:0; }
        .dashboard .panel {
          min-width:0; padding:16px; background:#fff;
          border:1px solid #dcebe1; border-radius:15px;
          box-shadow:0 4px 15px #255c3a0b;
        }
        .dashboard .panel-heading {
          display:flex; align-items:center; justify-content:space-between; gap:8px;
        }
        .dashboard .panel-heading h3 {
          margin:5px 0 0; color:#17392c; font-size:15px; font-weight:950;
        }
        .dashboard .view-all {
          padding:0; border:0; color:#07836d; background:none;
          font-size:10px; font-weight:900; cursor:pointer;
        }
        .dashboard .activity-list { margin-top:8px; }
        .dashboard .activity-item {
          display:flex; align-items:flex-start; gap:9px;
          padding:10px 0; border-bottom:1px solid #edf3ef;
        }
        .dashboard .activity-item:last-child { border-bottom:0; padding-bottom:0; }
        .dashboard .activity-icon {
          display:grid; place-items:center; flex-shrink:0; width:34px; height:34px;
          color:#087e69; background:#e5f5eb; border-radius:9px;
        }
        .dashboard .activity-content { flex:1; min-width:0; }
        .dashboard .activity-content strong {
          display:block; color:#203b2e; font-size:10px; font-weight:900;
        }
        .dashboard .activity-content p {
          margin:4px 0; color:#5e7466; font-size:9px; font-weight:700;
          overflow-wrap:anywhere;
        }
        .dashboard .activity-content span {
          display:flex; align-items:center; gap:4px;
          color:#87968c; font-size:9px; font-weight:750;
        }
        .dashboard .activity-item > b {
          color:#087e69; font-size:10px; font-weight:950; white-space:nowrap;
        }
        .dashboard .quick-actions {
          display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
          gap:9px; margin-top:13px;
        }
        .dashboard .quick-action {
          min-height:77px; display:flex; flex-direction:column;
          align-items:center; justify-content:center; gap:7px;
          padding:10px 5px; border:1px solid #e1eee5; border-radius:12px;
          color:#087e69; background:#eff9f2; cursor:pointer;
          font-size:10px; font-weight:900; transition:transform .2s,background .2s;
        }
        .dashboard .quick-action:hover { transform:translateY(-2px); background:#e0f4e7; }
        .dashboard .quick-action:nth-child(2) { color:#3974c4; background:#edf5ff; }
        .dashboard .quick-action:nth-child(3) { color:#d17a19; background:#fff5e8; }
        .dashboard .quick-action:nth-child(4) { color:#7356c5; background:#f2edff; }
        .dashboard .financial-grid {
          display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);
          gap:14px; margin-bottom:16px;
        }
        .dashboard .financial-panel { padding:19px; }
        .dashboard .revenue-total {
          margin:15px 0 4px; color:#17392c; font-size:27px; font-weight:950;
        }
        .dashboard .revenue-caption {
          color:#07836d; font-size:11px; font-weight:850;
        }
        .dashboard .financial-row {
          display:flex; justify-content:space-between; gap:12px;
          margin:16px 0 7px; color:#536c5d; font-size:11px; font-weight:800;
        }
        .dashboard .financial-row strong { color:#17392c; font-weight:950; }
        .dashboard .financial-track {
          height:9px; overflow:hidden; background:#e5f2e9; border-radius:20px;
        }
        .dashboard .financial-track i {
          display:block; height:100%; background:#078b70; border-radius:20px;
          transition:width .5s ease;
        }
        .dashboard .purchase-track i { background:#85bea0; }
        .dashboard .financial-note {
          margin:15px 0 0; color:#71867a; font-size:10px;
          font-weight:700; line-height:1.6;
        }
        .dashboard .insights-grid {
          display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
          gap:13px; margin-bottom:17px;
        }
        .dashboard .insight-card {
          display:flex; align-items:center; gap:12px; min-width:0;
          padding:16px; background:#fff; border:1px solid #dcebe1;
          border-radius:13px; cursor:pointer; transition:transform .2s,border-color .2s;
        }
        .dashboard .insight-card:hover { transform:translateY(-2px); border-color:#9bcdbb; }
        .dashboard .insight-icon {
          display:grid; place-items:center; flex-shrink:0; width:40px; height:40px;
          color:#087e69; background:#e5f5eb; border-radius:11px;
        }
        .dashboard .insight-card span {
          color:#07836d; font-size:9px; font-weight:950; letter-spacing:1px;
        }
        .dashboard .insight-card h3 {
          margin:5px 0; color:#17392c; font-size:12px; font-weight:950;
        }
        .dashboard .insight-card p {
          margin:0; color:#5e7466; font-size:10px; font-weight:700; line-height:1.5;
        }
        .dashboard .insight-arrow { flex-shrink:0; margin-left:auto; color:#087e69; }
        .dashboard .dashboard-message {
          margin:12px 0; color:#62796a; font-size:11px; font-weight:750;
        }
        .dashboard .dashboard-footer {
          display:flex; justify-content:space-between; gap:10px;
          padding-top:13px; border-top:1px solid #dcebe1;
          color:#71867a; font-size:10px; font-weight:800;
        }
        @media(max-width:1150px) {
          .dashboard .main-dashboard-grid { grid-template-columns:minmax(0,1fr) 260px; }
          .dashboard .stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        @media(max-width:900px) {
          .dashboard .main-dashboard-grid { grid-template-columns:1fr; }
          .dashboard .side-stack { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        @media(max-width:650px) {
          .dashboard { padding:15px 12px 22px; }
          .dashboard .dash-intro { align-items:flex-start; }
          .dashboard .dash-intro h1 { font-size:22px; }
          .dashboard .workspace-active { display:none; }
          .dashboard .stats-grid { gap:8px; }
          .dashboard .stat-card { padding:12px; }
          .dashboard .stat-note { line-height:1.4; }
          .dashboard .side-stack,
          .dashboard .financial-grid,
          .dashboard .insights-grid { grid-template-columns:1fr; }
          .dashboard .road-heading h2 { font-size:18px; }
          .dashboard .activity-item > b { font-size:9px; }
        }
        @media(max-width:390px) {
          .dashboard .stats-grid { grid-template-columns:1fr 1fr; }
          .dashboard .stat-card h2 { font-size:18px; }
          .dashboard .stat-icon { width:33px; height:33px; }
        }
      `}</style>

      {/* TOP WELCOME AREA */}
      <motion.section variants={item} className="dash-intro">
        <div>
          <div className="intro-label"><Sparkles size={14} /> NEXUS ERP WORKSPACE</div>
          <h1>{getGreeting()}, <span>ERP {displayRole}</span>! ✦</h1>
          <p>Manage your entire business from a single platform.</p>
          <div className="intro-meta">
            <span><CalendarDays size={13} /> {today}</span>
            <span className="workspace-active"><i /> Workspace active</span>
            <span>{displayRole} Account</span>
          </div>
        </div>
      </motion.section>

      {error && <p className="dashboard-message" role="alert">{error}</p>}

      {/* TOP STATISTICS */}
      <motion.section variants={item} className="stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <motion.article className={`stat-card tone-${stat.tone}`}
              key={stat.title} whileHover={{ y: -3 }}>
              <div className="stat-top">
                <div className="stat-icon"><Icon size={19} /></div>
              </div>
              <p className="stat-title">{stat.title}</p>
              <h2>{loading ? '...' : stat.value}</h2>
              <p className="stat-note">{stat.note}</p>
            </motion.article>
          )
        })}
      </motion.section>

      {/* ROAD AND RIGHT SIDE PANELS */}
      <section className="main-dashboard-grid">
        <motion.div variants={item} className="road-column">
          <div className="road-heading">
            <span className="section-eyebrow">YOUR WORKSPACE</span>
            <h2>Explore the NEXUS journey</h2>
            <p>Select a module on the road to open its workspace.</p>
          </div>
          <RoadJourney navigate={navigate} />
        </motion.div>

        <div className="side-stack">
          <motion.section variants={item} className="panel">
            <div className="panel-heading">
              <div>
                <span className="section-eyebrow">WHAT'S HAPPENING</span>
                <h3>Recent Activities</h3>
              </div>
              <button className="view-all" onClick={() => navigate('/app/reports')}>
                View All
              </button>
            </div>

            <div className="activity-list">
              {loading && <p className="dashboard-message">Loading activities...</p>}
              {!loading && activities.length === 0 &&
                <p className="dashboard-message">No recent activities found.</p>}

              {activities.slice(0, 4).map((activity, index) => (
                <motion.div className="activity-item"
                  key={`${activity.type}-${activity.id ?? index}`}
                  initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }} transition={{ delay: index * 0.05 }}>
                  <div className="activity-icon">
                    {activity.type === 'sale' ? <Wallet size={16} /> : <ShoppingCart size={16} />}
                  </div>
                  <div className="activity-content">
                    <strong>{activity.type === 'sale' ? 'Sales activity' : 'Purchase activity'}</strong>
                    <p>{activity.reference} · Party ID: {activity.party_id} · {activity.status}</p>
                    <span><Clock3 size={10} /> {shortTime(activity.created_at)}</span>
                  </div>
                  <b>{money(activity.amount)}</b>
                </motion.div>
              ))}
            </div>
          </motion.section>

          <motion.section variants={item} className="panel">
            <div className="panel-heading">
              <div>
                <span className="section-eyebrow">SHORTCUTS</span>
                <h3>Quick Actions</h3>
              </div>
            </div>
            <div className="quick-actions">
              <button className="quick-action" onClick={() => navigate('/app/employees')}>
                <UserPlus size={22} /> Add User
              </button>
              <button className="quick-action" onClick={() => navigate('/app/inventory')}>
                <Boxes size={22} /> Add Product
              </button>
              <button className="quick-action" onClick={() => navigate('/app/purchases')}>
                <Truck size={22} /> Create Purchase
              </button>
              <button className="quick-action" onClick={() => navigate('/app/sales-invoices')}>
                <Receipt size={22} /> Create Invoice
              </button>
            </div>
          </motion.section>
        </div>
      </section>

      {/* FINANCIAL PERFORMANCE */}
      <section className="financial-grid">
        <motion.section variants={item} className="panel financial-panel">
          <span className="section-eyebrow">FINANCIAL PERFORMANCE</span>
          <h3 style={{ margin: '5px 0 0', fontSize: 17, fontWeight: 950 }}>
            Revenue overview
          </h3>
          <div className="revenue-total">{money(totalRevenue)}</div>
          <div className="revenue-caption"><TrendingUp size={13} /> Completed sales revenue</div>

          <div className="financial-row">
            <span>Sales revenue</span><strong>{money(totalRevenue)}</strong>
          </div>
          <div className="financial-track">
            <i style={{ width: totalRevenue ? '100%' : '0%' }} />
          </div>

          <div className="financial-row">
            <span>Purchase amount</span><strong>{money(totalPurchase)}</strong>
          </div>
          <div className="financial-track purchase-track">
            <i style={{ width: `${purchaseWidth}%` }} />
          </div>
          <p className="financial-note">
            Live totals from your ERP database. Monthly trend data is not available yet.
          </p>
        </motion.section>

        <motion.section variants={item} className="panel financial-panel">
          <span className="section-eyebrow">BUSINESS SNAPSHOT</span>
          <h3 style={{ margin: '5px 0 15px', fontSize: 17, fontWeight: 950 }}>
            Organization overview
          </h3>
          <div className="financial-row">
            <span>Total Customers</span><strong>{summary?.parties.total_customers ?? 0}</strong>
          </div>
          <div className="financial-row">
            <span>Total Suppliers</span><strong>{summary?.parties.total_suppliers ?? 0}</strong>
          </div>
          <div className="financial-row">
            <span>Total Departments</span><strong>{summary?.hrm.total_departments ?? 0}</strong>
          </div>
          <div className="financial-row">
            <span>Completed Sales</span><strong>{summary?.sales.completed_sales ?? 0}</strong>
          </div>
          <div className="financial-row">
            <span>Received Purchases</span><strong>{summary?.purchases.received_purchases ?? 0}</strong>
          </div>
        </motion.section>
      </section>

      {/* QUICK INSIGHTS */}
      <motion.section variants={item} className="insights-grid">
        <div className="insight-card" role="link" tabIndex={0}
          onClick={() => navigate('/app/inventory')}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              navigate('/app/inventory')
            }
          }}>
          <div className="insight-icon"><AlertTriangle size={18} /></div>
          <div>
            <span>INVENTORY ALERT</span>
            <h3>{summary?.inventory.low_stock_products ?? 0} products need attention</h3>
            <p>
              {lowStock.length
                ? lowStock.slice(0, 3).map(p => `${p.name} (${p.stock_quantity} ${p.unit})`).join(' · ')
                : 'No low-stock products right now.'}
            </p>
          </div>
          <ChevronRight size={18} className="insight-arrow" />
        </div>

        <div className="insight-card" role="link" tabIndex={0}
          onClick={() => navigate('/app/reports')}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              navigate('/app/reports')
            }
          }}>
          <div className="insight-icon"><FileText size={18} /></div>
          <div>
            <span>BUSINESS REPORTS</span>
            <h3>Your business at a glance</h3>
            <p>Review sales, purchases and overall business performance.</p>
          </div>
          <ChevronRight size={18} className="insight-arrow" />
        </div>
      </motion.section>

      <footer className="dashboard-footer">
        <span>NEXUS ERP Workspace</span>
        <span>Manage smarter. Work better.</span>
      </footer>
    </motion.div>
  )
}