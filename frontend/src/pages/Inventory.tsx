
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  Search, Plus, Package, Boxes, AlertTriangle,
  ArrowDownToLine, ArrowUpFromLine, History,
  Pencil, X, RefreshCw, CheckCircle2, Filter,
  ShoppingBag, IndianRupee, Eye, TrendingUp,
  Bell, BarChart3, SlidersHorizontal, PackageSearch,
  RotateCcw, ChevronDown
} from 'lucide-react'
import api from '../services/api'
import './Inventory.css'

type Product = {
  id: number
  name: string
  sku: string
  category_id: number
  description?: string
  unit: string
  cost_price: number
  selling_price: number
  stock_quantity: number
  reorder_level: number
  is_active: boolean
  image_url?: string
}

type Category = {
  id: number
  name: string
}

type Movement = {
  id: number
  product_id: number
  movement_type: string
  quantity: number
  reference_type?: string
  remarks?: string
  created_at?: string
}

type ProductForm = {
  name: string
  sku: string
  category_id: string
  description: string
  unit: string
  cost_price: string
  selling_price: string
  reorder_level: string
}

const emptyProduct: ProductForm = {
  name: '',
  sku: '',
  category_id: '',
  description: '',
  unit: 'piece',
  cost_price: '0',
  selling_price: '0',
  reorder_level: '10',
}

const productImages = [
  {
    keywords: ['laptop', 'computer', 'notebook'],
    url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=85',
  },
  {
    keywords: ['headphone', 'earphone', 'audio'],
    url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=85',
  },
  {
    keywords: ['keyboard'],
    url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=85',
  },
  {
    keywords: ['mouse'],
    url: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=800&q=85',
  },
  {
    keywords: ['mobile', 'phone', 'smartphone'],
    url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=85',
  },
  {
    keywords: ['monitor', 'display', 'screen'],
    url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&q=85',
  },
  {
    keywords: ['speaker'],
    url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&q=85',
  },
  {
    keywords: ['printer'],
    url: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=800&q=85',
  },
  {
    keywords: ['chair', 'furniture'],
    url: 'https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=85',
  },
  {
    keywords: ['watch'],
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=85',
  },
]

const fallbackImages = productImages.map(item => item.url)

function getProductImage(product: Product, index: number) {
  if (product.image_url) return product.image_url

  const text = `${product.name} ${product.sku}`.toLowerCase()
  const match = productImages.find(item =>
    item.keywords.some(keyword => text.includes(keyword))
  )

  return match?.url || fallbackImages[index % fallbackImages.length]
}

function getErrorMessage(error: any) {
  return error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong.'
}

