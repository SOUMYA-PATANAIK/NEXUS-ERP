
import { Link } from 'react-router-dom'
import { motion, type Variants } from 'framer-motion'
import {
  ArrowRight, ArrowUpRight, Boxes, Users, Package,
  ShoppingCart, ChartNoAxesCombined, Wallet, Truck,
  ShieldCheck, Zap, Workflow, Globe2, Check
} from 'lucide-react'

const reveal: Variants = {
  hidden: { opacity: 0, y: 45 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
  }
}

const features = [
  { icon: Users, title: 'People management', text: 'Organize employees, departments and roles from one connected workspace.' },
  { icon: Package, title: 'Smart inventory', text: 'Keep products, categories and stock movement under control.' },
  { icon: ShoppingCart, title: 'Sales & purchases', text: 'Manage orders, purchases and invoices with a clear workflow.' },
  { icon: Wallet, title: 'Financial visibility', text: 'Understand business activity with meaningful operational insights.' },
  { icon: ChartNoAxesCombined, title: 'Live overview', text: 'See important business numbers without jumping between tools.' },
  { icon: ShieldCheck, title: 'Connected access', text: 'Keep your workspace organized with role-based access.' },
]

const industries = [
  { number: '01', title: 'Retail & commerce', text: 'Manage products, customers, suppliers and sales in one place.', icon: ShoppingCart },
  { number: '02', title: 'Distribution', text: 'Bring purchasing, inventory and order operations together.', icon: Truck },
  { number: '03', title: 'Growing teams', text: 'Keep employee information and departments organized.', icon: Users },
]

function SectionHeading({ label, title, text }: { label: string; title: string; text: string }) {
  return (
    <motion.div className="section-heading" variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }}>
      <span className="section-kicker">{label}</span>
      <h2>{title}</h2>
      <p>{text}</p>
    </motion.div>
  )
}

