import express from 'express'
import cors from 'cors'
import path from 'path'
import { zafAuth, optionalZafAuth } from './middleware/zaf-auth'
import journeyRoutes from './routes/journeys'
import portalRoutes from './routes/portal'
import agentRoutes from './routes/agent'

const app = express()
const PORT = process.env.PORT || 3001

// CORS - allow Vercel frontend, Zendesk iframes, and local dev
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : []

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (server-to-server, curl, etc.)
    if (!origin) return callback(null, true)
    // Allow configured origins
    if (ALLOWED_ORIGINS.some(allowed => origin === allowed || origin.endsWith('.zendesk.com'))) {
      return callback(null, true)
    }
    // In dev (no ALLOWED_ORIGINS configured), allow everything
    if (ALLOWED_ORIGINS.length === 0) return callback(null, true)
    callback(new Error('Not allowed by CORS'))
  },
  credentials: true,
}))

// Allow iframe embedding from Zendesk
app.use((_req, res, next) => {
  res.removeHeader('X-Frame-Options')
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self' https://*.zendesk.com")
  next()
})

app.use(express.json({ limit: '10mb' }))

// Authenticated API routes (require ZAF JWT in production)
app.use('/api/journeys', zafAuth, journeyRoutes)
app.use('/api/agent', zafAuth, agentRoutes)

// Portal routes (optional auth - end-users access without ZAF)
app.use('/api/portal', optionalZafAuth, portalRoutes)

// Health check (no auth)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Serve static frontend builds (local dev fallback - in production, Vercel serves frontend)
if (process.env.NODE_ENV !== 'production') {
  const distPath = path.join(__dirname, '../../dist')
  app.use(express.static(distPath))

  // SPA fallback routes for each entry point
  // Express 5 requires named wildcard params: {*name}
  app.get('/admin', (_req, res) => {
    res.sendFile(path.join(distPath, 'admin.html'))
  })
  app.get('/admin/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'admin.html'))
  })
  app.get('/sidebar', (_req, res) => {
    res.sendFile(path.join(distPath, 'sidebar.html'))
  })
  app.get('/sidebar/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'sidebar.html'))
  })
  app.get('/portal/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
  // Default fallback
  app.get('{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`Journeys server running on port ${PORT}`)
})
