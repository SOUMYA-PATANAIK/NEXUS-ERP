import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Search, Plus, X, ShoppingCart, Package,
  RefreshCw, Eye, CheckCircle2, Clock, Ban, Trash2,
  ClipboardList, Truck, Boxes
} from 'lucide-react'
import api from '../services/api'
import './BusinessModules.css'

type Supplier = { id: number; name: string; is_active: boolean }
type Product = {
  id: number; name: string; sku: string; cost_price: number
  stock_quantity: number; is_active: boolean
}
type PurchaseItem = {
  id?: number; product_id: number; quantity: number
  unit_price: number; tax_rate: number; line_total?: number
}
type Purchase = {
  id: number; purchase_number: string; supplier_id: number
  purchase_date: string; expected_date?: string
  subtotal: number; tax_amount: number; total_amount: number
  status: string; notes?: string; items: PurchaseItem[]
}
type DraftItem = {
  product_id: string; quantity: string
  unit_price: string; tax_rate: string
}

const newItem = (): DraftItem => ({
  product_id: '', quantity: '1', unit_price: '0', tax_rate: '0',
})

export default function Purchases() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [detail, setDetail] = useState<Purchase | null>(null)
  const [supplierId, setSupplierId] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10))
  const [expectedDate, setExpectedDate] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<DraftItem[]>([newItem()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [purchaseRes, supplierRes, productRes] = await Promise.all([
        api.get('/purchases/', { params: { skip: 0, limit: 100 } }),
        api.get('/suppliers/', { params: { skip: 0, limit: 100 } }),
        api.get('/products/', { params: { active_only: true, limit: 100 } }),
      ])

      setPurchases(Array.isArray(purchaseRes.data) ? purchaseRes.data : purchaseRes.data.items || [])
      const supplierData = Array.isArray(supplierRes.data) ? supplierRes.data : supplierRes.data.items || []
      const productData = Array.isArray(productRes.data) ? productRes.data : productRes.data.items || []
      setSuppliers(supplierData.filter((s: Supplier) => s.is_active))
      setProducts(productData.filter((p: Product) => p.is_active))
      setError('')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load purchase data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const filtered = useMemo(() => purchases.filter((purchase) => {
    const supplier = suppliers.find((s) => s.id === purchase.supplier_id)
    const query = search.toLowerCase()
    const matchesSearch =
      purchase.purchase_number.toLowerCase().includes(query) ||
      (supplier?.name || '').toLowerCase().includes(query)
    return matchesSearch && (statusFilter === 'all' || purchase.status === statusFilter)
  }), [purchases, suppliers, search, statusFilter])

  const counts = useMemo(() => ({
    total: purchases.length,
    pending: purchases.filter(p => ['draft', 'ordered'].includes(p.status)).length,
    received: purchases.filter(p => p.status === 'received').length,
    cancelled: purchases.filter(p => p.status === 'cancelled').length,
    value: purchases.reduce((sum, p) => sum + Number(p.total_amount || 0), 0),
    draft: purchases.filter(p => p.status === 'draft').length,
    ordered: purchases.filter(p => p.status === 'ordered').length,
  }), [purchases])

  const supplierName = (id: number) =>
    suppliers.find(s => s.id === id)?.name || `Supplier #${id}`

  const itemTotals = items.map(item => {
    const quantity = Number(item.quantity) || 0
    const price = Number(item.unit_price) || 0
    const tax = Number(item.tax_rate) || 0
    const lineSubtotal = quantity * price
    return {
      subtotal: lineSubtotal,
      tax: lineSubtotal * tax / 100,
      total: lineSubtotal * (1 + tax / 100),
    }
  })

  const subtotal = itemTotals.reduce((sum, item) => sum + item.subtotal, 0)
  const taxAmount = itemTotals.reduce((sum, item) => sum + item.tax, 0)
  const totalAmount = subtotal + taxAmount

  const updateItem = (index: number, field: keyof DraftItem, value: string) => {
    setItems(previous => previous.map((item, i) => {
      if (i !== index) return item
      const updated = { ...item, [field]: value }
      if (field === 'product_id') {
        const product = products.find(p => String(p.id) === value)
        if (product) updated.unit_price = String(product.cost_price ?? 0)
      }
      return updated
    }))
  }

  const openCreate = () => {
    setSupplierId('')
    setPurchaseDate(new Date().toISOString().slice(0, 10))
    setExpectedDate('')
    setNotes('')
    setItems([newItem()])
    setError('')
    setModalOpen(true)
  }

  const createPurchase = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const selectedIds = items.map(item => Number(item.product_id))
    if (selectedIds.some(id => !id)) {
      setError('Please select a product for every item.')
      setSaving(false)
      return
    }
    if (new Set(selectedIds).size !== selectedIds.length) {
      setError('A product can only be added once. Combine its quantity instead.')
      setSaving(false)
      return
    }

    const payload = {
      supplier_id: Number(supplierId),
      purchase_date: purchaseDate,
      expected_date: expectedDate || null,
      notes: notes.trim() || null,
      items: items.map(item => ({
        product_id: Number(item.product_id),
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        tax_rate: Number(item.tax_rate),
      })),
    }

    try {
      await api.post('/purchases/', payload)
      setModalOpen(false)
      setSuccess('Purchase draft created successfully.')
      await loadData()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to create purchase.')
    } finally {
      setSaving(false)
    }
  }

  const performAction = async (purchase: Purchase, action: 'order' | 'receive' | 'cancel') => {
    const messages = {
      order: 'Place this purchase order?',
      receive: 'Confirm receipt? Product stock will increase.',
      cancel: 'Cancel this purchase?',
    }
    if (!window.confirm(messages[action])) return

    try {
      await api.patch(`/purchases/${purchase.id}/${action}`)
      setSuccess(`Purchase ${action === 'order' ? 'ordered' : action === 'receive' ? 'received' : 'cancelled'} successfully.`)
      if (detail?.id === purchase.id) setDetail(null)
      await loadData()
    } catch (err: any) {
      setError(err.response?.data?.detail || `Unable to ${action} purchase.`)
    }
  }

  const openDetail = async (purchase: Purchase) => {
    try {
      const response = await api.get(`/purchases/${purchase.id}`)
      setDetail(response.data)
    } catch {
      setDetail(purchase)
    }
  }

  const money = (value: number) =>
    `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const statusClass = (status: string) => {
    if (status === 'received') return 'received'
    if (status === 'ordered') return 'ordered'
    if (status === 'cancelled') return 'cancelled'
    return 'draft'
  }

  const userRole = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}').role || 'employee' }
    catch { return 'employee' }
  })()
  const canManage = ['admin', 'manager'].includes(userRole)

  const journeySteps = [
    { label: 'Purchase Draft', sub: 'Order created', icon: ClipboardList, count: counts.draft, color: 'draft' },
    { label: 'Order Placed', sub: 'Supplier notified', icon: ShoppingCart, count: counts.ordered, color: 'ordered' },
    { label: 'In Progress', sub: 'Awaiting delivery', icon: Truck, count: counts.ordered, color: 'progress' },
    { label: 'Received', sub: 'Stock updated', icon: Package, count: counts.received, color: 'received' },
  ]

  return (
    <div className="business-page purchase-theme">
      <div className="business-glow business-glow-one" />
      <div className="business-glow business-glow-two" />

      <div className="business-heading purchase-heading-new">
        <div>
          <span className="business-kicker">NEXUS WORKSPACE / PROCUREMENT</span>
          <h1>Purchase Management</h1>
          <p>Create purchase orders, track deliveries and manage procurement.</p>
        </div>
        <div className="purchase-header-actions">
          <button className="business-refresh" onClick={loadData}><RefreshCw size={16} /> Refresh</button>
          {canManage && <button className="business-primary-btn" onClick={openCreate}><Plus size={17} /> New Purchase</button>}
        </div>
      </div>

      {error && !modalOpen && <div className="business-alert error">{error}</div>}
      {success && <div className="business-alert success">{success}<button onClick={() => setSuccess('')}><X size={15} /></button></div>}

      <div className="purchase-metrics-strip">
        <div><ShoppingCart /><strong>{counts.total}</strong><span>Purchases</span></div>
        <i />
        <div><Clock /><strong>{counts.pending}</strong><span>Pending</span></div>
        <i />
        <div><CheckCircle2 /><strong>{counts.received}</strong><span>Received</span></div>
        <i />
        <div className="purchase-metric-value"><Package /><strong>{money(counts.value)}</strong><span>Total Purchase Value</span></div>
      </div>

      <section className="purchase-journey-panel">
        <div className="purchase-journey-heading">
          <div>
            <span className="purchase-section-kicker">PROCUREMENT WORKFLOW</span>
            <h2>Purchase Journey</h2>
            <p>Track every purchase from order creation to stock arrival.</p>
          </div>
          <span className="purchase-journey-total">{counts.total} Total Orders</span>
        </div>

        <div className="purchase-journey-track">
          {journeySteps.map((step, index) => {
            const Icon = step.icon
            return (
              <motion.div
                className={`purchase-journey-step ${step.color}`}
                key={step.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.09 }}
              >
                <div className="purchase-journey-node">
                  <Icon size={21} />
                  <span>{index + 1}</span>
                </div>
                <div className="purchase-journey-copy">
                  <strong>{step.label}</strong>
                  <small>{step.sub}</small>
                  <b>{step.count} {step.count === 1 ? 'order' : 'orders'}</b>
                </div>
                {index < journeySteps.length - 1 && <div className="purchase-journey-arrow">›</div>}
              </motion.div>
            )
          })}
        </div>
      </section>

      <section className="business-panel">
        <div className="business-panel-head">
          <div><h2>Purchase Orders</h2><p>Monitor procurement and incoming stock.</p></div>
        </div>

        <div className="business-filters">
          <div className="business-search">
            <Search size={17} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search purchase or supplier..." />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="ordered">Ordered</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <span className="business-count">{filtered.length} purchases</span>
        </div>

        <div className="business-table-wrap">
          <table className="business-table purchase-table">
            <thead><tr><th>Purchase</th><th>Supplier</th><th>Purchase Date</th><th>Items</th><th>Total Amount</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={7} className="business-empty">Loading purchases...</td></tr> :
                filtered.length === 0 ? <tr><td colSpan={7} className="business-empty">No purchases found.</td></tr> :
                filtered.map(purchase => (
                  <tr key={purchase.id}>
                    <td><strong>{purchase.purchase_number}</strong><small>#{purchase.id}</small></td>
                    <td>{supplierName(purchase.supplier_id)}</td>
                    <td>{purchase.purchase_date}</td>
                    <td>{purchase.items?.length || 0} products</td>
                    <td><strong>{money(purchase.total_amount)}</strong></td>
                    <td><span className={`business-status ${statusClass(purchase.status)}`}>{purchase.status}</span></td>
                    <td>
                      <div className="business-row-actions">
                        <button title="View details" onClick={() => openDetail(purchase)}><Eye size={15} /></button>
                        {canManage && purchase.status === 'draft' && <button title="Place order" onClick={() => performAction(purchase, 'order')}><CheckCircle2 size={15} /></button>}
                        {canManage && purchase.status === 'ordered' && <button title="Receive purchase" onClick={() => performAction(purchase, 'receive')}><Package size={15} /></button>}
                        {canManage && ['draft', 'ordered'].includes(purchase.status) && <button title="Cancel purchase" onClick={() => performAction(purchase, 'cancel')}><Ban size={15} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="business-modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModalOpen(false)}>
          <motion.div className="business-modal purchase-modal" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="business-modal-head">
              <div><span className="business-kicker">NEXUS WORKSPACE / PROCUREMENT</span><h2>Create Purchase</h2></div>
              <button onClick={() => setModalOpen(false)}><X size={19} /></button>
            </div>

            <form onSubmit={createPurchase} className="business-form">
              <label className="full">Supplier
                <select required value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                  <option value="">Select supplier</option>
                  {suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                </select>
              </label>
              <label>Purchase Date<input type="date" required value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} /></label>
              <label>Expected Date<input type="date" min={purchaseDate} value={expectedDate} onChange={e => setExpectedDate(e.target.value)} /></label>

              <div className="purchase-items-editor full">
                <div className="purchase-items-title">
                  <strong>Purchase Items</strong>
                  <button type="button" className="business-secondary-btn" onClick={() => setItems([...items, newItem()])}><Plus size={14} /> Add Item</button>
                </div>
                {items.map((item, index) => (
                  <div className="purchase-item-row" key={index}>
                    <label className="full">Product
                      <select required value={item.product_id} onChange={e => updateItem(index, 'product_id', e.target.value)}>
                        <option value="">Select product</option>
                        {products.map(product => <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>)}
                      </select>
                    </label>
                    <label>Quantity<input required type="number" min="1" step="1" value={item.quantity} onChange={e => updateItem(index, 'quantity', e.target.value)} /></label>
                    <label>Unit Price<input required type="number" min="0" step="0.01" value={item.unit_price} onChange={e => updateItem(index, 'unit_price', e.target.value)} /></label>
                    <label>Tax %<input required type="number" min="0" max="100" step="0.01" value={item.tax_rate} onChange={e => updateItem(index, 'tax_rate', e.target.value)} /></label>
                    <div className="purchase-line-total">{money(itemTotals[index]?.total || 0)}</div>
                    {items.length > 1 && <button type="button" className="purchase-remove-item" onClick={() => setItems(items.filter((_, i) => i !== index))}><Trash2 size={15} /></button>}
                  </div>
                ))}
              </div>

              <label className="full">Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional purchase notes..." /></label>
              <div className="purchase-totals full">
                <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                <div><span>Tax</span><strong>{money(taxAmount)}</strong></div>
                <div className="grand-total"><span>Total Amount</span><strong>{money(totalAmount)}</strong></div>
              </div>
              {error && <p className="business-form-error">{error}</p>}
              <div className="business-form-footer">
                <button type="button" className="business-secondary-btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button disabled={saving || !items.length} className="business-primary-btn">{saving ? 'Creating...' : 'Create Draft'}</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {detail && (
        <div className="business-modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setDetail(null)}>
          <motion.div className="business-modal purchase-detail-modal" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="business-modal-head">
              <div><span className="business-kicker">PURCHASE DETAILS</span><h2>{detail.purchase_number}</h2></div>
              <button onClick={() => setDetail(null)}><X size={19} /></button>
            </div>
            <div className="purchase-detail-meta">
              <span>Supplier: <strong>{supplierName(detail.supplier_id)}</strong></span>
              <span>Date: <strong>{detail.purchase_date}</strong></span>
              <span>Status: <strong className={`business-status ${statusClass(detail.status)}`}>{detail.status}</strong></span>
            </div>
            <div className="business-table-wrap">
              <table className="business-table">
                <thead><tr><th>Product ID</th><th>Qty</th><th>Unit Price</th><th>Tax</th><th>Total</th></tr></thead>
                <tbody>
                  {detail.items?.map((item, index) => (
                    <tr key={item.id || index}>
                      <td>#{item.product_id}</td><td>{item.quantity}</td>
                      <td>{money(item.unit_price)}</td><td>{item.tax_rate}%</td>
                      <td>{money(item.line_total || item.quantity * item.unit_price * (1 + item.tax_rate / 100))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="purchase-totals">
              <div><span>Subtotal</span><strong>{money(detail.subtotal)}</strong></div>
              <div><span>Tax</span><strong>{money(detail.tax_amount)}</strong></div>
              <div className="grand-total"><span>Total</span><strong>{money(detail.total_amount)}</strong></div>
            </div>
            {canManage && (
              <div className="business-form-footer">
                {detail.status === 'draft' && <button className="business-primary-btn" onClick={() => performAction(detail, 'order')}>Place Order</button>}
                {detail.status === 'ordered' && <button className="business-primary-btn" onClick={() => performAction(detail, 'receive')}>Mark Received</button>}
                {['draft', 'ordered'].includes(detail.status) && <button className="business-secondary-btn" onClick={() => performAction(detail, 'cancel')}>Cancel Purchase</button>}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  )
}