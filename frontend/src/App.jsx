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
      setCacheActionMsg('Note saved to PostgreSQL! Redis cache was invalidated.')
      await fetchItems()
      await fetchStatus()
      setTimeout(() => setCacheActionMsg(''), 4000)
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
      setCacheActionMsg(data.message)
      await fetchStatus()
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
    <div className="container">
      <header className="header">
        <div className="badge">🐳 Docker Training Multi-Service</div>
        <h1>Fullstack Docker Compose Demo</h1>
        <p className="subtitle">
          React SPA (Nginx) &bull; NestJS REST API &bull; PostgreSQL 16 &bull; Redis 7 In-Memory Cache
          orchestrated in an isolated Docker network with persistent volumes
        </p>
      </header>

      {/* Services Grid (4 Services) */}
      <div className="services-grid services-grid-4">
        {/* Frontend Card */}
        <div className="card service-card">
          <div className="card-header">
            <div className="service-title">
              <span className="icon">⚛️</span>
              <div>
                <h3>Frontend</h3>
                <span className="tech">React 18 + Vite + Nginx</span>
              </div>
            </div>
            <div className="status-pill status-online">
              <span className="pulse-dot"></span>
              Online
            </div>
          </div>
          <div className="card-body">
            <div className="info-row">
              <span className="info-label">Container:</span>
              <span className="info-value"><code>frontend</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Port:</span>
              <span className="info-value"><code>localhost:3000 &rarr; 80</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Proxy:</span>
              <span className="info-value"><code>/api/* &rarr; backend:3001</code></span>
            </div>
          </div>
        </div>

        {/* Backend Card */}
        <div className="card service-card">
          <div className="card-header">
            <div className="service-title">
              <span className="icon">🦁</span>
              <div>
                <h3>Backend</h3>
                <span className="tech">NestJS 11 + Node 20</span>
              </div>
            </div>
            {loading ? (
              <div className="status-pill status-loading">Checking...</div>
            ) : error ? (
              <div className="status-pill status-offline">Offline</div>
            ) : (
              <div className="status-pill status-online">
                <span className="pulse-dot"></span>
                Connected
              </div>
            )}
          </div>
          <div className="card-body">
            <div className="info-row">
              <span className="info-label">Container:</span>
              <span className="info-value"><code>backend</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Port:</span>
              <span className="info-value"><code>localhost:3001</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Uptime:</span>
              <span className="info-value">
                {backendStatus?.uptimeSeconds !== undefined ? `${backendStatus.uptimeSeconds}s` : '...'}
              </span>
            </div>
          </div>
        </div>

        {/* PostgreSQL Card */}
        <div className="card service-card">
          <div className="card-header">
            <div className="service-title">
              <span className="icon">🐘</span>
              <div>
                <h3>Database</h3>
                <span className="tech">PostgreSQL 16 Alpine</span>
              </div>
            </div>
            {loading ? (
              <div className="status-pill status-loading">Checking...</div>
            ) : isDbConnected ? (
              <div className="status-pill status-online">
                <span className="pulse-dot"></span>
                Connected
              </div>
            ) : (
              <div className="status-pill status-offline">Offline</div>
            )}
          </div>
          <div className="card-body">
            <div className="info-row">
              <span className="info-label">Container:</span>
              <span className="info-value"><code>postgres</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Port:</span>
              <span className="info-value"><code>localhost:5433</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Database:</span>
              <span className="info-value"><code>docker_training</code></span>
            </div>
          </div>
        </div>

        {/* Redis Card */}
        <div className="card service-card">
          <div className="card-header">
            <div className="service-title">
              <span className="icon">🔴</span>
              <div>
                <h3>Cache Store</h3>
                <span className="tech">Redis 7 Alpine</span>
              </div>
            </div>
            {loading ? (
              <div className="status-pill status-loading">Checking...</div>
            ) : isRedisConnected ? (
              <div className="status-pill status-online">
                <span className="pulse-dot"></span>
                Connected
              </div>
            ) : (
              <div className="status-pill status-offline">Offline</div>
            )}
          </div>
          <div className="card-body">
            <div className="info-row">
              <span className="info-label">Container:</span>
              <span className="info-value"><code>redis</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Port:</span>
              <span className="info-value"><code>localhost:6380</code></span>
            </div>
            <div className="info-row">
              <span className="info-label">Total Hits:</span>
              <span className="info-value"><code>{backendStatus?.redis?.hits ?? 0}</code></span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Data + Redis Cache Management */}
      <div className="card db-manager-card">
        <div className="card-header">
          <div>
            <h3>🐘 PostgreSQL + 🔴 Redis Cache Interaction</h3>
            <p className="section-desc">
              Data is read from Redis cache if available (&lt; 2ms); on cache miss, read from PostgreSQL and cached with TTL 60s.
            </p>
          </div>
          <div className="action-buttons-group">
            <button className="refresh-btn" onClick={() => fetchItems(false)}>
              ⚡ Get (Use Cache)
            </button>
            <button className="refresh-btn" onClick={() => fetchItems(true)}>
              🐘 Bypass Cache (Force DB)
            </button>
            <button className="refresh-btn btn-danger" onClick={handleClearCache}>
              🗑 Clear Redis Cache
            </button>
          </div>
        </div>

        {/* Cache status banner */}
        <div className={`cache-indicator-banner ${itemsData.cacheHit ? 'hit' : 'miss'}`}>
          <div className="banner-left">
            <span className="cache-tag">{itemsData.cacheHit ? '⚡ CACHE HIT' : '🐘 CACHE MISS'}</span>
            <span className="cache-source">{itemsData.source}</span>
          </div>
          {itemsData.ttlRemaining > 0 && (
            <span className="cache-ttl">TTL: {itemsData.ttlRemaining}s</span>
          )}
        </div>

        {cacheActionMsg && (
          <div className="cache-msg-toast">{cacheActionMsg}</div>
        )}

        {/* Add Item Form */}
        <form onSubmit={handleAddItem} className="db-form">
          <input
            type="text"
            placeholder="Enter a new note to store in PostgreSQL (invalidates Redis cache)..."
            value={newItemTitle}
            onChange={(e) => setNewItemTitle(e.target.value)}
            disabled={addingItem}
            className="db-input"
          />
          <button type="submit" disabled={addingItem || !newItemTitle.trim()} className="db-submit-btn">
            {addingItem ? 'Saving...' : '+ Add to PostgreSQL'}
          </button>
        </form>

        {/* Items List */}
        <div className="db-items-list">
          {itemsLoading ? (
            <p className="muted">Loading records...</p>
          ) : (itemsData.items || []).length === 0 ? (
            <p className="muted">No records found.</p>
          ) : (
            itemsData.items.map((item) => (
              <div key={item.id} className="db-item-row">
                <span className="item-id">#{item.id}</span>
                <span className="item-title">{item.title}</span>
                {item.created_at && (
                  <span className="item-date">
                    {new Date(item.created_at).toLocaleTimeString()}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Interactive API Tester */}
      <div className="card api-tester-card">
        <div className="api-tester-header">
          <div>
            <h3>Interactive API Tester</h3>
            <p className="section-desc">Test requests through Nginx &bull; NestJS &bull; PostgreSQL &bull; Redis</p>
          </div>
          <button className="refresh-btn" onClick={() => { fetchStatus(); testEndpoint(activeEndpoint); }}>
            ↻ Test Again
          </button>
        </div>

        <div className="endpoint-buttons">
          <button
            className={`btn-endpoint ${activeEndpoint === '/api/status' ? 'active' : ''}`}
            onClick={() => testEndpoint('/api/status')}
          >
            GET /api/status (Metrics + Health)
          </button>
          <button
            className={`btn-endpoint ${activeEndpoint === '/api/items' ? 'active' : ''}`}
            onClick={() => testEndpoint('/api/items')}
          >
            GET /api/items (Redis Cache / DB)
          </button>
          <button
            className={`btn-endpoint ${activeEndpoint === '/api/items?skipCache=true' ? 'active' : ''}`}
            onClick={() => testEndpoint('/api/items?skipCache=true')}
          >
            GET /api/items?skipCache=true
          </button>
          <button
            className={`btn-endpoint ${activeEndpoint === '/api/hello' ? 'active' : ''}`}
            onClick={() => testEndpoint('/api/hello')}
          >
            GET /api/hello
          </button>
        </div>

        <div className="response-box">
          <div className="response-header">
            <span>Response Payload</span>
            {latency !== null && (
              <span className="latency-badge">{latency} ms</span>
            )}
          </div>
          <pre className="code-view">
            {endpointLoading
              ? 'Loading response from container...'
              : JSON.stringify(endpointData, null, 2)}
          </pre>
        </div>
      </div>

      {/* Docker Compose CLI helper */}
      <div className="card cli-card">
        <h3>Useful Docker Compose &amp; Redis Commands</h3>
        <div className="cli-grid">
          <div className="cli-item">
            <span className="cli-desc">Build &amp; start all 4 containers:</span>
            <code>docker compose up -d --build</code>
          </div>
          <div className="cli-item">
            <span className="cli-desc">Check containers &amp; healthchecks:</span>
            <code>docker compose ps</code>
          </div>
          <div className="cli-item">
            <span className="cli-desc">Access Redis CLI inside container:</span>
            <code>docker compose exec redis redis-cli</code>
          </div>
          <div className="cli-item">
            <span className="cli-desc">Access PostgreSQL CLI in container:</span>
            <code>docker compose exec postgres psql -U postgres -d docker_training</code>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