function money(value: number) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`
}

function getStockLevel(product: Product) {
  const stock = Number(product.stock_quantity)
  const reorder = Number(product.reorder_level)

  if (!product.is_active) {
    return { label: 'Inactive', className: 'inactive' }
  }

  if (stock <= 0) {
    return { label: 'Out of Stock', className: 'out' }
  }

  if (stock <= reorder) {
    return { label: 'Low Stock', className: 'low' }
  }

  return { label: 'In Stock', className: 'healthy' }
}

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [movements, setMovements] = useState<Movement[]>([])
  const [loading, setLoading] = useState(true)

  const [activeTab, setActiveTab] = useState<'products' | 'history' | 'analytics'>('products')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true)

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const [productModal, setProductModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyProduct)
  const [saving, setSaving] = useState(false)

  const [stockModal, setStockModal] = useState(false)
  const [stockProduct, setStockProduct] = useState<Product | null>(null)
  const [stockType, setStockType] = useState<'in' | 'out'>('in')
  const [stockQuantity, setStockQuantity] = useState('')
  const [stockRemarks, setStockRemarks] = useState('')
  const [stockSaving, setStockSaving] = useState(false)

  const [alert, setAlert] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}')
    } catch {
      return {}
    }
  }, [])

  const canManage = ['admin', 'manager'].includes(user.role)

  const fetchData = useCallback(async () => {
    setLoading(true)

    try {
      const [productRes, categoryRes, movementRes] = await Promise.all([
        api.get('/products/', { params: { active_only: false, limit: 100 } }),
        api.get('/categories/', { params: { limit: 100 } }),
        api.get('/inventory/movements', { params: { limit: 50 } }),
      ])

      const productData = productRes.data
      const categoryData = categoryRes.data
      const movementData = movementRes.data

      setProducts(
        Array.isArray(productData)
          ? productData
          : productData?.items || productData?.data || []
      )

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : categoryData?.items || categoryData?.data || []
      )

      setMovements(
        Array.isArray(movementData)
          ? movementData
          : movementData?.items || movementData?.data || []
      )
    } catch (error) {
      setAlert({ type: 'error', message: getErrorMessage(error) })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (!alert) return

    const timer = window.setTimeout(() => setAlert(null), 4000)
    return () => window.clearTimeout(timer)
  }, [alert])

  const activeProducts = useMemo(
    () => products.filter(product => product.is_active),
    [products]
  )

  const lowStockProducts = useMemo(
    () => activeProducts.filter(product =>
      Number(product.stock_quantity) > 0 &&
      Number(product.stock_quantity) <= Number(product.reorder_level)
    ),
    [activeProducts]
  )

  const outOfStockProducts = useMemo(
    () => activeProducts.filter(product =>
      Number(product.stock_quantity) <= 0
    ),
    [activeProducts]
  )

  const totalStockUnits = activeProducts.reduce(
    (sum, product) => sum + Number(product.stock_quantity),
    0
  )

  const totalStockValue = activeProducts.reduce(
    (sum, product) =>
      sum + Number(product.stock_quantity) * Number(product.cost_price),
    0
  )

  const totalPotentialRevenue = activeProducts.reduce(
    (sum, product) =>
      sum + Number(product.stock_quantity) * Number(product.selling_price),
    0
  )

  const estimatedProfit = totalPotentialRevenue - totalStockValue

  const filteredProducts = useMemo(() => {
    let result = products.filter(product => {
      const query = search.toLowerCase().trim()

      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        String(product.description || '').toLowerCase().includes(query)

      const matchesCategory =
        categoryFilter === 'all' ||
        String(product.category_id) === categoryFilter

      const stock = Number(product.stock_quantity)
      const reorder = Number(product.reorder_level)

      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'in-stock' && product.is_active && stock > reorder) ||
        (stockFilter === 'low-stock' && product.is_active && stock > 0 && stock <= reorder) ||
        (stockFilter === 'out-of-stock' && product.is_active && stock <= 0) ||
        (stockFilter === 'inactive' && !product.is_active)

      const price = Number(product.selling_price)
      const matchesMin = minPrice === '' || price >= Number(minPrice)
      const matchesMax = maxPrice === '' || price <= Number(maxPrice)

      return matchesSearch && matchesCategory &&
        matchesStock && matchesMin && matchesMax
    })

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return Number(a.selling_price) - Number(b.selling_price)
        case 'price-high':
          return Number(b.selling_price) - Number(a.selling_price)
        case 'stock-low':
          return Number(a.stock_quantity) - Number(b.stock_quantity)
        case 'stock-high':
          return Number(b.stock_quantity) - Number(a.stock_quantity)
        case 'name':
          return a.name.localeCompare(b.name)
        case 'oldest':
          return a.id - b.id
        default:
          return b.id - a.id
      }
    })

    return result
  }, [products, search, categoryFilter, stockFilter, sortBy, minPrice, maxPrice])

  const getCategoryName = (categoryId: number) =>
    categories.find(category => category.id === categoryId)?.name || 'Uncategorized'

  const openAddModal = () => {
    setEditingProduct(null)
    setForm(emptyProduct)
    setProductModal(true)
  }

  const openEditModal = (product: Product) => {
    setEditingProduct(product)
    setForm({
      name: product.name,
      sku: product.sku,
      category_id: String(product.category_id),
      description: product.description || '',
      unit: product.unit || 'piece',
      cost_price: String(product.cost_price),
      selling_price: String(product.selling_price),
      reorder_level: String(product.reorder_level),
    })
    setProductModal(true)
  }

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.category_id) {
      setAlert({ type: 'error', message: 'Please select a category.' })
      return
    }

    if (Number(form.cost_price) < 0 || Number(form.selling_price) < 0 ||
        Number(form.reorder_level) < 0) {
      setAlert({ type: 'error', message: 'Values cannot be negative.' })
      return
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category_id: Number(form.category_id),
      description: form.description.trim(),
      unit: form.unit,
      cost_price: Number(form.cost_price),
      selling_price: Number(form.selling_price),
      reorder_level: Number(form.reorder_level),
    }

    setSaving(true)

    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload)
        setAlert({ type: 'success', message: 'Product updated successfully.' })
      } else {
        await api.post('/products/', payload)
        setAlert({ type: 'success', message: 'Product added successfully.' })
      }

      setProductModal(false)
      await fetchData()
    } catch (error) {
      setAlert({ type: 'error', message: getErrorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  const openStockModal = (product: Product, type: 'in' | 'out') => {
    setStockProduct(product)
    setStockType(type)
    setStockQuantity('')
    setStockRemarks('')
    setStockModal(true)
  }

  const submitStockMovement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!stockProduct || Number(stockQuantity) <= 0) {
      setAlert({ type: 'error', message: 'Enter a valid quantity.' })
      return
    }

    if (
      stockType === 'out' &&
      Number(stockQuantity) > Number(stockProduct.stock_quantity)
    ) {
      setAlert({ type: 'error', message: 'Stock quantity is insufficient.' })
      return
    }

    setStockSaving(true)

    try {
      const endpoint = stockType === 'in'
        ? '/inventory/stock-in'
        : '/inventory/stock-out'

      await api.post(endpoint, null, {
        params: {
          product_id: stockProduct.id,
          quantity: Number(stockQuantity),
          remarks: stockRemarks,
        },
      })

      setStockModal(false)
      setAlert({
        type: 'success',
        message: stockType === 'in'
          ? 'Stock added successfully.'
          : 'Stock removed successfully.',
      })

      await fetchData()
    } catch (error) {
      setAlert({ type: 'error', message: getErrorMessage(error) })
    } finally {
      setStockSaving(false)
    }
  }

  const toggleProductStatus = async (product: Product) => {
    const action = product.is_active ? 'deactivate' : 'activate'

    try {
      await api.patch(`/products/${product.id}/${action}`)
      setAlert({
        type: 'success',
        message: `Product ${action}d successfully.`,
      })
      await fetchData()
    } catch (error) {
      setAlert({ type: 'error', message: getErrorMessage(error) })
    }
  }

  const resetFilters = () => {
    setSearch('')
    setCategoryFilter('all')
    setStockFilter('all')
    setSortBy('newest')
    setMinPrice('')
    setMaxPrice('')
  }

  const categoryStats = categories.map(category => {
    const count = activeProducts.filter(
      product => product.category_id === category.id
    ).length

    return { name: category.name, count }
  }).filter(item => item.count > 0)

  const maxCategoryCount = Math.max(
    ...categoryStats.map(item => item.count),
    1
  )

  const healthyProducts = activeProducts.filter(product =>
    Number(product.stock_quantity) > Number(product.reorder_level)
  )

  const highestValueProducts = [...activeProducts]
    .sort((a, b) =>
      (Number(b.stock_quantity) * Number(b.cost_price)) -
      (Number(a.stock_quantity) * Number(a.cost_price))
    )
    .slice(0, 5)

  const attentionProducts = [...outOfStockProducts, ...lowStockProducts]

  return (
    <div className="inventory-page nexus-catalog-page">

      <div className="inventory-heading">
        <div>
          <span className="inventory-kicker">NEXUS WORKSPACE / INVENTORY</span>
          <h1>Product Catalog</h1>
          <p>Manage products, pricing and stock in one place.</p>
        </div>

        <button className="inventory-refresh" onClick={fetchData} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="inventory-stats">
        <motion.div className="inventory-stat" whileHover={{ y: -4 }}>
          <div className="inventory-stat-icon"><Package size={20} /></div>
          <div>
            <span>Total Products</span>
            <strong>{activeProducts.length}</strong>
          </div>
        </motion.div>

        <motion.div className="inventory-stat" whileHover={{ y: -4 }}>
          <div className="inventory-stat-icon"><Boxes size={20} /></div>
          <div>
            <span>Total Stock Units</span>
            <strong>{totalStockUnits.toLocaleString('en-IN')}</strong>
          </div>
        </motion.div>

        <motion.div className="inventory-stat" whileHover={{ y: -4 }}>
          <div className="inventory-stat-icon warning"><AlertTriangle size={20} /></div>
          <div>
            <span>Low / Out of Stock</span>
            <strong>{lowStockProducts.length + outOfStockProducts.length}</strong>
          </div>
        </motion.div>

        <motion.div className="inventory-stat" whileHover={{ y: -4 }}>
          <div className="inventory-stat-icon"><IndianRupee size={20} /></div>
          <div>
            <span>Inventory Cost Value</span>
            <strong>{money(totalStockValue)}</strong>
          </div>
        </motion.div>
      </div>

      {attentionProducts.length > 0 && (
        <motion.section
          className="catalog-alert-panel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="catalog-alert-heading">
            <div className="catalog-alert-icon"><Bell size={19} /></div>
            <div>
              <h3>Inventory Attention Required</h3>
              <p>
                {outOfStockProducts.length} out of stock · {lowStockProducts.length} low stock
              </p>
            </div>
          </div>

          <div className="catalog-alert-list">
            {attentionProducts.slice(0, 5).map(product => (
              <div className="catalog-alert-item" key={product.id}>
                <div>
                  <strong>{product.name}</strong>
                  <span>{product.sku}</span>
                </div>
                <div className="catalog-alert-stock">
                  <strong>{product.stock_quantity} {product.unit}</strong>
                  <span>
                    {Number(product.stock_quantity) <= 0
                      ? 'Restock required'
                      : `Reorder level: ${product.reorder_level}`}
                  </span>
                </div>
                {canManage && (
                  <button onClick={() => openStockModal(product, 'in')}>
                    <Plus size={13} /> Restock
                  </button>
                )}
              </div>
            ))}
          </div>

          {attentionProducts.length > 5 && (
            <button
              className="catalog-view-alerts"
              onClick={() => {
                setStockFilter('low-stock')
                setActiveTab('products')
              }}
            >
              View more alerts
            </button>
          )}
        </motion.section>
      )}

      <section className="inventory-panel nexus-catalog-panel">
        <div className="inventory-panel-top">
          <div>
            <h2>Inventory Management</h2>
            <p>Explore your products and monitor inventory performance.</p>
          </div>

          {canManage && (
            <button className="inventory-btn primary" onClick={openAddModal}>
              <Plus size={16} /> Add Product
            </button>
          )}
        </div>

        <div className="inventory-tabs">
          <button
            className={activeTab === 'products' ? 'active' : ''}
            onClick={() => setActiveTab('products')}
          >
            <ShoppingBag size={15} /> Product Catalog
          </button>

          <button
            className={activeTab === 'analytics' ? 'active' : ''}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 size={15} /> Analytics
          </button>

          <button
            className={activeTab === 'history' ? 'active' : ''}
            onClick={() => setActiveTab('history')}
          >
            <History size={15} /> Stock History
          </button>
        </div>

        {activeTab === 'products' && (
          <>
            <div className="catalog-filter-toolbar">
              <button
                className="catalog-filter-toggle"
                onClick={() => setShowAdvancedFilters(value => !value)}
              >
                <SlidersHorizontal size={16} />
                Filters & Sorting
                <ChevronDown
                  size={15}
                  className={showAdvancedFilters ? 'filter-chevron open' : 'filter-chevron'}
                />
              </button>
              <span>{filteredProducts.length} products found</span>
            </div>

            {showAdvancedFilters && (
              <div className="inventory-filters catalog-advanced-filters">
                <div className="inventory-search">
                  <Search size={16} />
                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search name, SKU or description..."
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={event => setCategoryFilter(event.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  onChange={event => setStockFilter(event.target.value)}
                >
                  <option value="all">All Stock Status</option>
                  <option value="in-stock">In Stock</option>
                  <option value="low-stock">Low Stock</option>
                  <option value="out-of-stock">Out of Stock</option>
                  <option value="inactive">Inactive</option>
                </select>

                <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="name">Name A–Z</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="stock-low">Stock: Low to High</option>
                  <option value="stock-high">Stock: High to Low</option>
                </select>

                <div className="catalog-price-filter">
                  <span>Price range:</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Min ₹"
                    value={minPrice}
                    onChange={event => setMinPrice(event.target.value)}
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Max ₹"
                    value={maxPrice}
                    onChange={event => setMaxPrice(event.target.value)}
                  />
                </div>

                <button className="catalog-reset-filter" onClick={resetFilters}>
                  <RotateCcw size={13} /> Reset Filters
                </button>
              </div>
            )}

            <div className="catalog-result-line">
              <span><Filter size={13} /> Showing {filteredProducts.length} products</span>
              <span>Click a product card to view details</span>
            </div>

            {loading ? (
              <div className="inventory-loading">
                <RefreshCw className="spin" size={24} />
                <p>Loading product catalog...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="inventory-empty-state">
                <PackageSearch size={36} />
                <h3>No products found</h3>
                <p>Try changing your filters or add a product.</p>
                <button className="inventory-btn secondary" onClick={resetFilters}>
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="product-catalog-grid">
                {filteredProducts.map((product, index) => {
                  const status = getStockLevel(product)

                  return (
                    <motion.article
                      className="product-catalog-card"
                      key={product.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: Math.min(index * 0.025, 0.3) }}
                      onClick={() => setSelectedProduct(product)}
                      tabIndex={0}
                      role="button"
                      onKeyDown={event => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedProduct(product)
                        }
                      }}
                    >
                      <div className="product-card-image">
                        <img
                          src={getProductImage(product, index)}
                          alt={product.name}
                          loading="lazy"
                          onError={event => {
                            event.currentTarget.onerror = null
                            event.currentTarget.src =
                              fallbackImages[index % fallbackImages.length]
                          }}
                        />
                        <span className={`inventory-status ${status.className}`}>
                          {status.label}
                        </span>
                        <button
                          className="product-quick-view"
                          onClick={event => {
                            event.stopPropagation()
                            setSelectedProduct(product)
                          }}
                        >
                          <Eye size={15} /> Quick View
                        </button>
                      </div>

                      <div className="product-card-content">
                        <div className="product-card-category">
                          {getCategoryName(product.category_id)}
                        </div>

                        <h3>{product.name}</h3>
                        <p className="product-card-description">
                          {product.description || 'No product description added yet.'}
                        </p>

                        <div className="product-card-sku">
                          <span>SKU</span>
                          <strong>{product.sku}</strong>
                        </div>

                        <div className="product-card-prices">
                          <div>
                            <span>Selling Price</span>
                            <strong>{money(product.selling_price)}</strong>
                          </div>
                          <div>
                            <span>Cost Price</span>
                            <strong>{money(product.cost_price)}</strong>
                          </div>
                        </div>

                        <div className="product-card-stock">
                          <div>
                            <span>Available Stock</span>
                            <strong>{product.stock_quantity} {product.unit}</strong>
                          </div>
                          <span className="product-reorder">
                            Reorder at {product.reorder_level}
                          </span>
                        </div>

                        {canManage && (
                          <div className="product-card-actions">
                            <button onClick={event => {
                              event.stopPropagation()
                              openStockModal(product, 'in')
                            }}>
                              <ArrowDownToLine size={14} /> Stock In
                            </button>

                            <button onClick={event => {
                              event.stopPropagation()
                              openStockModal(product, 'out')
                            }}>
                              <ArrowUpFromLine size={14} /> Stock Out
                            </button>

                            <button
                              className="icon-action"
                              title="Edit product"
                              onClick={event => {
                                event.stopPropagation()
                                openEditModal(product)
                              }}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              className="icon-action"
                              title={product.is_active ? 'Deactivate' : 'Activate'}
                              onClick={event => {
                                event.stopPropagation()
                                toggleProductStatus(product)
                              }}
                            >
                              {product.is_active
                                ? <X size={15} />
                                : <CheckCircle2 size={15} />}
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.article>
                  )
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'analytics' && (
          <div className="catalog-analytics">
            <div className="analytics-summary-grid">
              <div className="analytics-summary-card">
                <span>Inventory Cost Value</span>
                <strong>{money(totalStockValue)}</strong>
                <small>Current stock × cost price</small>
              </div>

              <div className="analytics-summary-card">
                <span>Potential Sales Value</span>
                <strong>{money(totalPotentialRevenue)}</strong>
                <small>Current stock × selling price</small>
              </div>

              <div className="analytics-summary-card">
                <span>Estimated Gross Margin</span>
                <strong>{money(estimatedProfit)}</strong>
                <small>Potential revenue minus stock cost</small>
              </div>

              <div className="analytics-summary-card">
                <span>Average Margin</span>
                <strong>
                  {totalPotentialRevenue > 0
                    ? `${((estimatedProfit / totalPotentialRevenue) * 100).toFixed(1)}%`
                    : '0%'}
                </strong>
                <small>Estimated margin on current stock</small>
              </div>
            </div>

            <div className="analytics-content-grid">
              <div className="analytics-box">
                <div className="analytics-box-heading">
                  <div>
                    <h3>Category Overview</h3>
                    <p>Active products by category</p>
                  </div>
                  <BarChart3 size={19} />
                </div>

                {categoryStats.length === 0 ? (
                  <p className="analytics-empty">No category data available.</p>
                ) : (
                  <div className="category-chart">
                    {categoryStats.map(category => (
                      <div className="category-chart-row" key={category.name}>
                        <div className="category-chart-label">
                          <span>{category.name}</span>
                          <strong>{category.count}</strong>
                        </div>
                        <div className="category-chart-track">
                          <div
                            className="category-chart-fill"
                            style={{
                              width: `${(category.count / maxCategoryCount) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="analytics-box">
                <div className="analytics-box-heading">
                  <div>
                    <h3>Stock Health</h3>
                    <p>Current inventory status</p>
                  </div>
                  <TrendingUp size={19} />
                </div>

                <div className="stock-health-list">
                  <div>
                    <span className="health-dot healthy-dot" />
                    <span>Healthy Stock</span>
                    <strong>{healthyProducts.length}</strong>
                  </div>
                  <div>
                    <span className="health-dot low-dot" />
                    <span>Low Stock</span>
                    <strong>{lowStockProducts.length}</strong>
                  </div>
                  <div>
                    <span className="health-dot out-dot" />
                    <span>Out of Stock</span>
                    <strong>{outOfStockProducts.length}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="analytics-box analytics-top-products">
              <div className="analytics-box-heading">
                <div>
                  <h3>Highest Stock Value Products</h3>
                  <p>Products ranked by current stock cost value</p>
                </div>
                <IndianRupee size={19} />
              </div>

              {highestValueProducts.length === 0 ? (
                <p className="analytics-empty">No products available.</p>
              ) : highestValueProducts.map(product => (
                <div className="analytics-product-row" key={product.id}>
                  <div>
                    <strong>{product.name}</strong>
                    <span>{product.sku}</span>
                  </div>
                  <strong>
                    {money(Number(product.stock_quantity) * Number(product.cost_price))}
                  </strong>
                </div>
              ))}
            </div>

            <p className="analytics-disclaimer">
              Note: These are estimates from current product and stock values.
              Actual sales profit requires completed sales and purchase cost records.
            </p>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="inventory-table-wrap history-table-wrap">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>Movement</th>
                  <th>Quantity</th>
                  <th>Reference</th>
                  <th>Remarks</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="inventory-empty">
                      No stock movements found.
                    </td>
                  </tr>
                ) : movements.map(movement => (
                  <tr key={movement.id}>
                    <td><strong>#{movement.product_id}</strong></td>
                    <td>
                      <span className={`movement-type ${
                        movement.movement_type.toLowerCase().includes('in')
                          ? 'movement-in'
                          : 'movement-out'
                      }`}>
                        {movement.movement_type}
                      </span>
                    </td>
                    <td><strong>{movement.quantity}</strong></td>
                    <td>{movement.reference_type || '—'}</td>
                    <td>{movement.remarks || '—'}</td>
                    <td>
                      {movement.created_at
                        ? new Date(movement.created_at).toLocaleString('en-IN')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedProduct && (
        <div
          className="inventory-modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setSelectedProduct(null)
          }}
        >
          <motion.div
            className="inventory-modal product-quick-modal"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
          >
            <div className="inventory-modal-head">
              <div>
                <span className="inventory-kicker">PRODUCT DETAILS</span>
                <h2>Quick View</h2>
              </div>
              <button onClick={() => setSelectedProduct(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="quick-view-layout">
              <div className="quick-view-image">
                <img
                  src={getProductImage(
                    selectedProduct,
                    products.findIndex(p => p.id === selectedProduct.id)
                  )}
                  alt={selectedProduct.name}
                />
              </div>

              <div className="quick-view-details">
                <span className="product-card-category">
                  {getCategoryName(selectedProduct.category_id)}
                </span>
                <h3>{selectedProduct.name}</h3>
                <p>{selectedProduct.description || 'No description available.'}</p>

                <div className="quick-view-status">
                  <span className={`inventory-status ${getStockLevel(selectedProduct).className}`}>
                    {getStockLevel(selectedProduct).label}
                  </span>
                  <span>SKU: {selectedProduct.sku}</span>
                </div>

                <div className="quick-view-price-grid">
                  <div>
                    <span>Selling Price</span>
                    <strong>{money(selectedProduct.selling_price)}</strong>
                  </div>
                  <div>
                    <span>Cost Price</span>
                    <strong>{money(selectedProduct.cost_price)}</strong>
                  </div>
                  <div>
                    <span>Profit / Unit</span>
                    <strong>
                      {money(
                        Number(selectedProduct.selling_price) -
                        Number(selectedProduct.cost_price)
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Stock Quantity</span>
                    <strong>
                      {selectedProduct.stock_quantity} {selectedProduct.unit}
                    </strong>
                  </div>
                  <div>
                    <span>Reorder Level</span>
                    <strong>{selectedProduct.reorder_level}</strong>
                  </div>
                  <div>
                    <span>Product ID</span>
                    <strong>#{selectedProduct.id}</strong>
                  </div>
                </div>

                {canManage && (
                  <div className="quick-view-actions">
                    <button
                      className="inventory-btn primary"
                      onClick={() => {
                        const product = selectedProduct
                        setSelectedProduct(null)
                        openEditModal(product)
                      }}
                    >
                      <Pencil size={14} /> Edit Product
                    </button>

                    <button
                      className="inventory-btn secondary"
                      onClick={() => {
                        const product = selectedProduct
                        setSelectedProduct(null)
                        openStockModal(product, 'in')
                      }}
                    >
                      <Plus size={14} /> Add Stock
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {productModal && (
        <div
          className="inventory-modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setProductModal(false)
          }}
        >
          <motion.div
            className="inventory-modal catalog-product-modal"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
          >
            <div className="inventory-modal-head">
              <div>
                <span className="inventory-kicker">PRODUCT MANAGEMENT</span>
                <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              </div>
              <button onClick={() => setProductModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form className="inventory-form" onSubmit={saveProduct}>
              <label>
                Product Name *
                <input
                  required
                  value={form.name}
                  onChange={event => setForm({ ...form, name: event.target.value })}
                  placeholder="Enter product name"
                />
              </label>

              <label>
                SKU *
                <input
                  required
                  value={form.sku}
                  onChange={event => setForm({ ...form, sku: event.target.value })}
                  placeholder="e.g. PROD-001"
                />
              </label>

              <label>
                Category *
                <select
                  required
                  value={form.category_id}
                  onChange={event => setForm({ ...form, category_id: event.target.value })}
                >
                  <option value="">Select category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Unit
                <select
                  value={form.unit}
                  onChange={event => setForm({ ...form, unit: event.target.value })}
                >
                  <option value="piece">Piece</option>
                  <option value="box">Box</option>
                  <option value="kg">Kilogram</option>
                  <option value="litre">Litre</option>
                  <option value="pack">Pack</option>
                  <option value="set">Set</option>
                </select>
              </label>

              <label>
                Cost Price (₹) *
                <input
                  required
                  min="0"
                  type="number"
                  step="0.01"
                  value={form.cost_price}
                  onChange={event => setForm({ ...form, cost_price: event.target.value })}
                />
              </label>

              <label>
                Selling Price (₹) *
                <input
                  required
                  min="0"
                  type="number"
                  step="0.01"
                  value={form.selling_price}
                  onChange={event => setForm({ ...form, selling_price: event.target.value })}
                />
              </label>

              <label>
                Reorder Level
                <input
                  min="0"
                  type="number"
                  step="0.01"
                  value={form.reorder_level}
                  onChange={event => setForm({ ...form, reorder_level: event.target.value })}
                />
              </label>

              <label className="full">
                Description
                <textarea
                  value={form.description}
                  onChange={event => setForm({ ...form, description: event.target.value })}
                  placeholder="Add product details..."
                />
              </label>

              <div className="inventory-form-footer">
                <button
                  type="button"
                  className="inventory-btn secondary"
                  onClick={() => setProductModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="inventory-btn primary" disabled={saving}>
                  {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Save Product'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {stockModal && stockProduct && (
        <div
          className="inventory-modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setStockModal(false)
          }}
        >
          <motion.div
            className="inventory-modal stock-movement-modal"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="inventory-modal-head">
              <div>
                <span className="inventory-kicker">INVENTORY UPDATE</span>
                <h2>{stockType === 'in' ? 'Stock In' : 'Stock Out'}</h2>
              </div>
              <button onClick={() => setStockModal(false)}>
                <X size={18} />
              </button>
            </div>

            <p className="stock-product-name">
              {stockProduct.name} · {stockProduct.sku}
            </p>
            <p className="stock-current-value">
              Current stock: <strong>{stockProduct.stock_quantity} {stockProduct.unit}</strong>
            </p>

            <form className="inventory-form" onSubmit={submitStockMovement}>
              <label className="full">
                Quantity *
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={stockQuantity}
                  onChange={event => setStockQuantity(event.target.value)}
                  placeholder="Enter quantity"
                />
              </label>

              <label className="full">
                Remarks
                <textarea
                  value={stockRemarks}
                  onChange={event => setStockRemarks(event.target.value)}
                  placeholder="Reason for stock movement..."
                />
              </label>

              <div className="inventory-form-footer">
                <button
                  type="button"
                  className="inventory-btn secondary"
                  onClick={() => setStockModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="inventory-btn primary" disabled={stockSaving}>
                  {stockSaving ? 'Processing...' : 'Confirm Movement'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {alert && (
        <div className={`inventory-alert ${alert.type}`}>
          <span>{alert.message}</span>
          <button onClick={() => setAlert(null)}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
