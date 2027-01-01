
import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Search, Plus, Pencil, X, Users, Building2,
  RefreshCw, CheckCircle2, UserRound, UserX,
  Mail, Phone, MapPin, ArrowUpRight, Filter,
  BriefcaseBusiness, ShieldCheck
} from 'lucide-react'
import api from '../services/api'
import './BusinessModules.css'

type Party = {
  id: number
  name: string
  email?: string
  phone?: string
  address?: string
  company_name?: string
  is_active: boolean
}

type Props = {
  type: 'customer' | 'supplier'
}

const emptyForm = {
  name: '',
  company_name: '',
  email: '',
  phone: '',
  address: '',
}

function PartyManagement({ type }: Props) {
  const isCustomer = type === 'customer'
  const endpoint = isCustomer ? '/customers/' : '/suppliers/'
  const title = isCustomer ? 'Customer Management' : 'Supplier Management'
  const singular = isCustomer ? 'Customer' : 'Supplier'
  const Icon = isCustomer ? Users : Building2

  const [records, setRecords] = useState<Party[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Party | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  let userRole = 'employee'
  try {
    userRole = JSON.parse(localStorage.getItem('user') || '{}').role || 'employee'
  } catch {
    userRole = 'employee'
  }

  const canManage = isCustomer
    ? ['admin', 'manager', 'employee'].includes(userRole)
    : ['admin', 'manager'].includes(userRole)

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true)
      const response = await api.get(endpoint, {
        params: { skip: 0, limit: 100 }
      })
      setRecords(
        Array.isArray(response.data)
          ? response.data
          : response.data.items || []
      )
      setError('')
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        `Unable to load ${singular.toLowerCase()}s.`
      )
    } finally {
      setLoading(false)
    }
  }, [endpoint, singular])

  useEffect(() => {
    loadRecords()
  }, [loadRecords])

  const filtered = useMemo(() => records.filter((item) => {
    const term = search.toLowerCase().trim()

    const matchesSearch =
      item.name.toLowerCase().includes(term) ||
      (item.company_name || '').toLowerCase().includes(term) ||
      (item.email || '').toLowerCase().includes(term) ||
      (item.phone || '').toLowerCase().includes(term) ||
      (item.address || '').toLowerCase().includes(term)

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && item.is_active) ||
      (statusFilter === 'inactive' && !item.is_active)

    return matchesSearch && matchesStatus
  }), [records, search, statusFilter])

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (item: Party) => {
    setEditing(item)
    setForm({
      name: item.name || '',
      company_name: item.company_name || '',
      email: item.email || '',
      phone: item.phone || '',
      address: item.address || '',
    })
    setError('')
    setModalOpen(true)
  }

  const saveRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      name: form.name.trim(),
      company_name: form.company_name.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
    }

    try {
      if (editing) {
        await api.put(`${endpoint}${editing.id}`, payload)
      } else {
        await api.post(endpoint, payload)
      }

      setModalOpen(false)
      setSuccess(
        `${singular} ${editing ? 'updated' : 'created'} successfully.`
      )
      await loadRecords()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        `Unable to save ${singular.toLowerCase()}.`
      )
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (item: Party) => {
    const action = item.is_active ? 'deactivate' : 'activate'

    try {
      await api.patch(`${endpoint}${item.id}/${action}`)
      setSuccess(`${singular} ${action}d successfully.`)
      await loadRecords()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to update status.')
    }
  }

  const activeCount = records.filter((item) => item.is_active).length
  const inactiveCount = records.length - activeCount
  const activePercentage = records.length
    ? Math.round((activeCount / records.length) * 100)
    : 0

  return (
    <div className={`business-page ${isCustomer ? 'customer-theme' : 'supplier-theme'}`}>
      <div className="business-glow business-glow-one" />
      <div className="business-glow business-glow-two" />

      {/* PAGE HEADING */}
      <div className="business-heading customer-heading">
        <div>
          <div className="customer-heading-kicker">
            <span className="customer-kicker-dot" />
            NEXUS WORKSPACE <span>/</span> RELATIONSHIPS
          </div>

          <h1>{title}</h1>

          <p>
            {isCustomer
              ? 'Build stronger connections. Keep every customer relationship organised.'
              : 'Manage your suppliers, contacts and business partnerships.'}
          </p>
        </div>

        <button className="business-refresh customer-refresh" onClick={loadRecords}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && !modalOpen && (
        <div className="business-alert error">
          {error}
          <button onClick={() => setError('')}><X size={15} /></button>
        </div>
      )}

      {success && (
        <div className="business-alert success">
          <CheckCircle2 size={16} />
          {success}
          <button onClick={() => setSuccess('')}><X size={15} /></button>
        </div>
      )}

      {/* DISTINCT SUMMARY CARDS */}
      <div className="business-stats customer-stats">

        {/* TOTAL */}
        <motion.div
          className="customer-stat-card customer-stat-total"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .45 }}
        >
          <div className="customer-stat-top">
            <div className="customer-stat-icon total-icon">
              <Users size={21} />
            </div>
            <span className="customer-stat-tag">OVERVIEW</span>
          </div>

          <div className="customer-stat-main">
            <div>
              <span className="customer-stat-label">Total {singular}s</span>
              <strong>{records.length.toString().padStart(2, '0')}</strong>
            </div>
            <div className="customer-total-illustration">
              <UserRound size={27} />
              <UserRound size={22} />
              <UserRound size={18} />
            </div>
          </div>

          <div className="customer-stat-bottom">
            <span>Registered business relationships</span>
            <ArrowUpRight size={16} />
          </div>
        </motion.div>

        {/* ACTIVE */}
        <motion.div
          className="customer-stat-card customer-stat-active"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .45, delay: .08 }}
        >
          <div className="customer-active-decoration">
            <CheckCircle2 size={74} />
          </div>

          <div className="customer-stat-top">
            <div className="customer-stat-icon active-icon">
              <ShieldCheck size={21} />
            </div>
            <span className="customer-live-indicator">
              <span /> LIVE
            </span>
          </div>

          <div className="customer-stat-main">
            <div>
              <span className="customer-stat-label">Active {singular}s</span>
              <strong>{activeCount.toString().padStart(2, '0')}</strong>
            </div>
          </div>

          <div className="customer-progress-track">
            <div style={{ width: `${activePercentage}%` }} />
          </div>

          <div className="customer-stat-bottom">
            <span>{activePercentage}% of total records</span>
            <span className="customer-stat-percentage">{activePercentage}%</span>
          </div>
        </motion.div>

        {/* INACTIVE */}
        <motion.div
          className="customer-stat-card customer-stat-inactive"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .45, delay: .16 }}
        >
          <div className="customer-stat-top">
            <div className="customer-stat-icon inactive-icon">
              <UserX size={21} />
            </div>
            <span className="customer-inactive-label">NEEDS ATTENTION</span>
          </div>

          <div className="customer-stat-main">
            <div>
              <span className="customer-stat-label">Inactive {singular}s</span>
              <strong>{inactiveCount.toString().padStart(2, '0')}</strong>
            </div>
            <div className="customer-inactive-ring">
              <span>{inactiveCount}</span>
            </div>
          </div>

          <div className="customer-stat-bottom">
            <span>Not currently active</span>
            <span className="customer-inactive-dot" />
          </div>
        </motion.div>
      </div>

      {/* DIRECTORY */}
      <section className="business-panel customer-directory">
        <div className="customer-directory-heading">
          <div className="customer-directory-title">
            <div className="customer-directory-symbol">
              <BriefcaseBusiness size={20} />
            </div>
            <div>
              <span className="customer-section-eyebrow">RELATIONSHIP DIRECTORY</span>
              <h2>All {singular}s</h2>
              <p>View and manage your registered {singular.toLowerCase()} records.</p>
            </div>
          </div>

          {canManage && (
            <button className="business-primary-btn customer-add-btn" onClick={openAdd}>
              <Plus size={17} />
              Add {singular}
            </button>
          )}
        </div>

        <div className="customer-directory-divider" />

        <div className="business-filters customer-filters">
          <div className="business-search customer-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search by name, email, phone or address...`}
            />
            {search && (
              <button
                className="customer-clear-search"
                onClick={() => setSearch('')}
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="customer-filter-select">
            <Filter size={15} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="customer-record-count">
            <span>{filtered.length}</span>
            {filtered.length === 1 ? 'record' : 'records'}
          </div>
        </div>

        <div className="business-table-wrap customer-table-wrap">
          <table className="business-table customer-table">
            <thead>
              <tr>
                <th>{singular} Details</th>
                <th>Contact Information</th>
                <th>Phone</th>
                <th>Location</th>
                <th>Status</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="business-empty">
                    <div className="customer-loading">
                      <RefreshCw size={19} />
                      Loading {singular.toLowerCase()} records...
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="business-empty">
                    <div className="customer-no-records">
                      <Users size={30} />
                      <strong>No {singular.toLowerCase()} records found</strong>
                      <span>Try changing your search or status filter.</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="business-name-cell customer-name-cell">
                      <div className="business-avatar customer-avatar">
                        {item.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <strong>{item.name}</strong>
                        <small>
                          {item.company_name || `${singular} ID #${item.id}`}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="customer-contact-cell">
                      <Mail size={14} />
                      <span>{item.email || 'Not provided'}</span>
                    </div>
                  </td>

                  <td>
                    <div className="customer-contact-cell">
                      <Phone size={14} />
                      <span>{item.phone || 'Not provided'}</span>
                    </div>
                  </td>

                  <td>
                    <div className="customer-contact-cell customer-location-cell">
                      <MapPin size={14} />
                      <span>{item.address || 'Not provided'}</span>
                    </div>
                  </td>

                  <td>
                    <span className={`business-status customer-status ${item.is_active ? 'active' : 'inactive'}`}>
                      <span />
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  {canManage && (
                    <td>
                      <div className="business-row-actions customer-actions">
                        <button
                          title={`Edit ${singular}`}
                          onClick={() => openEdit(item)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          title={item.is_active ? 'Deactivate' : 'Activate'}
                          onClick={() => toggleStatus(item)}
                        >
                          {item.is_active
                            ? <X size={15} />
                            : <CheckCircle2 size={15} />}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="customer-table-footer">
          <span>
            Showing <strong>{filtered.length}</strong> of{' '}
            <strong>{records.length}</strong> {singular.toLowerCase()} records
          </span>
          <span className="customer-footer-secure">
            <ShieldCheck size={14} /> NEXUS Secure Records
          </span>
        </div>
      </section>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="business-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false)
          }}
        >
          <motion.div
            className="business-modal customer-modal"
            initial={{ opacity: 0, y: 20, scale: .98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: .22 }}
          >
            <div className="business-modal-head customer-modal-head">
              <div className="customer-modal-title">
                <div className="customer-modal-icon">
                  {editing ? <Pencil size={21} /> : <Plus size={22} />}
                </div>
                <div>
                  <span className="business-kicker">NEXUS WORKSPACE / DIRECTORY</span>
                  <h2>{editing ? `Edit ${singular}` : `Add ${singular}`}</h2>
                  <p>
                    {editing
                      ? `Update ${singular.toLowerCase()} contact information.`
                      : `Enter the details to register a new ${singular.toLowerCase()}.`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                title="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form className="business-form customer-form" onSubmit={saveRecord}>
              <div className="customer-form-section-title">
                <UserRound size={16} />
                Basic Information
              </div>

              <label className="full">
                {singular} Name <span className="customer-required">*</span>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={`${singular} full name`}
                />
              </label>

              <label className="full">
                Company Name
                <input
                  maxLength={150}
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  placeholder="Company name (optional)"
                />
              </label>

              <div className="customer-form-section-title">
                <Phone size={16} />
                Contact Information
              </div>

              <label>
                Email Address
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                />
              </label>

              <label>
                Phone Number
                <input
                  maxLength={20}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone number"
                />
              </label>

              <label className="full">
                Address
                <textarea
                  maxLength={500}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Enter complete business address"
                />
              </label>

              {error && <p className="business-form-error">{error}</p>}

              <div className="business-form-footer">
                <button
                  type="button"
                  className="business-secondary-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  className="business-primary-btn customer-save-btn"
                >
                  {saving
                    ? 'Saving...'
                    : editing
                      ? 'Save Changes'
                      : `Create ${singular}`}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export function Customers() {
  return <PartyManagement type="customer" />
}

export function Suppliers() {
  return <PartyManagement type="supplier" />
}
