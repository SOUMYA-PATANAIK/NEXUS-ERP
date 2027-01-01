
import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Plus, Users, Pencil, Power, X, UserRound,
  Building2, BriefcaseBusiness, Mail, Phone, CalendarDays,
  IndianRupee, RefreshCw, SlidersHorizontal
} from 'lucide-react'
import api from '../services/api'
import './Employees.css'

type Employee = {
  id: number
  employee_code: string
  full_name: string
  email: string
  phone: string | null
  department_id: number
  designation_id: number
  user_id: number | null
  joining_date: string | null
  salary: number | null
  status: string
}

type Department = { id: number; name: string }
type Designation = { id: number; name: string; department_id: number }

const emptyForm = {
  full_name: '',
  email: '',
  phone: '',
  department_id: '',
  designation_id: '',
  joining_date: '',
  salary: '',
}

function getArray<T>(data: any): T[] {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.data)) return data.data
  return []
}

function getError(error: any) {
  const detail = error?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((item: any) => item.msg).join(', ')
  }
  return detail || 'Something went wrong. Please try again.'
}

function getAvatarUrl(name: string) {
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(
    name
  )}&backgroundColor=e8f5e9`
}

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [designations, setDesignations] = useState<Designation[]>([])
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}')
    } catch {
      return {}
    }
  }, [])

  // Only Admin can manage employee records.
  const canManage =
    String(currentUser.role || '').toLowerCase() === 'admin'

  const loadEmployees = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = { limit: 100 }

      if (search.trim()) params.search = search.trim()
      if (departmentFilter) params.department_id = departmentFilter
      if (statusFilter) params.status = statusFilter

      const response = await api.get('/employees/', { params })
      setEmployees(getArray<Employee>(response.data))
    } catch (err) {
      setError(getError(err))
    } finally {
      setLoading(false)
    }
  }, [search, departmentFilter, statusFilter])

  const loadOptions = useCallback(async () => {
    try {
      const [departmentResponse, designationResponse] =
        await Promise.all([
          api.get('/departments/'),
          api.get('/designations/'),
        ])

      setDepartments(getArray<Department>(departmentResponse.data))
      setDesignations(getArray<Designation>(designationResponse.data))
    } catch {
      setDepartments([])
      setDesignations([])
    }
  }, [])

  useEffect(() => {
    loadOptions()
  }, [loadOptions])

  useEffect(() => {
    const timer = window.setTimeout(loadEmployees, 250)
    return () => window.clearTimeout(timer)
  }, [loadEmployees])

  const departmentName = (id: number) =>
    departments.find(item => item.id === id)?.name ||
    `Department #${id}`

  const designationName = (id: number) =>
    designations.find(item => item.id === id)?.name ||
    `Designation #${id}`

  const filteredDesignations = designations.filter(
    item =>
      !form.department_id ||
      item.department_id === Number(form.department_id)
  )

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (employee: Employee) => {
    setEditing(employee)
    setForm({
      full_name: employee.full_name,
      email: employee.email,
      phone: employee.phone || '',
      department_id: String(employee.department_id),
      designation_id: String(employee.designation_id),
      joining_date: employee.joining_date || '',
      salary:
        employee.salary == null ? '' : String(employee.salary),
    })
    setError('')
    setModalOpen(true)
  }

  const updateField = (
    field: keyof typeof emptyForm,
    value: string
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
      ...(field === 'department_id'
        ? { designation_id: '' }
        : {}),
    }))
  }

  const saveEmployee = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    setError('')

    if (!form.department_id || !form.designation_id) {
      setError('Please select a department and designation.')
      return
    }

    const payload: Record<string, any> = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      department_id: Number(form.department_id),
      designation_id: Number(form.designation_id),
      joining_date: form.joining_date || null,
      salary:
        form.salary === '' ? null : Number(form.salary),
    }

    setSaving(true)

    try {
      if (editing) {
        await api.put(`/employees/${editing.id}`, payload)
        setNotice('Employee details updated successfully.')
      } else {
        await api.post('/employees/', payload)
        setNotice('New employee added successfully.')
      }

      setModalOpen(false)
      await loadEmployees()
    } catch (err) {
      setError(getError(err))
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (employee: Employee) => {
    const action =
      employee.status === 'active' ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${employee.full_name}?`
    )

    if (!confirmed) return

    try {
      await api.patch(`/employees/${employee.id}/${action}`)
      setNotice(`Employee ${action}d successfully.`)
      await loadEmployees()
    } catch (err) {
      setError(getError(err))
    }
  }

  const activeCount = employees.filter(
    item => item.status === 'active'
  ).length

  const inactiveCount = employees.length - activeCount

  return (
    <div className="employees-page">

      {/* Page heading */}
      <motion.div
        className="employees-heading"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <span className="employees-kicker">
            NEXUS WORKSPACE / HUMAN RESOURCES
          </span>
          <h1>Employee Management</h1>
          <p>
            Manage your people, roles and employee records in one place.
          </p>
        </div>

        {canManage && (
          <button
            className="employee-primary-btn"
            onClick={openCreate}
          >
            <Plus size={18} /> Add Employee
          </button>
        )}
      </motion.div>

      {/* Notifications */}
      {notice && (
        <div className="employee-notice">
          {notice}
          <button onClick={() => setNotice('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="employee-error">
          {error}
          <button onClick={() => setError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Employee summary */}
      <div className="employee-stats">
        <motion.div
          className="employee-stat-card"
          whileHover={{ y: -4 }}
        >
          <div className="employee-stat-icon">
            <Users size={21} />
          </div>
          <div>
            <span>Total Employees</span>
            <strong>{employees.length}</strong>
          </div>
        </motion.div>

        <motion.div
          className="employee-stat-card"
          whileHover={{ y: -4 }}
        >
          <div className="employee-stat-icon green">
            <UserRound size={21} />
          </div>
          <div>
            <span>Active Employees</span>
            <strong>{activeCount}</strong>
          </div>
        </motion.div>

        <motion.div
          className="employee-stat-card"
          whileHover={{ y: -4 }}
        >
          <div className="employee-stat-icon orange">
            <Users size={21} />
          </div>
          <div>
            <span>Inactive Employees</span>
            <strong>{inactiveCount}</strong>
          </div>
        </motion.div>

        <motion.div
          className="employee-stat-card"
          whileHover={{ y: -4 }}
        >
          <div className="employee-stat-icon purple">
            <Building2 size={21} />
          </div>
          <div>
            <span>Departments</span>
            <strong>{departments.length}</strong>
          </div>
        </motion.div>
      </div>

      {/* Employee directory */}
      <section className="employee-table-panel">

        <div className="employee-panel-heading">
          <div>
            <h2>All Employees</h2>
            <p>
              View and manage your organization's employee directory.
            </p>
          </div>

          <button
            className="employee-refresh"
            onClick={loadEmployees}
            title="Refresh"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {/* Search and filters */}
        <div className="employee-filters">
          <div className="employee-search">
            <Search size={18} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search name, email or employee ID..."
            />
          </div>

          <div className="employee-filter-select">
            <SlidersHorizontal size={16} />
            <select
              value={departmentFilter}
              onChange={event =>
                setDepartmentFilter(event.target.value)
              }
            >
              <option value="">All Departments</option>
              {departments.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <select
            className="employee-status-filter"
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Employee table */}
        <div className="employee-table-wrap">
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>EMPLOYEE ID</th>
                <th>DEPARTMENT</th>
                <th>DESIGNATION</th>
                <th>JOINING DATE</th>
                <th>STATUS</th>
                {canManage && <th>ACTIONS</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={canManage ? 7 : 6}
                    className="employee-empty"
                  >
                    <RefreshCw
                      className="employee-spin"
                      size={22}
                    />
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 7 : 6}
                    className="employee-empty"
                  >
                    <Users size={30} />
                    <strong>No employees found</strong>
                    <span>
                      Try changing your filters or add a new employee.
                    </span>
                  </td>
                </tr>
              ) : (
                employees.map((employee, index) => (
                  <motion.tr
                    key={employee.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: Math.min(index * 0.025, 0.25),
                    }}
                  >
                    <td>
                      <div className="employee-person">

                        {/* Generated employee avatar */}
                        <div className="employee-avatar">
                          <img
                            src={getAvatarUrl(employee.full_name)}
                            alt={`${employee.full_name} avatar`}
                            loading="lazy"
                            onError={event => {
                              event.currentTarget.style.display = 'none'
                            }}
                          />
                        </div>

                        <div>
                          <strong>{employee.full_name}</strong>
                          <span>{employee.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="employee-code">
                        {employee.employee_code}
                      </span>
                    </td>

                    <td>
                      {departmentName(employee.department_id)}
                    </td>

                    <td>
                      {designationName(employee.designation_id)}
                    </td>

                    <td>
                      {employee.joining_date || '—'}
                    </td>

                    <td>
                      <span
                        className={`employee-status ${employee.status}`}
                      >
                        <i /> {employee.status}
                      </span>
                    </td>

                    {canManage && (
                      <td>
                        <div className="employee-actions">
                          <button
                            title="Edit employee"
                            onClick={() => openEdit(employee)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            title={
                              employee.status === 'active'
                                ? 'Deactivate'
                                : 'Activate'
                            }
                            onClick={() => toggleStatus(employee)}
                            className={
                              employee.status === 'active'
                                ? 'deactivate'
                                : 'activate'
                            }
                          >
                            <Power size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="employee-table-footer">
          Showing {employees.length} employee
          {employees.length === 1 ? '' : 's'}
        </div>
      </section>

      {/* Add / Edit Employee Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="employee-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setModalOpen(false)
              }
            }}
          >
            <motion.div
              className="employee-modal"
              initial={{ opacity: 0, y: 25, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15 }}
            >
              <div className="employee-modal-header">
                <div>
                  <span className="employees-kicker">
                    EMPLOYEE DIRECTORY
                  </span>
                  <h2>
                    {editing ? 'Edit Employee' : 'Add New Employee'}
                  </h2>
                  <p>
                    {editing
                      ? 'Update employee information.'
                      : 'Enter the details to create an employee record.'}
                  </p>
                </div>

                <button onClick={() => setModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={saveEmployee}>
                <div className="employee-form-grid">

                  <label>
                    <span>
                      <UserRound size={15} /> Full Name *
                    </span>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={form.full_name}
                      onChange={e =>
                        updateField('full_name', e.target.value)
                      }
                      placeholder="Enter full name"
                    />
                  </label>

                  <label>
                    <span>
                      <Mail size={15} /> Email Address *
                    </span>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={e =>
                        updateField('email', e.target.value)
                      }
                      placeholder="name@company.com"
                    />
                  </label>

                  <label>
                    <span>
                      <Phone size={15} /> Phone Number
                    </span>
                    <input
                      maxLength={20}
                      value={form.phone}
                      onChange={e =>
                        updateField('phone', e.target.value)
                      }
                      placeholder="+91 00000 00000"
                    />
                  </label>

                  <label>
                    <span>
                      <Building2 size={15} /> Department *
                    </span>
                    <select
                      required
                      value={form.department_id}
                      onChange={e =>
                        updateField('department_id', e.target.value)
                      }
                    >
                      <option value="">Select department</option>
                      {departments.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>
                      <BriefcaseBusiness size={15} /> Designation *
                    </span>
                    <select
                      required
                      value={form.designation_id}
                      onChange={e =>
                        updateField('designation_id', e.target.value)
                      }
                    >
                      <option value="">Select designation</option>
                      {filteredDesignations.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>
                      <CalendarDays size={15} /> Joining Date
                    </span>
                    <input
                      type="date"
                      value={form.joining_date}
                      onChange={e =>
                        updateField('joining_date', e.target.value)
                      }
                    />
                  </label>

                  <label>
                    <span>
                      <IndianRupee size={15} /> Salary
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.salary}
                      onChange={e =>
                        updateField('salary', e.target.value)
                      }
                      placeholder="Enter salary"
                    />
                  </label>
                </div>

                {error && (
                  <div className="employee-error employee-form-error">
                    {error}
                  </div>
                )}

                <div className="employee-modal-actions">
                  <button
                    type="button"
                    className="employee-cancel-btn"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="employee-primary-btn"
                    disabled={saving}
                  >
                    {saving
                      ? 'Saving...'
                      : editing
                        ? 'Save Changes'
                        : 'Create Employee'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
