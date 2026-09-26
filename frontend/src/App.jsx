import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [backendStatus, setBackendStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeEndpoint, setActiveEndpoint] = useState('/api/status')
  const [endpointData, setEndpointData] = useState(null)
  const [endpointLoading, setEndpointLoading] = useState(false)
  const [latency, setLatency] = useState(null)

  // DB & Redis items state
  const [itemsData, setItemsData] = useState({ items: [], source: '', cacheHit: false, ttlRemaining: 0 })
  const [newItemTitle, setNewItemTitle] = useState('')
  const [addingItem, setAddingItem] = useState(false)
  const [itemsLoading, setItemsLoading] = useState(false)
  const [cacheActionMsg, setCacheActionMsg] = useState('')

  const fetchStatus = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/status')
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      const data = await res.json()
      setBackendStatus(data)
    } catch (err) {
      console.error('Error fetching backend status:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchItems = async (skipCache = false) => {
    try {
      setItemsLoading(true)
      const url = skipCache ? '/api/items?skipCache=true' : '/api/items'
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setItemsData(data)
    } catch (err) {
      console.error('Error fetching items:', err)
    } finally {
      setItemsLoading(false)
    }
  }

  const handleAddItem = async (e) => {
    e.preventDefault()
    if (!newItemTitle.trim()) return

    try {
      setAddingItem(true)
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newItemTitle }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setNewItemTitle('')
      setCacheActionMsg('✓ Note saved to PostgreSQL! Redis cache was automatically invalidated.')
      await fetchItems()
      await fetchStatus()
      setTimeout(() => setCacheActionMsg(''), 4500)
    } catch (err) {
      alert(`Failed to add item: ${err.message}`)
    } finally {
      setAddingItem(false)
    }
  }

  const handleClearCache = async () => {
    try {
      const res = await fetch('/api/cache/clear', { method: 'POST' })
      const data = await res.json()
      setCacheActionMsg(`✓ ${data.message}`)
      await fetchStatus()
      await fetchItems()
      setTimeout(() => setCacheActionMsg(''), 4000)
    } catch (err) {
      console.error('Failed to clear cache:', err)
    }
  }

  const testEndpoint = async (path) => {
    try {
      setActiveEndpoint(path)
      setEndpointLoading(true)
      const startTime = performance.now()
      const res = await fetch(path)
      const duration = Math.round(performance.now() - startTime)
      setLatency(duration)
      const data = await res.json()
      setEndpointData({ status: res.status, ok: res.ok, latencyMs: duration, data })
    } catch (err) {
      setEndpointData({ error: err.message })
    } finally {
      setEndpointLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    fetchItems()
    testEndpoint('/api/status')
  }, [])

  const isDbConnected = backendStatus?.database?.connected
  const isRedisConnected = backendStatus?.redis?.connected

  return (
    <div className="app-layout">
      {/* Top Navbar */}
      <header className="top-navbar">
        <div className="nav-container">
          <div className="brand">
            <div className="brand-logo">🐳</div>
            <div className="brand-text">
              <span className="brand-title">Docker Compose Cluster</span>
              <span className="brand-tag">Multi-Container Environment</span>
            </div>
          </div>

          <div className="nav-stats">
            <div className="cluster-health">
              <span className="status-dot-pulse"></span>
              <span className="health-text">All 4 Services Healthy</span>
            </div>
            <div className="stat-pill">
              <span className="stat-label">Redis Hits:</span>
              <span className="stat-val">{backendStatus?.redis?.hits ?? 0}</span>
            </div>
            <button className="nav-refresh-btn" onClick={() => { fetchStatus(); fetchItems(); testEndpoint(activeEndpoint); }}>
              ↻ Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* Service Cards (Grid of 4) */}
        <section className="section-block">
          <div className="section-title-row">
            <h2>Microservices &amp; Infrastructure</h2>
            <span className="section-badge">Bridge Network: app-network</span>
          </div>

          <div className="services-grid">
            {/* Frontend Service */}
            <div className="service-card theme-frontend">
              <div className="card-top">
                <div className="service-avatar">⚛️</div>
                <div className="service-meta">
                  <h3>Frontend</h3>
                  <span className="tech-badge">React 18 &bull; Vite (HMR)</span>
                </div>
                <div className="status-tag status-green">Online</div>
              </div>
              <div className="card-specs">
                <div className="spec-row">
                  <span className="spec-name">Container</span>
                  <code className="spec-code">frontend</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Port</span>
                  <code className="spec-code">localhost:3000 (HMR)</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Proxy</span>
                  <code className="spec-code">/api/* &rarr; backend:3001</code>
                </div>
              </div>
            </div>

            {/* Backend Service */}
            <div className="service-card theme-backend">
              <div className="card-top">
                <div className="service-avatar">🦁</div>
                <div className="service-meta">
                  <h3>Backend</h3>
                  <span className="tech-badge">NestJS 11 &bull; Node 20</span>
                </div>
                {loading ? (
                  <div className="status-tag status-yellow">Checking</div>
                ) : error ? (
                  <div className="status-tag status-red">Offline</div>
                ) : (
                  <div className="status-tag status-green">Connected</div>
                )}
              </div>
              <div className="card-specs">
                <div className="spec-row">
                  <span className="spec-name">Container</span>
                  <code className="spec-code">backend</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Port</span>
                  <code className="spec-code">localhost:3001</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Uptime</span>
                  <span className="spec-val">
                    {backendStatus?.uptimeSeconds !== undefined ? `${backendStatus.uptimeSeconds}s` : '...'}
                  </span>
                </div>
              </div>
            </div>

            {/* PostgreSQL Service */}
            <div className="service-card theme-postgres">
              <div className="card-top">
                <div className="service-avatar">🐘</div>
                <div className="service-meta">
                  <h3>PostgreSQL</h3>
                  <span className="tech-badge">Postgres 16 Alpine</span>
                </div>
                {loading ? (
                  <div className="status-tag status-yellow">Checking</div>
                ) : isDbConnected ? (
                  <div className="status-tag status-green">Healthy</div>
                ) : (
                  <div className="status-tag status-red">Offline</div>
                )}
              </div>
              <div className="card-specs">
                <div className="spec-row">
                  <span className="spec-name">Container</span>
                  <code className="spec-code">postgres</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Port</span>
                  <code className="spec-code">5433 &rarr; 5432</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Database</span>
                  <code className="spec-code">docker_training</code>
                </div>
              </div>
            </div>

            {/* Redis Service */}
            <div className="service-card theme-redis">
              <div className="card-top">
                <div className="service-avatar">🔴</div>
                <div className="service-meta">
                  <h3>Redis</h3>
                  <span className="tech-badge">Redis 7 Alpine</span>
                </div>
                {loading ? (
                  <div className="status-tag status-yellow">Checking</div>
                ) : isRedisConnected ? (
                  <div className="status-tag status-green">Healthy</div>
                ) : (
                  <div className="status-tag status-red">Offline</div>
                )}
              </div>
              <div className="card-specs">
                <div className="spec-row">
                  <span className="spec-name">Container</span>
                  <code className="spec-code">redis</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Port</span>
                  <code className="spec-code">6380 &rarr; 6379</code>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Cached Keys</span>
                  <span className="spec-val">{backendStatus?.redis?.cachedKeys ?? 0} keys</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Data & Cache Pipeline Showcase */}
        <section className="section-block">
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title-group">
                <h3>Data Persistence &amp; Caching Pipeline</h3>
                <p className="panel-subtitle">
                  Queries are fetched from Redis RAM (&lt; 2ms). On cache miss, data is read from PostgreSQL and cached for 60s.
                </p>
              </div>

              <div className="panel-actions">
                <button
                  className="btn-action btn-primary"
                  onClick={() => fetchItems(false)}
                  title="Query via Redis cache layer"
                >
                  ⚡ Read (Use Cache)
                </button>
                <button
                  className="btn-action btn-secondary"
                  onClick={() => fetchItems(true)}
                  title="Force direct read from PostgreSQL"
                >
                  🐘 Bypass Cache (Direct DB)
                </button>
                <button
                  className="btn-action btn-danger"
                  onClick={handleClearCache}
                  title="Invalidate Redis cache key"
                >
                  🗑 Flush Cache
                </button>
              </div>
            </div>

            {/* Pipeline Telemetry Strip */}
            <div className={`telemetry-strip ${itemsData.cacheHit ? 'is-hit' : 'is-miss'}`}>
              <div className="telemetry-item">
                <span className="telemetry-label">Status:</span>
                <span className="telemetry-badge">
                  {itemsData.cacheHit ? '⚡ CACHE HIT (Redis RAM)' : '🐘 CACHE MISS (PostgreSQL)'}
                </span>
              </div>
              <div className="telemetry-item">
                <span className="telemetry-label">Source:</span>
                <span className="telemetry-value">{itemsData.source || 'Loading...'}</span>
              </div>
              {itemsData.ttlRemaining > 0 && (
                <div className="telemetry-item">
                  <span className="telemetry-label">TTL Remaining:</span>
                  <span className="telemetry-ttl">{itemsData.ttlRemaining}s</span>
                </div>
              )}
            </div>

            {cacheActionMsg && (
              <div className="action-notification">{cacheActionMsg}</div>
            )}

            {/* Add Record Form */}
            <form onSubmit={handleAddItem} className="record-input-form">
              <div className="input-wrap">
                <span className="input-icon">📝</span>
                <input
                  type="text"
                  placeholder="Enter a new note (saves to PostgreSQL and invalidates Redis cache)..."
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  disabled={addingItem}
                  className="clean-input"
                />
              </div>
              <button
                type="submit"
                disabled={addingItem || !newItemTitle.trim()}
                className="btn-submit-record"
              >
                {addingItem ? 'Saving...' : '+ Insert Record'}
              </button>
            </form>

            {/* Records List Table / Cards */}
            <div className="records-container">
              <div className="records-header">
                <span>ID</span>
                <span>Note Content</span>
                <span>Created At</span>
                <span>Storage</span>
              </div>
              <div className="records-body">
                {itemsLoading ? (
                  <div className="empty-state">Fetching pipeline records...</div>
                ) : (itemsData.items || []).length === 0 ? (
                  <div className="empty-state">No records found. Insert one above!</div>
                ) : (
                  itemsData.items.map((item) => (
                    <div key={item.id} className="record-row">
                      <div className="record-col-id">#{item.id}</div>
                      <div className="record-col-title">{item.title}</div>
                      <div className="record-col-time">
                        {item.created_at ? new Date(item.created_at).toLocaleTimeString() : '—'}
                      </div>
                      <div className="record-col-storage">
                        <span className="storage-chip">PostgreSQL &bull; Volume</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive API Playground */}
        <section className="section-block">
          <div className="terminal-card">
            <div className="terminal-topbar">
              <div className="terminal-dots">
                <span className="dot dot-red"></span>
                <span className="dot dot-yellow"></span>
                <span className="dot dot-green"></span>
              </div>
              <div className="terminal-title">HTTP API Playground</div>
              <div className="terminal-badges">
                {endpointData?.status && (
                  <span className="code-pill pill-status">HTTP {endpointData.status} OK</span>
                )}
                {latency !== null && (
                  <span className="code-pill pill-latency">{latency} ms</span>
                )}
              </div>
            </div>

            <div className="terminal-tabs">
              <button
                className={`tab-btn ${activeEndpoint === '/api/status' ? 'active' : ''}`}
                onClick={() => testEndpoint('/api/status')}
              >
                GET /api/status
              </button>
              <button
                className={`tab-btn ${activeEndpoint === '/api/items' ? 'active' : ''}`}
                onClick={() => testEndpoint('/api/items')}
              >
                GET /api/items (Cacheable)
              </button>
              <button
                className={`tab-btn ${activeEndpoint === '/api/items?skipCache=true' ? 'active' : ''}`}
                onClick={() => testEndpoint('/api/items?skipCache=true')}
              >
                GET /api/items?skipCache=true
              </button>
              <button
                className={`tab-btn ${activeEndpoint === '/api/hello' ? 'active' : ''}`}
                onClick={() => testEndpoint('/api/hello')}
              >
                GET /api/hello
              </button>
            </div>

            <div className="terminal-body">
              <pre className="terminal-code">
                {endpointLoading
                  ? '// Dispatching HTTP request through Docker internal network...'
                  : JSON.stringify(endpointData, null, 2)}
              </pre>
            </div>
          </div>
        </section>

        {/* Useful Docker Commands Reference */}
        <section className="section-block">
          <div className="section-title-row">
            <h2>Docker CLI Quick Reference</h2>
          </div>
          <div className="commands-grid">
            <div className="cmd-card">
              <span className="cmd-desc">Build and launch full cluster:</span>
              <code className="cmd-text">docker compose up -d --build</code>
            </div>
            <div className="cmd-card">
              <span className="cmd-desc">Check cluster status &amp; health:</span>
              <code className="cmd-text">docker compose ps</code>
            </div>
            <div className="cmd-card">
              <span className="cmd-desc">Access Redis CLI inside container:</span>
              <code className="cmd-text">docker compose exec redis redis-cli</code>
            </div>
            <div className="cmd-card">
              <span className="cmd-desc">Access PostgreSQL CLI inside container:</span>
              <code className="cmd-text">docker compose exec postgres psql -U postgres -d docker_training</code>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
