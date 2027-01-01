
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  User,
  Building2,
} from 'lucide-react'
import api from '../services/api'
import './Login.css'

export default function Signup() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      await api.post('/auth/register', {
        full_name: fullName,
        email,
        password,
      })

      setSuccess('Account created successfully! Redirecting to sign in...')

      setTimeout(() => {
        navigate('/login')
      }, 1500)
    } catch (err: any) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to create account. Please check your details.'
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
            YOUR BUSINESS STARTS HERE
          </span>

          <h1>
            Build better.
            <br />
            <span>Work smarter.</span>
          </h1>

          <p>
            Bring your business operations together.
            Create your account and get started with NEXUS ERP.
          </p>

          <div className="login-trust">
            <Building2 size={19} />
            One platform for your entire business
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
            <span className="login-small-label">GET STARTED</span>
            <h2>Create account</h2>
            <p>Enter your details to register your workspace account.</p>
          </div>

          <form onSubmit={handleSignup}>
            <label htmlFor="fullName">Full name</label>
            <div className="login-input-wrap">
              <User size={18} />
              <input
                id="fullName"
                type="text"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>

            <label htmlFor="signupEmail">Email address</label>
            <div className="login-input-wrap">
              <Mail size={18} />
              <input
                id="signupEmail"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <label htmlFor="signupPassword">Password</label>
            <div className="login-input-wrap">
              <LockKeyhole size={18} />
              <input
                id="signupPassword"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="confirmPassword">Confirm password</label>
            <div className="login-input-wrap">
              <LockKeyhole size={18} />
              <input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            {error && <div className="login-error">{error}</div>}

            {success && (
              <div style={{
                background: '#edf8e8',
                color: '#386b28',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '15px'
              }}>
                {success}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create account'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="login-signup">
            Already have an account?
            <Link to="/login"> Sign in</Link>
          </div>

          <Link to="/" className="login-back">
            ← Back to home
          </Link>
        </motion.div>
      </div>
    </main>
  )
}