function ProductVisual() {
  return (
    <motion.div
      className="hero-visual"
      initial={{ opacity: 0, x: 55, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 1, delay: 0.2, ease: 'easeOut' }}
    >
      <div className="visual-orbit orbit-one" />
      <div className="visual-orbit orbit-two" />

      <motion.div className="floating-chip chip-top" animate={{ y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity }}>
        <span className="chip-icon green"><ChartNoAxesCombined size={17} /></span>
        <span><strong>Business insights</strong><small>Everything in view</small></span>
      </motion.div>

      <div className="product-window">
        <div className="window-top">
          <div className="window-brand"><Boxes size={17} /> NEXUS</div>
          <div className="window-dots"><i /><i /><i /></div>
        </div>
        <div className="window-body">
          <div className="window-sidebar">
            <span className="mini-side-active" />
            <span /><span /><span /><span /><span />
          </div>
          <div className="window-main">
            <div className="window-greeting">
              <div><small>BUSINESS OVERVIEW</small><strong>Your workspace</strong></div>
              <span className="window-avatar">N</span>
            </div>
            <div className="mini-stats">
              <div><small>Revenue</small><strong>₹8.4L</strong><em>↗ 12.8%</em></div>
              <div><small>Orders</small><strong>1,284</strong><em>↗ 8.2%</em></div>
            </div>
            <div className="chart-card">
              <div className="chart-heading"><strong>Business performance</strong><small>Last 7 months</small></div>
              <div className="bar-chart">
                {[38, 55, 43, 72, 58, 86, 68, 95, 73, 88, 62, 100].map((height, i) => (
                  <motion.span key={i} initial={{ height: 0 }} animate={{ height: `${height}%` }} transition={{ duration: 0.8, delay: 0.7 + i * 0.06 }} />
                ))}
              </div>
              <div className="chart-months"><span>Jan</span><span>Mar</span><span>May</span><span>Jul</span></div>
            </div>
            <div className="mini-activity">
              <strong>Recent activity</strong>
              <div><i className="activity-dot purple" /><span>New purchase order</span><small>Just now</small></div>
              <div><i className="activity-dot green-dot" /><span>Stock updated</span><small>12 min</small></div>
            </div>
          </div>
        </div>
      </div>

      <motion.div className="floating-chip chip-bottom" animate={{ y: [0, 9, 0] }} transition={{ duration: 4.5, repeat: Infinity }}>
        <span className="chip-icon violet"><Zap size={17} /></span>
        <span><strong>One connected system</strong><small>Less switching. More clarity.</small></span>
      </motion.div>
    </motion.div>
  )
}

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="public-navbar">
        <Link to="/" className="public-brand">
          <span className="brand-symbol"><Boxes size={22} /></span>
          NEXUS<span className="brand-dot">.</span>
        </Link>

        <nav className="public-links">
          <a href="#products">Products</a>
          <a href="#solutions">Solutions</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>

        <div className="public-actions">
          <Link to="/login" className="sign-in-link">Sign in</Link>
          <Link to="/signup" className="nav-cta">Get started <ArrowUpRight size={16} /></Link>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-glow" />
          <div className="hero-inner">
            <motion.div className="hero-copy" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.13 } } }}>
              <motion.div className="hero-pill" variants={reveal}><span /> THE CONNECTED BUSINESS PLATFORM</motion.div>
              <motion.h1 variants={reveal}>Your business.<br />All in <span>one flow.</span></motion.h1>
              <motion.p variants={reveal}>Bring people, products and everyday operations together with one intelligent ERP workspace built to keep your business moving.</motion.p>
              <motion.div className="hero-actions" variants={reveal}>
                <Link to="/login" className="primary-button">Explore workspace <ArrowRight size={18} /></Link>
                <a href="#features" className="secondary-button">Discover features <ArrowUpRight size={17} /></a>
              </motion.div>
              <motion.div className="hero-trust" variants={reveal}>
                <div className="trust-avatars"><span>S</span><span>N</span><span>+</span></div>
                <p><strong>One workspace.</strong><br />Everyday business, simplified.</p>
              </motion.div>
            </motion.div>
            <ProductVisual />
          </div>
          <div className="hero-bottom-note"><span>SCROLL TO EXPLORE</span><div className="scroll-line" /></div>
        </section>

        <section className="logo-strip" id="products">
          <p>ONE WORKSPACE TO CONNECT YOUR BUSINESS</p>
          <div><span><Users /> People</span><span><Package /> Inventory</span><span><ShoppingCart /> Sales</span><span><Wallet /> Finance</span><span><ChartNoAxesCombined /> Insights</span></div>
        </section>

        <section className="features-section section-pad" id="features">
          <SectionHeading label="BUILT FOR YOUR EVERYDAY" title="Everything works better, together." text="Move away from scattered tools. Bring your essential business operations into one connected place." />
          <div className="feature-grid">
            {features.map((feature, i) => {
              const Icon = feature.icon
              return (
                <motion.article className="feature-card" key={feature.title} variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} transition={{ delay: i * 0.08 }}>
                  <div className="feature-icon"><Icon size={22} /></div>
                  <span className="feature-number">0{i + 1}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                  <ArrowUpRight className="feature-arrow" size={19} />
                </motion.article>
              )
            })}
          </div>
        </section>

        <section className="solutions-section section-pad" id="solutions">
          <div className="solutions-inner">
            <div className="solutions-intro">
              <span className="section-kicker">FLEXIBLE BY DESIGN</span>
              <h2>Made for the way<br />business <span>moves.</span></h2>
              <p>From daily operations to growing teams, keep the moving parts of your business connected and easy to manage.</p>
              <Link to="/login" className="text-link">Explore the workspace <ArrowRight size={17} /></Link>
            </div>
            <div className="industry-list">
              {industries.map((item, i) => {
                const Icon = item.icon
                return (
                  <motion.div className="industry-row" key={item.number} variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true }} transition={{ delay: i * 0.12 }}>
                    <span className="industry-number">{item.number}</span>
                    <div className="industry-icon"><Icon size={23} /></div>
                    <div className="industry-copy"><h3>{item.title}</h3><p>{item.text}</p></div>
                    <ArrowUpRight className="industry-arrow" />
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="growth-section section-pad" id="about">
          <motion.div className="growth-panel" variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }}>
            <div className="growth-copy">
              <span className="section-kicker light-kicker">CLARITY THAT SCALES</span>
              <h2>Less busywork.<br />More room to grow.</h2>
              <p>Keep an eye on the work that matters. Nexus brings your operations into focus so your team can spend less time switching tools and more time moving forward.</p>
              <Link to="/login" className="growth-button">Take a closer look <ArrowRight size={17} /></Link>
            </div>
            <div className="growth-stats">
              <div><strong>01</strong><span>Connected workspace</span></div>
              <div><strong>02</strong><span>Organized operations</span></div>
              <div><strong>03</strong><span>Clearer decisions</span></div>
              <div className="growth-orb"><Workflow size={54} /></div>
            </div>
          </motion.div>
        </section>

        <section className="ecosystem-section section-pad">
          <SectionHeading label="THE NEXUS ECOSYSTEM" title="Every part has a place." text="Your teams and business workflows stay connected, from the first order to the final report." />
          <motion.div className="ecosystem-visual" variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <div className="eco-node"><Users /><span>People</span></div>
            <div className="eco-node"><Package /><span>Inventory</span></div>
            <div className="eco-node"><ShoppingCart /><span>Sales</span></div>
            <div className="eco-core"><Boxes size={34} /><strong>NEXUS ERP</strong><small>ONE CONNECTED WORKSPACE</small></div>
            <div className="eco-node"><Truck /><span>Purchases</span></div>
            <div className="eco-node"><Wallet /><span>Finance</span></div>
            <div className="eco-node"><Globe2 /><span>Operations</span></div>
            <div className="eco-lines" />
          </motion.div>
          <div className="ecosystem-note"><Check size={17} /> Connected workflows. One clear view of your business.</div>
        </section>

        <section className="final-cta-section">
          <motion.div className="final-cta" variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <span className="section-kicker">READY WHEN YOU ARE</span>
            <h2>Bring your business<br />into one flow.</h2>
            <p>Start with a clearer view of your everyday operations.</p>
            <Link to="/signup" className="primary-button">Enter Nexus ERP <ArrowRight size={18} /></Link>
          </motion.div>
        </section>
      </main>

      <footer className="public-footer">
        <Link to="/" className="public-brand"><span className="brand-symbol"><Boxes size={20} /></span>NEXUS<span className="brand-dot">.</span></Link>
        <p>One connected workspace for better business flow.</p>
        <span>© 2026 Nexus ERP</span>
      </footer>
    </div>
  )
}
