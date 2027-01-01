import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Search, RefreshCw, X, FileText, CheckCircle2,
  Ban, Eye, Printer, Trash2, Package, AlertCircle,
  Clock3, ShoppingCart, IndianRupee, CircleCheck,
  ClipboardList, Receipt
} from 'lucide-react'
import api from '../services/api'
import './SalesReports.css'

type SaleItem = {
  id?: number
  product_id: number
  quantity: number
  unit_price: number
  tax_rate: number
  line_total?: number
}
type Sale = {
  id: number
  invoice_number: string
  customer_id: number
  sale_date: string
  due_date?: string | null
  subtotal: number
  tax_amount: number
  total_amount: number
  status: string
  notes?: string
  items: SaleItem[]
}
type Customer = {
  id: number
  name: string
  company_name?: string
  is_active?: boolean
}
type Product = {
  id: number
  name: string
  sku?: string
  stock_quantity?: number
  selling_price?: number
  sale_price?: number
  price?: number
  status?: string
  is_active?: boolean
}
type DraftItem = {
  product_id: string
  quantity: number
  unit_price: number
  tax_rate: number
}

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

const dateFormat = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

const getError = (error: any) =>
  error?.response?.data?.detail || 'Something went wrong. Please try again.'

const getProductPrice = (product: Product) =>
  Number(product.selling_price ?? product.sale_price ?? product.price ?? 0)

