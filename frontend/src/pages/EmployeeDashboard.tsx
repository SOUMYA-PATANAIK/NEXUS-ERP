
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  UserRound, CalendarCheck, CalendarDays, ClipboardList,
  Wallet, Bell, Clock3, ArrowUpRight, ArrowRight,
  CheckCircle2, Sparkles, ShieldCheck, Mail, RefreshCw,
  BriefcaseBusiness, CircleHelp, Zap, TrendingUp
} from 'lucide-react'
import api from '../services/api'
import './RoleDashboard.css'

const services = [
  {
    title: 'Attendance',
    description: 'Manage your daily attendance and working hours.',
    icon: CalendarCheck,
    color: 'blue',
    tag: 'Daily tracking',
    route: 'attendance'
  },
  {
    title: 'Leave Management',
    description: 'Apply for leave and monitor approval status.',
    icon: CalendarDays,
    color: 'purple',
    tag: 'Leave requests',
    route: 'leave'
  },
  {
    title: 'My Tasks',
    description: 'Stay on top of your assigned work and deadlines.',
    icon: ClipboardList,
    color: 'orange',
    tag: 'Work management',
    route: 'tasks'
  },
  {
    title: 'Salary Details',
    description: 'View your salary information and payment records.',
    icon: Wallet,
    color: 'green',
    tag: 'Payroll',
    route: 'salary'
  }
]

