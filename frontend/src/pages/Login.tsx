
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import api from '../services/api'
import './Login.css'

interface LoginResponse {
  access_token: string
  token_type: string
  user: {
    id: number
    full_name: string
    email: string
    role: string
    is_active: boolean
  }
}

export default function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const formData = new URLSearchParams()
      formData.append('username', email.trim())
      formData.append('password', password)

      const response = await api.post<LoginResponse>(
        '/auth/login',
        formData,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      )

      const loggedInUser = response.data.user
      const role = loggedInUser.role.toLowerCase()

      if (role !== 'admin' && role !== 'user') {
        setError('Your account does not have a valid workspace role.')
        return
      }

      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(loggedInUser))

      navigate('/app', { replace: true })

    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to sign in. Please check your email and password.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <motion.div
        className="login-left"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <Link to="/" className="login-brand">
          <span className="login-brand-icon">N</span>
          <span>NEXUS<span className="brand-highlight">.</span></span>
        </Link>

        <div className="login-intro">
          <span className="login-eyebrow">
            <span className="online-dot" />
            ENTERPRISE MANAGEMENT PLATFORM
          </span>

          <h1>
            Everything connected.
            <br />
            <span>One workspace.</span>
          </h1>

          <p>
            Manage your people, inventory, sales and business
            operations from one intelligent workspace.
          </p>

          <div className="login-trust">
            <ShieldCheck size={19} />
            Secure access to your business workspace
          </div>
        </div>

        <div className="login-footer">
          © 2026 NEXUS ERP. All rights reserved.
        </div>
      </motion.div>

      <div className="login-right">
        <motion.div
          className="login-card"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <div className="login-card-heading">
            <span className="login-small-label">WELCOME BACK</span>
            <h2>Sign in</h2>
            <p>Enter your credentials to access your workspace.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label htmlFor="email">Email address</label>

            <div className="login-input-wrap">
              <Mail size={18} />
              <input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <label htmlFor="password">Password</label>

            <div className="login-input-wrap">
              <LockKeyhole size={18} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in to workspace'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="login-signup">
            Don't have an account?
            <Link to="/signup"> Create account</Link>
          </div>

          <Link to="/" className="login-back">
            ← Back to home
          </Link>
        </motion.div>
      </div>
    </main>
  )
}