function Sales() {
  const [sales, setSales] = useState<Sale[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [customerId, setCustomerId] = useState('')
  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10))
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [draftItems, setDraftItems] = useState<DraftItem[]>([
    { product_id: '', quantity: 1, unit_price: 0, tax_rate: 0 },
  ])

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [salesRes, customersRes, productsRes] = await Promise.all([
        api.get('/sales/'),
        api.get('/customers/'),
        api.get('/products/'),
      ])
      const salesData = salesRes.data
      const customerData = customersRes.data
      const productData = productsRes.data

      setSales(Array.isArray(salesData) ? salesData : salesData?.items || [])
      setCustomers(Array.isArray(customerData) ? customerData : customerData?.items || [])
      setProducts(Array.isArray(productData) ? productData : productData?.items || [])
    } catch (err) {
      setError(getError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filteredSales = useMemo(() => sales.filter(sale => {
    const customer = customers.find(item => item.id === sale.customer_id)
    const query = search.toLowerCase()
    const matchesSearch =
      sale.invoice_number?.toLowerCase().includes(query) ||
      customer?.name?.toLowerCase().includes(query) ||
      String(sale.id).includes(query)
    const matchesStatus = statusFilter === 'all' || sale.status === statusFilter
    return matchesSearch && matchesStatus
  }), [sales, customers, search, statusFilter])

  const stats = useMemo(() => ({
    total: sales.length,
    draft: sales.filter(sale => sale.status === 'draft').length,
    confirmed: sales.filter(sale => sale.status === 'confirmed').length,
    completed: sales.filter(sale => sale.status === 'completed').length,
    revenue: sales
      .filter(sale => sale.status === 'completed')
      .reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0),
  }), [sales])

  const subtotal = draftItems.reduce(
    (sum, item) => sum + item.quantity * item.unit_price, 0
  )
  const taxTotal = draftItems.reduce(
    (sum, item) => sum + (item.quantity * item.unit_price * item.tax_rate) / 100, 0
  )
  const grandTotal = subtotal + taxTotal

  const updateDraftItem = (
    index: number,
    field: keyof DraftItem,
    value: string | number
  ) => {
    setDraftItems(current => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item
      if (field === 'product_id') {
        const product = products.find(p => p.id === Number(value))
        return {
          ...item,
          product_id: String(value),
          unit_price: product ? getProductPrice(product) : 0,
        }
      }
      return { ...item, [field]: value }
    }))
  }

  const addItem = () => {
    setDraftItems(current => [
      ...current,
      { product_id: '', quantity: 1, unit_price: 0, tax_rate: 0 },
    ])
  }

  const removeItem = (index: number) => {
    setDraftItems(current =>
      current.length === 1 ? current : current.filter((_, i) => i !== index)
    )
  }

  const resetForm = () => {
    setCustomerId('')
    setSaleDate(new Date().toISOString().slice(0, 10))
    setDueDate('')
    setNotes('')
    setDraftItems([{ product_id: '', quantity: 1, unit_price: 0, tax_rate: 0 }])
  }

  const createSale = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!customerId) {
      setError('Please select a customer.')
      return
    }
    if (draftItems.some(item => !item.product_id || item.quantity <= 0)) {
      setError('Please select products and enter valid quantities.')
      return
    }

    const productIds = draftItems.map(item => Number(item.product_id))
    if (new Set(productIds).size !== productIds.length) {
      setError('Please select each product only once.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        customer_id: Number(customerId),
        sale_date: saleDate,
        due_date: dueDate || null,
        notes: notes.trim() || null,
        items: draftItems.map(item => ({
          product_id: Number(item.product_id),
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          tax_rate: Number(item.tax_rate),
        })),
      }

      await api.post('/sales/', payload)
      setSuccess('Sale created successfully.')
      setShowCreate(false)
      resetForm()
      await loadData()
    } catch (err) {
      setError(getError(err))
    } finally {
      setSaving(false)
    }
  }

  const updateSaleStatus = async (
    sale: Sale,
    action: 'confirm' | 'complete' | 'cancel'
  ) => {
    const messages = {
      confirm: 'Confirm this sale? Stock will be deducted.',
      complete: 'Mark this sale as completed?',
      cancel: 'Cancel this draft sale?',
    }
    if (!window.confirm(messages[action])) return

    setError('')
    setSuccess('')
    try {
      await api.patch(`/sales/${sale.id}/${action}`)
      setSuccess(`Sale ${action}ed successfully.`)
      setSelectedSale(null)
      await loadData()
    } catch (err) {
      setError(getError(err))
    }
  }

  const getCustomerName = (id: number) =>
    customers.find(customer => customer.id === id)?.name || `Customer #${id}`

  const getProductName = (id: number) =>
    products.find(product => product.id === id)?.name || `Product #${id}`

  const statusClass = (status: string) => `sale-status ${status}`

  const roadmapSteps = [
    {
      title: 'Sale Created',
      description: 'Order registered',
      count: stats.draft,
      icon: ClipboardList,
      className: 'created',
    },
    {
      title: 'Confirmed',
      description: 'Stock allocated',
      count: stats.confirmed,
      icon: ShoppingCart,
      className: 'confirmed',
    },
    {
      title: 'Completed',
      description: 'Sale finalized',
      count: stats.completed,
      icon: CircleCheck,
      className: 'completed',
    },
  ]

  return (
    <motion.div
      className="sales-page"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className="sr-glow sr-glow-one" />
      <div className="sr-glow sr-glow-two" />

      <div className="sr-content">
        <header className="sr-page-header">
          <div>
            <span className="sr-eyebrow">REVENUE MANAGEMENT</span>
            <h1>Sales & Invoices</h1>
            <p>Manage customer orders, track sales and generate invoices.</p>
          </div>
          <div className="sr-header-actions">
            <button className="sr-icon-button" onClick={loadData} title="Refresh">
              <RefreshCw size={17} />
            </button>
            <button className="sr-primary-button" onClick={() => {
              setError('')
              setShowCreate(true)
            }}>
              <Plus size={18} /> Create Sale
            </button>
          </div>
        </header>

        {error && (
          <div className="sr-alert error">
            <AlertCircle size={17} /> {error}
            <button onClick={() => setError('')}><X size={15} /></button>
          </div>
        )}
        {success && (
          <div className="sr-alert success">
            <CheckCircle2 size={17} /> {success}
            <button onClick={() => setSuccess('')}><X size={15} /></button>
          </div>
        )}

        <section className="sr-compact-metrics">
          <div><FileText /><strong>{stats.total}</strong><span>Sales</span></div>
          <i />
          <div><Clock3 /><strong>{stats.draft}</strong><span>Draft</span></div>
          <i />
          <div><ShoppingCart /><strong>{stats.confirmed}</strong><span>Confirmed</span></div>
          <i />
          <div className="sr-metric-revenue">
            <IndianRupee /><strong>{money(stats.revenue)}</strong><span>Revenue</span>
          </div>
        </section>

        <section className="sr-roadmap-panel">
          <div className="sr-roadmap-heading">
            <div>
              <span className="sr-eyebrow">SALES PERFORMANCE FLOW</span>
              <h2>Sales Roadmap</h2>
              <p>Follow each transaction through the sales lifecycle.</p>
            </div>
            <span className="sr-roadmap-total">{stats.total} Total Sales</span>
          </div>

          <div className="sr-roadmap">
            <svg className="sr-roadmap-path" viewBox="0 0 1000 270" preserveAspectRatio="none" aria-hidden="true">
              <path className="sr-roadmap-path-shadow" d="M90 70 C230 70 230 205 390 205 S550 65 680 65 S820 205 920 205" />
              <path className="sr-roadmap-path-line" d="M90 70 C230 70 230 205 390 205 S550 65 680 65 S820 205 920 205" />
            </svg>

            {roadmapSteps.map((step, index) => {
              const Icon = step.icon
              return (
                <motion.div
                  key={step.title}
                  className={`sr-roadmap-stop ${step.className} sr-roadmap-stop-${index + 1}`}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.12 }}
                >
                  <div className="sr-roadmap-icon"><Icon size={21} /></div>
                  <div className="sr-roadmap-stop-copy">
                    <strong>{step.title}</strong>
                    <span>{step.description}</span>
                    <b>{step.count} {step.count === 1 ? 'sale' : 'sales'}</b>
                  </div>
                </motion.div>
              )
            })}
            <div className="sr-roadmap-finish">
              <Receipt size={19} />
              <span>Revenue</span>
              <strong>{money(stats.revenue)}</strong>
            </div>
          </div>
        </section>

        <section className="sr-panel">
          <div className="sr-toolbar">
            <div>
              <span className="sr-eyebrow">SALES REGISTER</span>
              <h2>All Sales</h2>
            </div>
            <div className="sr-filters">
              <div className="sr-search">
                <Search size={17} />
                <input
                  placeholder="Search invoice or customer..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">All Status</option>
                <option value="draft">Draft</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="sr-table-wrap">
            <table className="sr-table">
              <thead>
                <tr>
                  <th>Invoice</th><th>Customer</th><th>Sale Date</th>
                  <th>Items</th><th>Total Amount</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="sr-empty">Loading sales...</td></tr>
                ) : filteredSales.length === 0 ? (
                  <tr><td colSpan={7} className="sr-empty">
                    <FileText size={28} />
                    <strong>No sales found</strong>
                    <span>Create your first sale to get started.</span>
                  </td></tr>
                ) : filteredSales.map((sale, index) => (
                  <motion.tr
                    key={sale.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.035 }}
                  >
                    <td>
                      <div className="sr-invoice-cell">
                        <span className="sr-invoice-icon"><FileText size={16} /></span>
                        <strong>{sale.invoice_number}</strong>
                      </div>
                    </td>
                    <td>{getCustomerName(sale.customer_id)}</td>
                    <td>{dateFormat(sale.sale_date)}</td>
                    <td>{sale.items?.length || 0} items</td>
                    <td className="sr-amount">{money(sale.total_amount)}</td>
                    <td><span className={statusClass(sale.status)}>{sale.status}</span></td>
                    <td>
                      <button className="sr-view-button" onClick={() => setSelectedSale(sale)}>
                        <Eye size={15} /> View
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sr-table-footer">
            Showing {filteredSales.length} of {sales.length} sales
          </div>
        </section>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            className="sr-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={e => {
              if (e.target === e.currentTarget) setShowCreate(false)
            }}
          >
            <motion.div
              className="sr-modal sr-create-modal"
              initial={{ opacity: 0, y: 25, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <div className="sr-modal-header">
                <div>
                  <span className="sr-eyebrow">NEW TRANSACTION</span>
                  <h2>Create Sale</h2>
                  <p>Create a sales order and generate its invoice.</p>
                </div>
                <button className="sr-close-button" onClick={() => setShowCreate(false)}>
                  <X size={19} />
                </button>
              </div>

              <form onSubmit={createSale}>
                <div className="sr-form-grid">
                  <label>
                    Customer *
                    <select value={customerId} onChange={e => setCustomerId(e.target.value)} required>
                      <option value="">Select customer</option>
                      {customers.filter(customer => customer.is_active !== false).map(customer => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}{customer.company_name ? ` — ${customer.company_name}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Sale Date *
                    <input type="date" value={saleDate} onChange={e => setSaleDate(e.target.value)} required />
                  </label>
                  <label>
                    Due Date
                    <input type="date" value={dueDate} min={saleDate} onChange={e => setDueDate(e.target.value)} />
                  </label>
                </div>

                <div className="sr-items-heading">
                  <div>
                    <span className="sr-eyebrow">ORDER DETAILS</span>
                    <h3>Products & quantities</h3>
                  </div>
                  <button type="button" className="sr-add-item" onClick={addItem}>
                    <Plus size={15} /> Add Product
                  </button>
                </div>

                <div className="sr-order-items">
                  {draftItems.map((item, index) => (
                    <div className="sr-order-row" key={index}>
                      <label className="sr-product-field">
                        Product
                        <select
                          value={item.product_id}
                          onChange={e => updateDraftItem(index, 'product_id', e.target.value)}
                          required
                        >
                          <option value="">Select product</option>
                          {products.filter(product => product.is_active !== false && product.status !== 'inactive').map(product => (
                            <option key={product.id} value={product.id}>
                              {product.name} {product.sku ? `(${product.sku})` : ''}
                              {` · Stock: ${product.stock_quantity ?? '—'}`}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Qty
                        <input type="number" min="1" value={item.quantity} onChange={e => updateDraftItem(index, 'quantity', Number(e.target.value))} required />
                      </label>
                      <label>
                        Unit Price
                        <input type="number" min="0" step="0.01" value={item.unit_price} onChange={e => updateDraftItem(index, 'unit_price', Number(e.target.value))} required />
                      </label>
                      <label>
                        Tax %
                        <input type="number" min="0" max="100" step="0.01" value={item.tax_rate} onChange={e => updateDraftItem(index, 'tax_rate', Number(e.target.value))} />
                      </label>
                      <button type="button" className="sr-remove-item" onClick={() => removeItem(index)} title="Remove product">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <label className="sr-notes-field">
                  Notes
                  <textarea rows={2} placeholder="Add any notes for this sale..." value={notes} onChange={e => setNotes(e.target.value)} />
                </label>

                <div className="sr-total-box">
                  <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                  <div><span>Tax</span><strong>{money(taxTotal)}</strong></div>
                  <div className="sr-grand-total"><span>Total Amount</span><strong>{money(grandTotal)}</strong></div>
                </div>

                <div className="sr-modal-actions">
                  <button type="button" className="sr-secondary-button" onClick={() => setShowCreate(false)}>Cancel</button>
                  <button type="submit" className="sr-primary-button" disabled={saving}>
                    {saving ? 'Creating...' : <><Plus size={17} /> Create Sale</>}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedSale && (
          <motion.div
            className="sr-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={e => {
              if (e.target === e.currentTarget) setSelectedSale(null)
            }}
          >
            <motion.div
              className="sr-modal sr-invoice-modal"
              initial={{ opacity: 0, y: 25, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <div className="sr-modal-header no-print">
                <div>
                  <span className="sr-eyebrow">SALES DOCUMENT</span>
                  <h2>Invoice Details</h2>
                </div>
                <button className="sr-close-button" onClick={() => setSelectedSale(null)}>
                  <X size={19} />
                </button>
              </div>

              <div className="sr-invoice-paper">
                <div className="sr-invoice-top">
                  <div><span className="sr-invoice-brand">NEXUS</span><small>WORKSPACE</small></div>
                  <div className="sr-invoice-label">
                    <strong>INVOICE</strong><span>{selectedSale.invoice_number}</span>
                  </div>
                </div>

                <div className="sr-invoice-meta">
                  <div><span>Bill To</span><strong>{getCustomerName(selectedSale.customer_id)}</strong></div>
                  <div><span>Invoice Date</span><strong>{dateFormat(selectedSale.sale_date)}</strong></div>
                  <div><span>Due Date</span><strong>{dateFormat(selectedSale.due_date || undefined)}</strong></div>
                  <div><span>Status</span><strong className={statusClass(selectedSale.status)}>{selectedSale.status}</strong></div>
                </div>

                <table className="sr-invoice-table">
                  <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Tax</th><th>Amount</th></tr></thead>
                  <tbody>
                    {selectedSale.items?.map((item, index) => (
                      <tr key={item.id || index}>
                        <td>{getProductName(item.product_id)}</td>
                        <td>{item.quantity}</td>
                        <td>{money(item.unit_price)}</td>
                        <td>{item.tax_rate}%</td>
                        <td>{money(item.line_total ?? item.quantity * item.unit_price * (1 + item.tax_rate / 100))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="sr-invoice-totals">
                  <div><span>Subtotal</span><strong>{money(selectedSale.subtotal)}</strong></div>
                  <div><span>Tax Amount</span><strong>{money(selectedSale.tax_amount)}</strong></div>
                  <div className="sr-grand-total"><span>Total</span><strong>{money(selectedSale.total_amount)}</strong></div>
                </div>

                {selectedSale.notes && (
                  <div className="sr-invoice-notes"><strong>Notes</strong><p>{selectedSale.notes}</p></div>
                )}
                <div className="sr-invoice-footer">Thank you for your business.</div>
              </div>

              <div className="sr-invoice-actions no-print">
                <button className="sr-secondary-button" onClick={() => window.print()}>
                  <Printer size={16} /> Print Invoice
                </button>
                {selectedSale.status === 'draft' && (
                  <>
                    <button className="sr-danger-button" onClick={() => updateSaleStatus(selectedSale, 'cancel')}>
                      <Ban size={15} /> Cancel
                    </button>
                    <button className="sr-primary-button" onClick={() => updateSaleStatus(selectedSale, 'confirm')}>
                      <CheckCircle2 size={16} /> Confirm Sale
                    </button>
                  </>
                )}
                {selectedSale.status === 'confirmed' && (
                  <button className="sr-primary-button" onClick={() => updateSaleStatus(selectedSale, 'complete')}>
                    <CheckCircle2 size={16} /> Complete Sale
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default Sales