export default function EmployeeDashboard() {
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
  const [profile, setProfile] = useState<any>(storedUser)
  const [loading, setLoading] = useState(false)
  const [activeTime, setActiveTime] = useState(new Date())
  const [selectedService, setSelectedService] = useState('')

  useEffect(() => {
    const timer = window.setInterval(() => setActiveTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const loadProfile = async () => {
    setLoading(true)
    try {
      const res = await api.get('/auth/me')
      setProfile(res.data)
      localStorage.setItem('user', JSON.stringify(res.data))
    } catch {
      setProfile(storedUser)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const name =
    profile?.full_name ||
    profile?.name ||
    storedUser?.full_name ||
    'Workspace User'

  const firstName = name.split(' ')[0]
  const email = profile?.email || storedUser?.email || 'Email not available'
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0])
    .join('')
    .toUpperCase()

  const formattedDate = activeTime.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  const formattedTime = activeTime.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

  const handleService = (route: string) => {
    setSelectedService(route)
    // Service screens will be connected to their backend modules.
  }

  return (
    <main className="user-workspace">

      {/* Top heading */}
      <motion.header
        className="uw-topbar"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <div className="uw-eyebrow">
            <span className="uw-live-dot" />
            PERSONAL WORKSPACE
          </div>
          <h1>My Workspace</h1>
          <p>Everything you need to manage your work in one place.</p>
        </div>

        <div className="uw-top-actions">
          <div className="uw-clock">
            <Clock3 size={16} />
            <div>
              <strong>{formattedTime}</strong>
              <span>{formattedDate}</span>
            </div>
          </div>
          <button className="uw-icon-btn" aria-label="Notifications">
            <Bell size={19} />
            <span />
          </button>
          <div className="uw-avatar-small">{initials || 'U'}</div>
        </div>
      </motion.header>

      {/* Welcome banner */}
      <motion.section
        className="uw-hero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="uw-hero-content">
          <div className="uw-hero-chip">
            <Sparkles size={14} /> YOUR PERSONAL SPACE
          </div>

          <h2>
            Good to see you,<br />
            <span>{firstName}!</span>
          </h2>

          <p>
            Your workspace is ready. Keep track of your activities,
            manage your requests and stay productive.
          </p>

          <div className="uw-hero-actions">
            <button
              className="uw-primary-btn"
              onClick={() => document.getElementById('uw-services')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Explore workspace <ArrowRight size={17} />
            </button>
            <span className="uw-secure-note">
              <ShieldCheck size={15} /> Secure employee access
            </span>
          </div>
        </div>

        <div className="uw-hero-art">
          <div className="uw-orbit uw-orbit-one" />
          <div className="uw-orbit uw-orbit-two" />
          <div className="uw-hero-glass">
            <div className="uw-art-icon"><BriefcaseBusiness size={31} /></div>
            <span>WORKSPACE</span>
            <strong>Stay organized.</strong>
            <div className="uw-art-bottom">
              <span><CheckCircle2 size={14} /> Your space</span>
              <span>● Active</span>
            </div>
          </div>
          <div className="uw-floating-icon uw-float-one"><Zap size={19} /></div>
          <div className="uw-floating-icon uw-float-two"><TrendingUp size={19} /></div>
        </div>

        <div className="uw-hero-decoration" />
      </motion.section>

      {/* Overview */}
      <section className="uw-overview">
        <div className="uw-section-heading">
          <div>
            <span className="uw-section-label">OVERVIEW</span>
            <h3>Your account at a glance</h3>
          </div>
          <button
            className="uw-refresh-btn"
            onClick={loadProfile}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'uw-spinning' : ''} />
            Refresh profile
          </button>
        </div>

        <div className="uw-overview-grid">
          <motion.div className="uw-info-card uw-profile-card" whileHover={{ y: -4 }}>
            <div className="uw-info-card-top">
              <span className="uw-info-icon profile-icon"><UserRound size={20} /></span>
              <span className="uw-card-kicker">MY PROFILE</span>
            </div>
            <div className="uw-profile-main">
              <div className="uw-profile-avatar">{initials || 'U'}</div>
              <div>
                <h4>{name}</h4>
                <p>Workspace User</p>
              </div>
            </div>
            <div className="uw-profile-email">
              <Mail size={15} />
              <span>{email}</span>
            </div>
          </motion.div>

          <motion.div className="uw-info-card uw-date-card" whileHover={{ y: -4 }}>
            <div className="uw-info-card-top">
              <span className="uw-info-icon date-icon"><CalendarDays size={20} /></span>
              <span className="uw-card-kicker">TODAY</span>
            </div>
            <h4>{activeTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</h4>
            <p>{activeTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric' })}</p>
            <div className="uw-card-bottom-note">
              <span className="uw-mini-dot" /> Workspace is available
            </div>
          </motion.div>

          <motion.div className="uw-info-card uw-status-card" whileHover={{ y: -4 }}>
            <div className="uw-info-card-top">
              <span className="uw-info-icon status-icon"><ShieldCheck size={20} /></span>
              <span className="uw-card-kicker">ACCOUNT STATUS</span>
            </div>
            <h4>Active</h4>
            <p>Your account is ready to use.</p>
            <div className="uw-card-bottom-note">
              <CheckCircle2 size={14} /> Access verified
            </div>
          </motion.div>
        </div>
      </section>

      {/* Services */}
      <section className="uw-services-section" id="uw-services">
        <div className="uw-section-heading">
          <div>
            <span className="uw-section-label">PERSONAL SERVICES</span>
            <h3>My work tools</h3>
            <p>Access the services available in your workspace.</p>
          </div>
          <span className="uw-service-count">04 SERVICES</span>
        </div>

        <div className="uw-services-grid">
          {services.map((service, index) => {
            const Icon = service.icon
            return (
              <motion.button
                key={service.route}
                className={`uw-service-card ${service.color} ${selectedService === service.route ? 'selected' : ''}`}
                onClick={() => handleService(service.route)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="uw-service-top">
                  <div className="uw-service-icon"><Icon size={23} /></div>
                  <span className="uw-service-arrow"><ArrowUpRight size={19} /></span>
                </div>
                <span className="uw-service-tag">{service.tag}</span>
                <h4>{service.title}</h4>
                <p>{service.description}</p>
                <div className="uw-service-footer">
                  <span>Open service</span>
                  <ArrowRight size={16} />
                </div>
              </motion.button>
            )
          })}
        </div>

        {selectedService && (
          <div className="uw-service-notice">
            <CircleHelp size={18} />
            <span>
              {services.find(item => item.route === selectedService)?.title}:
              backend module integration is the next step.
            </span>
            <button onClick={() => setSelectedService('')}>Dismiss</button>
          </div>
        )}
      </section>

      {/* Bottom section */}
      <section className="uw-bottom-grid">
        <div className="uw-bottom-card uw-activity-card">
          <div className="uw-bottom-heading">
            <div>
              <span className="uw-section-label">WORKSPACE</span>
              <h3>Stay in the loop</h3>
            </div>
            <span className="uw-heading-icon"><Bell size={19} /></span>
          </div>
          <div className="uw-empty-state">
            <div className="uw-empty-illustration"><CalendarCheck size={27} /></div>
            <strong>Your workspace, your progress.</strong>
            <p>Attendance, tasks and leave updates will appear here once their modules are connected.</p>
          </div>
        </div>

        <div className="uw-bottom-card uw-help-card">
          <div className="uw-help-decoration" />
          <div className="uw-help-icon"><CircleHelp size={22} /></div>
          <span className="uw-section-label">NEED ASSISTANCE?</span>
          <h3>We're here to help.</h3>
          <p>For account or workspace-related support, contact your system administrator.</p>
          <a href={`mailto:${email}`} className="uw-help-link">
            Contact support <ArrowUpRight size={16} />
          </a>
        </div>
      </section>

      <footer className="uw-footer">
        <span>© 2026 NEXUS WORKSPACE</span>
        <span><ShieldCheck size={14} /> Secure · Connected · Organized</span>
      </footer>
    </main>
  )
}
