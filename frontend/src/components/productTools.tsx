import { useEffect, useState } from 'react'
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Barcode,
  QrCode,
  Trash2,
  Download,
  ImagePlus,
  X,
  Printer,
  Loader2
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

type ProductImage = {
  id: number
  image_url: string
  file_name: string
}

type ProductToolsProps = {
  productId: number
  productName: string
  onClose?: () => void
}

export default function ProductTools({
  productId,
  productName,
  onClose
}: ProductToolsProps) {
  const [images, setImages] = useState<ProductImage[]>([])
  const [codes, setCodes] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'images' | 'codes' | 'import'>('images')

  const token = localStorage.getItem('token')

  const headers: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {}

  const request = async (url: string, options: RequestInit = {}) => {
    const requestHeaders = new Headers(headers)
    new Headers(options.headers).forEach((value, key) => {
      requestHeaders.set(key, value)
    })

    const response = await fetch(`${API_URL}/api${url}`, {
      ...options,
      headers: requestHeaders
    })

    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      throw new Error(data.detail || 'Something went wrong')
    }

    return response
  }

  const loadImages = async () => {
    try {
      const response = await request(`/product-tools/${productId}/images`)
      setImages(await response.json())
    } catch (err: any) {
      setError(err.message)
    }
  }

  const loadCodes = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await request(`/product-tools/${productId}/codes`)
      setCodes(await response.json())
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadImages()
  }, [productId])

  const uploadImages = async (files: FileList | null) => {
    if (!files) return

    setUploading(true)
    setError('')
    setMessage('')

    try {
      for (const file of Array.from(files)) {
        const formData = new FormData()
        formData.append('file', file)

        await request(`/product-tools/${productId}/images`, {
          method: 'POST',
          body: formData
        })
      }

      setMessage('Product images uploaded successfully.')
      await loadImages()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const deleteImage = async (imageId: number) => {
    if (!window.confirm('Delete this product image?')) return

    try {
      await request(`/product-tools/images/${imageId}`, {
        method: 'DELETE'
      })

      setImages(prev => prev.filter(image => image.id !== imageId))
      setMessage('Image deleted successfully.')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const downloadFile = async (path: string, filename: string) => {
    try {
      const response = await request(path)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()

      URL.revokeObjectURL(url)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const importFile = async (file: File) => {
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await request('/product-tools/import', {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      setMessage(
        `Imported: ${result.imported} | Failed: ${result.failed}`
      )

      if (result.errors?.length) {
        setError(
          result.errors
            .slice(0, 5)
            .map((item: any) => `Row ${item.row}: ${item.error}`)
            .join('\n')
        )
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const printCodes = () => {
    if (!codes) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <html>
        <head>
          <title>Product Codes - ${productName}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              padding: 30px;
            }
            img {
              max-width: 320px;
              display: block;
              margin: 20px auto;
            }
          </style>
        </head>
        <body>
          <h2>${productName}</h2>
          <p>SKU: ${codes.sku}</p>
          <h3>Barcode</h3>
          <img src="${codes.barcode}" />
          <h3>QR Code</h3>
          <img src="${codes.qr_code}" />
          <script>window.onload = () => window.print()</script>
        </body>
      </html>
    `)

    printWindow.document.close()
  }

  return (
    <div className="product-tools-overlay">
      <div className="product-tools-modal">
        <div className="product-tools-header">
          <div>
            <span className="product-tools-eyebrow">INVENTORY TOOLS</span>
            <h2>{productName}</h2>
            <p>Manage product images, codes and bulk inventory.</p>
          </div>

          <button className="product-tools-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="product-tools-tabs">
          <button
            className={activeTab === 'images' ? 'active' : ''}
            onClick={() => setActiveTab('images')}
          >
            <ImagePlus size={16} /> Images
          </button>

          <button
            className={activeTab === 'codes' ? 'active' : ''}
            onClick={() => {
              setActiveTab('codes')
              if (!codes) loadCodes()
            }}
          >
            <Barcode size={16} /> Barcode & QR
          </button>

          <button
            className={activeTab === 'import' ? 'active' : ''}
            onClick={() => setActiveTab('import')}
          >
            <FileSpreadsheet size={16} /> Import / Export
          </button>
        </div>

        {message && <div className="product-tools-success">{message}</div>}
        {error && <div className="product-tools-error">{error}</div>}

        {activeTab === 'images' && (
          <section className="product-tools-section">
            <div className="product-tools-section-heading">
              <div>
                <h3>Product Gallery</h3>
                <p>Upload multiple product images. JPG, PNG or WEBP, max 5 MB each.</p>
              </div>

              <label className="product-tools-primary-btn">
                {uploading ? <Loader2 className="spin" size={17} /> : <Upload size={17} />}
                {uploading ? 'Uploading...' : 'Upload Images'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  disabled={uploading}
                  onChange={e => {
                    uploadImages(e.target.files)
                    e.currentTarget.value = ''
                  }}
                />
              </label>
            </div>

            <div className="product-tools-image-grid">
              {images.map(image => (
                <div className="product-tools-image-card" key={image.id}>
                  <img
                    src={`${API_URL}${image.image_url}`}
                    alt={image.file_name}
                  />

                  <div className="product-tools-image-footer">
                    <span title={image.file_name}>{image.file_name}</span>
                    <button onClick={() => deleteImage(image.id)} title="Delete image">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}

              {images.length === 0 && (
                <div className="product-tools-empty">
                  <ImagePlus size={35} />
                  <strong>No images uploaded</strong>
                  <span>Upload product photos to build its gallery.</span>
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'codes' && (
          <section className="product-tools-section">
            {loading && <div className="product-tools-loading"><Loader2 className="spin" /> Generating codes...</div>}

            {codes && (
              <>
                <div className="product-code-grid">
                  <div className="product-code-card">
                    <h3><Barcode size={18} /> Barcode</h3>
                    <img src={codes.barcode} alt="Product barcode" />
                    <strong>{codes.sku}</strong>
                  </div>

                  <div className="product-code-card">
                    <h3><QrCode size={18} /> QR Code</h3>
                    <img src={codes.qr_code} alt="Product QR code" />
                    <strong>{codes.name}</strong>
                  </div>
                </div>

                <button className="product-tools-primary-btn" onClick={printCodes}>
                  <Printer size={17} /> Print Product Labels
                </button>
              </>
            )}

            {!codes && !loading && (
              <button className="product-tools-primary-btn" onClick={loadCodes}>
                Generate Barcode & QR
              </button>
            )}
          </section>
        )}

        {activeTab === 'import' && (
          <section className="product-tools-section">
            <h3>Bulk Product Management</h3>
            <p>Import products from Excel or CSV, or export your current inventory.</p>

            <div className="product-tools-action-grid">
              <button
                onClick={() => downloadFile('/product-tools/template', 'product_template.xlsx')}
              >
                <Download size={20} />
                <strong>Download Template</strong>
                <span>Get the required Excel format.</span>
              </button>

              <button
                onClick={() => downloadFile('/product-tools/export/excel', 'inventory.xlsx')}
              >
                <FileSpreadsheet size={20} />
                <strong>Export Excel</strong>
                <span>Download all inventory records.</span>
              </button>

              <button
                onClick={() => downloadFile('/product-tools/export/csv', 'inventory.csv')}
              >
                <FileText size={20} />
                <strong>Export CSV</strong>
                <span>Download inventory in CSV format.</span>
              </button>

              <label className="product-tools-import-card">
                <Upload size={20} />
                <strong>Import Products</strong>
                <span>Upload an XLSX or CSV file.</span>
                <input
                  type="file"
                  accept=".xlsx,.csv"
                  hidden
                  onChange={e => {
                    const file = e.target.files?.[0]
                    if (file) importFile(file)
                    e.currentTarget.value = ''
                  }}
                />
              </label>
            </div>
          </section>
        )}

        <div className="product-tools-bottom">
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}