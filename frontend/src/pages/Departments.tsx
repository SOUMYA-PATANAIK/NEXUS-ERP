import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2, Users, BriefcaseBusiness, Plus, Search, RefreshCw,
  Pencil, Trash2, X, ChevronDown, ChevronRight, Network,
  Layers3, GitBranch, ShieldCheck, CirclePlus
} from 'lucide-react';
import api from '../services/api';
import './Departments.css';

type Department = {
  id: number;
  name: string;
  description?: string | null;
};

type Designation = {
  id: number;
  name: string;
  department_id: number;
  description?: string | null;
};

type FormType = 'department' | 'designation';

export default function Departments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<number[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formType, setFormType] = useState<FormType>('department');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = String(user.role || '').toLowerCase();
  const canManage = ['admin', 'manager'].includes(role);
  const canDelete = role === 'admin';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [deptRes, desigRes] = await Promise.all([
        api.get('/departments/'),
        api.get('/designations/')
      ]);

      const deptData = Array.isArray(deptRes.data)
        ? deptRes.data
        : deptRes.data?.items || deptRes.data?.departments || [];

      const desigData = Array.isArray(desigRes.data)
        ? desigRes.data
        : desigRes.data?.items || desigRes.data?.designations || [];

      setDepartments(deptData);
      setDesignations(desigData);
      setExpanded(deptData.map((d: Department) => d.id));
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to load organization data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return departments;

    return departments.filter(dept => {
      const related = designations.filter(
        d => d.department_id === dept.id
      );

      return (
        dept.name.toLowerCase().includes(query) ||
        (dept.description || '').toLowerCase().includes(query) ||
        related.some(d =>
          d.name.toLowerCase().includes(query) ||
          (d.description || '').toLowerCase().includes(query)
        )
      );
    });
  }, [departments, designations, search]);

  const totalDesignations = designations.length;

  const departmentsWithRoles = departments.filter(
    dept => designations.some(d => d.department_id === dept.id)
  ).length;

  const openAdd = (
    type: FormType,
    selectedDepartment?: number
  ) => {
    setFormType(type);
    setEditingId(null);
    setName('');
    setDescription('');
    setDepartmentId(
      selectedDepartment ? String(selectedDepartment) : ''
    );
    setError('');
    setModalOpen(true);
  };

  const openEditDepartment = (dept: Department) => {
    setFormType('department');
    setEditingId(dept.id);
    setName(dept.name);
    setDescription(dept.description || '');
    setDepartmentId('');
    setError('');
    setModalOpen(true);
  };

  const openEditDesignation = (item: Designation) => {
    setFormType('designation');
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description || '');
    setDepartmentId(String(item.department_id));
    setError('');
    setModalOpen(true);
  };

  const saveRecord = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError('Please enter a name.');
      return;
    }

    if (formType === 'designation' && !departmentId) {
      setError('Please select a department.');
      return;
    }

    setSaving(true);
    setError('');

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      ...(formType === 'designation'
        ? { department_id: Number(departmentId) }
        : {})
    };

    try {
      const endpoint =
        formType === 'department'
          ? '/departments/'
          : '/designations/';

      if (editingId !== null) {
        await api.put(`${endpoint}${editingId}`, payload);
      } else {
        await api.post(endpoint, payload);
      }

      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to save. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (
    type: FormType,
    id: number,
    recordName: string
  ) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${recordName}"?`
      )
    ) return;

    try {
      const endpoint =
        type === 'department'
          ? '/departments/'
          : '/designations/';

      await api.delete(`${endpoint}${id}`);
      await loadData();
    } catch (err: any) {
      window.alert(
        err.response?.data?.detail ||
        'Unable to delete this record. It may be linked to other records.'
      );
    }
  };

  const toggleDepartment = (id: number) => {
    setExpanded(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  };

  const expandAll = () => {
    setExpanded(
      expanded.length === filteredDepartments.length
        ? []
        : filteredDepartments.map(d => d.id)
    );
  };

  return (
    <div className="org-page">
      <div className="org-background-glow org-glow-one" />
      <div className="org-background-glow org-glow-two" />

      <main className="org-content">

        {/* PAGE HEADER */}
        <header className="org-header">
          <div className="org-header-copy">
            <div className="org-breadcrumb">
              <span>NEXUS WORKSPACE</span>
              <span className="org-breadcrumb-separator">/</span>
              <span>ORGANIZATION</span>
            </div>

            <div className="org-title-row">
              <div className="org-title-icon">
                <Network size={25} />
              </div>

              <div>
                <h1>Organization Structure</h1>
                <p>
                  Manage departments, define designations and organize
                  your workforce.
                </p>
              </div>
            </div>
          </div>

          {canManage && (
            <button
              className="org-primary-btn"
              onClick={() => openAdd('department')}
            >
              <Plus size={18} />
              Add Department
            </button>
          )}
        </header>

        {/* SUMMARY CARDS */}
        <section className="org-stats">

          <div className="org-stat org-stat-departments">
            <div className="org-stat-top">
              <span>Total Departments</span>
              <div className="org-stat-icon">
                <Building2 size={21} />
              </div>
            </div>

            <strong>{departments.length}</strong>
            <small>Organization units</small>

            <div className="org-stat-decoration">
              <Building2 size={75} />
            </div>
          </div>

          <div className="org-stat org-stat-designations">
            <div className="org-stat-top">
              <span>Total Designations</span>
              <div className="org-stat-icon">
                <BriefcaseBusiness size={21} />
              </div>
            </div>

            <strong>{totalDesignations}</strong>
            <small>Defined employee roles</small>

            <div className="org-stat-decoration">
              <Layers3 size={75} />
            </div>
          </div>

          <div className="org-stat org-stat-mapped">
            <div className="org-stat-top">
              <span>Departments with Roles</span>
              <div className="org-stat-icon">
                <GitBranch size={21} />
              </div>
            </div>

            <strong>{departmentsWithRoles}</strong>
            <small>Departments with designations</small>

            <div className="org-stat-decoration">
              <Network size={75} />
            </div>
          </div>

        </section>

        {/* ORGANIZATION PANEL */}
        <section className="org-map-panel">

          <div className="org-map-heading">
            <div>
              <div className="org-section-label">
                <span className="org-section-label-icon">
                  <Network size={15} />
                </span>
                ORGANIZATION MAPPING
              </div>

              <h2>Department Hierarchy</h2>

              <p>
                Explore departments and their assigned designations.
              </p>
            </div>

            <div className="org-map-tools">
              <button
                className="org-expand-btn"
                onClick={expandAll}
              >
                <Layers3 size={16} />
                {expanded.length === filteredDepartments.length
                  ? 'Collapse All'
                  : 'Expand All'}
              </button>

              <button
                className="org-refresh-btn"
                onClick={loadData}
                title="Refresh organization data"
                disabled={loading}
              >
                <RefreshCw
                  size={17}
                  className={loading ? 'org-spin' : ''}
                />
              </button>
            </div>
          </div>

          {/* SEARCH */}
          <div className="org-map-toolbar">
            <div className="org-search">
              <Search size={18} />

              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search departments or designations..."
              />

              {search && (
                <button
                  onClick={() => setSearch('')}
                  title="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <span className="org-record-count">
              <span className="org-count-dot" />
              {filteredDepartments.length} departments found
            </span>
          </div>

          {error && !modalOpen && (
            <div className="org-error">
              {error}
            </div>
          )}

          {/* LOADING */}
          {loading ? (
            <div className="org-loading">
              <RefreshCw className="org-spin" size={27} />
              <span>Loading organization structure...</span>
            </div>
          ) : filteredDepartments.length === 0 ? (

            /* EMPTY STATE */
            <div className="org-empty">
              <div className="org-empty-icon">
                <Building2 size={32} />
              </div>

              <h3>
                {search
                  ? 'No matching departments'
                  : 'No departments created yet'}
              </h3>

              <p>
                {search
                  ? 'Try another search term.'
                  : 'Start building your organization structure.'}
              </p>

              {canManage && !search && (
                <button
                  className="org-primary-btn"
                  onClick={() => openAdd('department')}
                >
                  <Plus size={17} />
                  Add First Department
                </button>
              )}
            </div>

          ) : (

            /* ORGANIZATION TREE */
            <div className="org-hierarchy">

              <div className="org-root-node">
                <div className="org-root-symbol">
                  <Building2 size={25} />
                </div>

                <div className="org-root-info">
                  <span>MAIN ORGANIZATION</span>
                  <h3>NEXUS WORKSPACE</h3>
                  <p>
                    {departments.length} Departments
                    <span> · </span>
                    {totalDesignations} Designations
                  </p>
                </div>

                <div className="org-root-status">
                  <span />
                  Organization Active
                </div>
              </div>

              <div className="org-root-connector" />

              <div className="org-department-grid">

                {filteredDepartments.map((dept, index) => {
                  const deptDesignations = designations.filter(
                    d => d.department_id === dept.id
                  );

                  const isExpanded = expanded.includes(dept.id);

                  return (
                    <article
                      className="org-department-column"
                      key={dept.id}
                    >
                      <div className="org-branch-line" />

                      <div
                        className={`org-dept-card ${
                          isExpanded ? 'org-dept-expanded' : ''
                        }`}
                      >

                        <div className="org-dept-topline">
                          <span className="org-dept-code">
                            DEPT-{String(dept.id).padStart(3, '0')}
                          </span>

                          <span className="org-dept-index">
                            UNIT {String(index + 1).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="org-dept-main">
                          <div className="org-dept-icon">
                            <Building2 size={23} />
                          </div>

                          <div className="org-dept-name">
                            <h3>{dept.name}</h3>
                            <p>
                              {dept.description ||
                                'No department description added.'}
                            </p>
                          </div>
                        </div>

                        <div className="org-dept-bottom">
                          <button
                            className="org-designation-toggle"
                            onClick={() => toggleDepartment(dept.id)}
                          >
                            <Users size={16} />

                            {deptDesignations.length} Designation
                            {deptDesignations.length !== 1 ? 's' : ''}

                            {isExpanded
                              ? <ChevronDown size={17} />
                              : <ChevronRight size={17} />}
                          </button>

                          <div className="org-dept-actions">

                            {canManage && (
                              <button
                                title="Add designation"
                                onClick={() =>
                                  openAdd('designation', dept.id)
                                }
                              >
                                <CirclePlus size={17} />
                              </button>
                            )}

                            {canManage && (
                              <button
                                title="Edit department"
                                onClick={() =>
                                  openEditDepartment(dept)
                                }
                              >
                                <Pencil size={16} />
                              </button>
                            )}

                            {canDelete && (
                              <button
                                className="org-delete-action"
                                title="Delete department"
                                onClick={() =>
                                  deleteRecord(
                                    'department',
                                    dept.id,
                                    dept.name
                                  )
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            )}

                          </div>
                        </div>
                      </div>

                      {/* DESIGNATIONS */}
                      {isExpanded && (
                        <div className="org-designation-branch">
                          <div className="org-designation-list">

                            {deptDesignations.length === 0 ? (
                              <div className="org-no-designation">
                                <GitBranch size={17} />

                                <span>No designations added</span>

                                {canManage && (
                                  <button
                                    onClick={() =>
                                      openAdd('designation', dept.id)
                                    }
                                  >
                                    Add role
                                  </button>
                                )}
                              </div>
                            ) : (

                              deptDesignations.map(item => (
                                <div
                                  className="org-designation-node"
                                  key={item.id}
                                >
                                  <div className="org-designation-line" />

                                  <div className="org-designation-symbol">
                                    <BriefcaseBusiness size={17} />
                                  </div>

                                  <div className="org-designation-info">
                                    <strong>{item.name}</strong>

                                    <span>
                                      {item.description ||
                                        'Department designation'}
                                    </span>
                                  </div>

                                  <div className="org-designation-actions">

                                    {canManage && (
                                      <button
                                        title="Edit designation"
                                        onClick={() =>
                                          openEditDesignation(item)
                                        }
                                      >
                                        <Pencil size={15} />
                                      </button>
                                    )}

                                    {canDelete && (
                                      <button
                                        title="Delete designation"
                                        className="org-delete-action"
                                        onClick={() =>
                                          deleteRecord(
                                            'designation',
                                            item.id,
                                            item.name
                                          )
                                        }
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    )}

                                  </div>
                                </div>
                              ))

                            )}

                          </div>
                        </div>
                      )}

                    </article>
                  );
                })}

              </div>
            </div>
          )}

          {/* FOOTER */}
          <div className="org-panel-footer">
            <div>
              <ShieldCheck size={17} />
              Organization data is securely managed
            </div>

            <span>
              {departments.length} records · {totalDesignations} roles
            </span>
          </div>

        </section>
      </main>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="org-modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <div className="org-modal">

            <div className="org-modal-header">
              <div className="org-modal-heading-icon">
                {formType === 'department'
                  ? <Building2 size={22} />
                  : <BriefcaseBusiness size={22} />}
              </div>

              <div>
                <span>ORGANIZATION MANAGEMENT</span>

                <h2>
                  {editingId !== null ? 'Edit' : 'Add'}{' '}
                  {formType === 'department'
                    ? 'Department'
                    : 'Designation'}
                </h2>

                <p>Enter the details below to continue.</p>
              </div>

              <button
                className="org-modal-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveRecord} className="org-form">

              <label>
                {formType === 'department'
                  ? 'Department Name'
                  : 'Designation Name'}

                <input
                  autoFocus
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={
                    formType === 'department'
                      ? 'e.g. Human Resources'
                      : 'e.g. HR Manager'
                  }
                  required
                />
              </label>

              {formType === 'designation' && (
                <label>
                  Select Department

                  <select
                    value={departmentId}
                    onChange={e => setDepartmentId(e.target.value)}
                    required
                  >
                    <option value="">Choose department</option>

                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                Description

                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Add a short description..."
                  rows={3}
                />
              </label>

              {error && (
                <div className="org-error org-modal-error">
                  {error}
                </div>
              )}

              <div className="org-form-actions">
                <button
                  type="button"
                  className="org-cancel-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="org-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId !== null
                      ? 'Save Changes'
                      : 'Create'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}