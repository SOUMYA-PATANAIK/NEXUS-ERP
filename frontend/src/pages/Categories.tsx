
import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Plus, Pencil, Trash2, X, Layers3, Package,
  RefreshCw, BarChart3, PieChart as PieIcon, TrendingUp,
  Boxes, ArrowUpRight
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, PieChart, Pie, Cell
} from 'recharts'
import api from '../services/api'
import './Inventory.css'

type Category = {
  id: number
  name: string
  description?: string
}

type Product = {
  category_id?: number | null
}

const CHART_COLORS = [
  '#6C63E8',
  '#16A6A0',
  '#F59E42',
  '#E45B87',
  '#3985DF',
  '#8B5CC7',
  '#39A96B',
  '#D3A52E',
]

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [productCount, setProductCount] = useState<Record<number, number>>({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}')
    } catch {
      return {}
    }
  }, [])

  const canManage = String(user.role || '').toLowerCase() === 'admin'
  const isAdmin = canManage

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [categoryRes, productRes] = await Promise.all([
        api.get('/categories/', { params: { limit: 100 } }),
        api.get('/products/', { params: { active_only: false, limit: 100 } }),
      ])

      const categoryData: Category[] = Array.isArray(categoryRes.data)
        ? categoryRes.data
        : categoryRes.data?.items || []

      const productData: Product[] = Array.isArray(productRes.data)
        ? productRes.data
        : productRes.data?.items || []

      setCategories(categoryData)

      const counts: Record<number, number> = {}

      productData.forEach(product => {
        if (product.category_id != null) {
          counts[product.category_id] =
            (counts[product.category_id] || 0) + 1
        }
      })

      setProductCount(counts)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load categories.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const filtered = useMemo(() => {
    return categories.filter(category =>
      `${category.name} ${category.description || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  }, [categories, search])

  const totalProducts = useMemo(
    () => Object.values(productCount).reduce((total, count) => total + count, 0),
    [productCount]
  )

  const chartData = useMemo(() => {
    return categories
      .map(category => ({
        name: category.name,
        products: productCount[category.id] || 0,
      }))
      .sort((a, b) => b.products - a.products)
  }, [categories, productCount])

  const pieData = useMemo(
    () => chartData.filter(item => item.products > 0),
    [chartData]
  )

  const activeCategories = chartData.filter(item => item.products > 0).length
  const emptyCategories = categories.length - activeCategories

  const openAdd = () => {
    setEditing(null)
    setName('')
    setDescription('')
    setError('')
    setModalOpen(true)
  }

  const openEdit = (category: Category) => {
    setEditing(category)
    setName(category.name)
    setDescription(category.description || '')
    setError('')
    setModalOpen(true)
  }

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
      }

      if (editing) {
        await api.put(`/categories/${editing.id}`, payload)
      } else {
        await api.post('/categories/', payload)
      }

      setModalOpen(false)
      setSuccess(
        editing
          ? 'Category updated successfully.'
          : 'Category created successfully.'
      )

      await loadCategories()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to save category.')
    } finally {
      setSaving(false)
    }
  }

  const deleteCategory = async (category: Category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return

    setError('')

    try {
      await api.delete(`/categories/${category.id}`)
      setSuccess('Category deleted successfully.')
      await loadCategories()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete category. It may contain linked products.'
      )
    }
  }

  return (
    <div className="inventory-page category-page">

      {/* PAGE HEADER */}
      <motion.div
        className="inventory-heading category-heading"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <span className="inventory-kicker">
            NEXUS WORKSPACE / INVENTORY INTELLIGENCE
          </span>
          <h1>Category Analytics</h1>
          <p>
            Organize products, explore category distribution and track
            your inventory structure.
          </p>
        </div>

        <div className="category-heading-actions">
          <button
            className="inventory-refresh category-refresh"
            onClick={loadCategories}
            title="Refresh categories"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canManage && (
            <button className="inventory-btn primary" onClick={openAdd}>
              <Plus size={17} />
              Add Category
            </button>
          )}
        </div>
      </motion.div>

      {error && !modalOpen && (
        <div className="inventory-alert error">
          {error}
          <button onClick={() => setError('')}><X size={15} /></button>
        </div>
      )}

      {success && (
        <div className="inventory-alert success">
          {success}
          <button onClick={() => setSuccess('')}><X size={15} /></button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="inventory-stats category-stats">
        <motion.div
          className="inventory-stat category-summary-card summary-purple"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="inventory-stat-icon">
            <Layers3 size={21} />
          </div>
          <div>
            <span>Total Categories</span>
            <strong>{categories.length}</strong>
            <small>Available classifications</small>
          </div>
        </motion.div>

        <motion.div
          className="inventory-stat category-summary-card summary-blue"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.07 }}
        >
          <div className="inventory-stat-icon">
            <Package size={21} />
          </div>
          <div>
            <span>Products Assigned</span>
            <strong>{totalProducts}</strong>
            <small>Products across categories</small>
          </div>
        </motion.div>

        <motion.div
          className="inventory-stat category-summary-card summary-green"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
        >
          <div className="inventory-stat-icon">
            <TrendingUp size={21} />
          </div>
          <div>
            <span>Categories in Use</span>
            <strong>{activeCategories}</strong>
            <small>With assigned products</small>
          </div>
        </motion.div>

        <motion.div
          className="inventory-stat category-summary-card summary-orange"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.21 }}
        >
          <div className="inventory-stat-icon">
            <Boxes size={21} />
          </div>
          <div>
            <span>Empty Categories</span>
            <strong>{emptyCategories}</strong>
            <small>Waiting for products</small>
          </div>
        </motion.div>
      </div>

      {/* ANALYTICS SECTION */}
      <section className="category-analytics">

        <motion.div
          className="category-chart-panel category-bar-panel"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
        >
          <div className="category-chart-heading">
            <div className="category-chart-icon bar-icon">
              <BarChart3 size={19} />
            </div>
            <div>
              <h2>Product Distribution</h2>
              <p>Products assigned to each category</p>
            </div>
            <span className="category-chart-tag">BAR ANALYTICS</span>
          </div>

          {loading ? (
            <div className="category-chart-empty">Preparing chart...</div>
          ) : chartData.length === 0 ? (
            <div className="category-chart-empty">
              No category data available yet.
            </div>
          ) : (
            <div className="category-bar-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 12, bottom: 8 }}
                  barCategoryGap="25%"
                >
                  <CartesianGrid
                    stroke="#edf0f7"
                    strokeDasharray="4 4"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8490a5', fontSize: 10 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={105}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#44516a', fontSize: 10, fontWeight: 700 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#f4f5fc' }}
                    contentStyle={{
                      border: '1px solid #e6e8f3',
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                    formatter={(value: any) => [`${value} products`, 'Products']}
                  />
                  <Bar
                    dataKey="products"
                    radius={[0, 7, 7, 0]}
                    maxBarSize={24}
                    isAnimationActive
                    animationDuration={1100}
                  >
                    {chartData.map((item, index) => (
                      <Cell
                        key={`${item.name}-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.div>

        <motion.div
          className="category-chart-panel category-pie-panel"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="category-chart-heading">
            <div className="category-chart-icon pie-icon">
              <PieIcon size={19} />
            </div>
            <div>
              <h2>Category Mix</h2>
              <p>Share of assigned products</p>
            </div>
          </div>

          {loading ? (
            <div className="category-chart-empty">Preparing chart...</div>
          ) : pieData.length === 0 ? (
            <div className="category-chart-empty">
              <PieIcon size={30} />
              <strong>No product distribution yet</strong>
              <span>Add products to see category percentages.</span>
            </div>
          ) : (
            <>
              <div className="category-pie-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="products"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="83%"
                      paddingAngle={3}
                      stroke="none"
                      isAnimationActive
                      animationDuration={1200}
                    >
                      {pieData.map((item, index) => (
                        <Cell
                          key={`${item.name}-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any, name: any) => [
                        `${value} products`,
                        name,
                      ]}
                      contentStyle={{
                        border: '1px solid #e6e8f3',
                        borderRadius: 10,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="category-pie-center">
                  <strong>{totalProducts}</strong>
                  <span>PRODUCTS</span>
                </div>
              </div>

              <div className="category-pie-legend">
                {pieData.slice(0, 5).map((item, index) => (
                  <div className="category-legend-item" key={item.name}>
                    <span
                      className="category-legend-dot"
                      style={{
                        background: CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />
                    <span className="category-legend-name">{item.name}</span>
                    <strong>{item.products}</strong>
                  </div>
                ))}
                {pieData.length > 5 && (
                  <span className="category-more-label">
                    +{pieData.length - 5} more categories
                  </span>
                )}
              </div>
            </>
          )}
        </motion.div>
      </section>

      {/* CATEGORY COLLECTION */}
      <section className="inventory-panel category-collection">
        <div className="inventory-panel-top category-collection-heading">
          <div>
            <span className="category-section-label">YOUR INVENTORY STRUCTURE</span>
            <h2>All Categories</h2>
            <p>Browse and manage your product classifications.</p>
          </div>

          <div className="category-total-pill">
            <Layers3 size={15} />
            {filtered.length} Categories
          </div>
        </div>

        <div className="inventory-filters category-filters">
          <div className="inventory-search">
            <Search size={17} />
            <input
              placeholder="Search categories..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <span className="category-result-count">
            Showing {filtered.length} of {categories.length}
          </span>
        </div>

        {loading ? (
          <div className="inventory-empty">Loading categories...</div>
        ) : filtered.length === 0 ? (
          <div className="inventory-empty">
            No categories found. Add your first category to get started.
          </div>
        ) : (
          <div className="category-grid category-analytics-grid">
            {filtered.map((category, index) => (
              <motion.article
                className={`category-card category-card-v2 category-tone-${index % 6}`}
                key={category.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.045, 0.4) }}
                whileHover={{ y: -5 }}
              >
                <div className="category-card-top">
                  <div className="category-symbol">
                    <Layers3 size={20} />
                  </div>
                  <span className="category-id">
                    CAT-{String(category.id).padStart(3, '0')}
                  </span>
                </div>

                <h3>{category.name}</h3>

                <p>
                  {category.description ||
                    'No description added for this category.'}
                </p>

                <div className="category-product-meter">
                  <div className="category-meter-label">
                    <span>Product allocation</span>
                    <strong>{productCount[category.id] || 0}</strong>
                  </div>
                  <div className="category-meter-track">
                    <motion.div
                      className="category-meter-fill"
                      initial={{ width: 0 }}
                      animate={{
                        width: totalProducts
                          ? `${((productCount[category.id] || 0) / totalProducts) * 100}%`
                          : '0%',
                      }}
                      transition={{ duration: 0.9, delay: 0.2 }}
                    />
                  </div>
                </div>

                <div className="category-card-bottom">
                  <span>
                    <Package size={15} />
                    {productCount[category.id] || 0} products
                  </span>

                  <div>
                    {canManage && (
                      <button
                        title="Edit category"
                        onClick={() => openEdit(category)}
                      >
                        <Pencil size={15} />
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        title="Delete category"
                        onClick={() => deleteCategory(category)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* CREATE / EDIT MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="inventory-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={e => {
              if (e.target === e.currentTarget) setModalOpen(false)
            }}
          >
            <motion.div
              className="inventory-modal category-modal"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15 }}
            >
              <div className="inventory-modal-head">
                <div>
                  <span className="inventory-kicker">
                    NEXUS WORKSPACE / CATEGORIES
                  </span>
                  <h2>{editing ? 'Edit Category' : 'Create Category'}</h2>
                </div>
                <button onClick={() => setModalOpen(false)}>
                  <X size={19} />
                </button>
              </div>

              <form
                className="inventory-form category-form"
                onSubmit={saveCategory}
              >
                <label className="full">
                  Category Name
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Electronics"
                  />
                </label>

                <label className="full">
                  Description
                  <textarea
                    maxLength={255}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Describe this category..."
                  />
                </label>

                {error && <p className="inventory-form-error">{error}</p>}

                <div className="inventory-form-footer">
                  <button
                    type="button"
                    className="inventory-btn secondary"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </button>

                  <button
                    disabled={saving}
                    className="inventory-btn primary"
                  >
                    {saving
                      ? 'Saving...'
                      : editing
                        ? 'Save Changes'
                        : 'Create Category'}
                    {!saving && <ArrowUpRight size={15} />}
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
