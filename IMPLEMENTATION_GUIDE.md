# Journeys Builder - Implementation Guide

> This document is the source of truth for implementing the Journeys Builder integration with Zendesk.
> Each phase is self-contained so work can resume after context compaction.

## Architecture Overview

```
Zendesk UI
├── Nav Bar (iframe) ──────► Journeys Service (this app)
│                              ├── /admin      → React Admin Builder
│                              ├── /sidebar    → React Agent Sidebar
│                              ├── /api/journeys/* → Journey CRUD
│                              ├── /api/zendesk/*  → Zendesk Forms proxy
│                              └── /api/portal/*   → Portal instance API
├── Ticket Sidebar (iframe) ──► Journeys Service /sidebar
│
└── End-User Portal ──────────► Gelato Rails (existing)
                                 reads from same DB tables
```

**Key decisions:**
- Separate Node.js service with its own Prisma DB (journey-related tables only)
- Gelato gets minimal changes on branch `journey-builder-test` (iframe locations only)
- Database is PostgreSQL managed by Prisma (NOT Gelato's full schema)
- ZAF JWT auth for all admin/agent endpoints
- Zendesk Forms API proxied through this service

## Database

**Tables (Prisma-managed, journey-specific only):**
- `journey_definitions` - Journey templates (draft/published/archived)
- `journey_phase_definitions` - Phases within journeys
- `journey_card_definitions` - Cards within phases (information/form types)
- `journey_settings` - Branding/mode config per journey
- `journey_instances` - Runtime instances linked to tickets
- `journey_submissions` - User form submissions

**Multi-tenancy:** All definition tables have `installation_id` (Zendesk installation).
**Form fields:** Cards store `form_id`, `form_name`, `form_fields` (JSON) for Zendesk form integration.

---

## Phase 1: Database & Schema Setup [STATUS: COMPLETE]

**Goal:** Update Prisma schema with multi-tenancy, form fields, and ticket linking.

**Files to modify:**
- `server/prisma/schema.prisma` - Add installation_id, form fields, ticket_id
- `server/package.json` - Ensure prisma deps are correct

**Schema changes from current:**
1. Add `installationId` (BigInt) to `JourneyDefinition` - for multi-tenancy
2. Add `formId`, `formName`, `formFields` (Json) to `JourneyCardDefinition` - for Zendesk forms
3. Add `ticketId` (BigInt) to `JourneyInstance` - links instance to Zendesk ticket
4. Add `endUserId` (String) to `JourneyInstance` - Zendesk end-user
5. Add `phaseType` to `JourneyPhaseDefinition` - manual/automated
6. Remove `isRequired` from `JourneyCardDefinition` (removed from MVP)
7. Add proper indexes for installation_id queries

**Commands:**
```bash
cd server
npx prisma migrate dev --name add-multitenancy-and-forms
```

**Completion criteria:**
- Schema updated with all fields
- Migration runs successfully
- Prisma client generates without errors

---

## Phase 2: Server Restructure & ZAF Auth [STATUS: COMPLETE]

**Goal:** Restructure Express server for multi-entry-point serving and add ZAF JWT verification.

**Files to modify:**
- `server/src/index.ts` - Add static serving for admin + sidebar, CORS for Zendesk iframes
- `server/src/middleware/zaf-auth.ts` - NEW: ZAF JWT verification middleware
- `server/src/routes/journeys.ts` - Update routes to use installationId from auth
- `server/src/routes/portal.ts` - Update for ticket-based instances
- `package.json` (root) - Add `@zendesk/zaf-sdk` or equivalent
- `vite.config.ts` - Configure multi-page build (admin + sidebar entry points)

**ZAF JWT verification flow:**
1. Zendesk iframe sends JWT token via `?token=xxx` query param
2. Server verifies JWT using the app's public key (from `JOURNEYS_PUBLIC_KEY` env var)
3. Extracts `installation_id`, `user_id`, `subdomain` from JWT claims
4. Attaches to request object for downstream use

**Entry points:**
- `GET /admin` → serves admin builder React app (for nav_bar location)
- `GET /sidebar` → serves agent sidebar React app (for ticket_sidebar location)
- `GET /api/*` → API routes (authenticated via ZAF JWT)

**Frontend ZAF SDK integration:**
- Admin builder: Initialize ZAF client, get installation context
- Agent sidebar: Initialize ZAF client, get ticket context (ticket ID, requester)
- Both: Use `client.request()` for Zendesk API calls

**Completion criteria:**
- Server serves two separate React entry points
- ZAF JWT middleware validates tokens
- API routes extract installationId from auth context
- Frontend initializes ZAF SDK and gets context

---

## Phase 3: Builder API - Real CRUD [STATUS: COMPLETE]

**Goal:** Wire admin builder to real database. Replace in-memory state with API calls.

**Files modified:**
- `src/lib/api.ts` - Added `configureApi()` for auth headers, added agent API methods (`listPublishedJourneys`, `applyJourneyToTicket`, `getTicketInstance`, `activatePhase`, `removeCard`, `addCard`, `cancelInstance`)
- `src/App.tsx` - Replaced `sampleJourney` with `createBlankJourney()`, save/publish now updates local state with DB-returned data (picking up real DB IDs), added `handleNewJourney`
- `src/context/JourneyContext.tsx` - Removed hardcoded `INITIAL_PUBLISHED` (183 lines of mock data), now loads published journeys from `api.listPublishedJourneys()` on mount
- `server/src/index.ts` - Fixed Express 5 wildcard routes (`/admin/*` → `/admin/{*splat}`)

**API endpoints (all require ZAF auth):**
```
GET    /api/journeys                 → list journeys for installation
POST   /api/journeys                 → create journey + phases + cards
GET    /api/journeys/:id             → get single journey
PUT    /api/journeys/:id             → update journey (upsert phases/cards)
DELETE /api/journeys/:id             → soft delete
POST   /api/journeys/:id/publish     → publish journey
GET    /api/agent/journeys           → list published journeys
```

**Key behavior:**
- All queries scoped by `installationId` from JWT
- Create/update uses Prisma transactions (upsert phases, cards)
- Publish sets `status=1`, `publishedAt=now()`
- Delete sets `deletedAt=now()` (soft delete)
- Frontend save returns DB data with real IDs (phases, cards get DB IDs)
- Agent sidebar and context load published journeys from API

**Completion criteria:**
- Admin builder loads journeys from DB on mount ✓
- Create/edit/delete persists to DB ✓
- Publish flow works end-to-end ✓
- Data scoped per installation ✓
- All API endpoints tested and verified ✓

---

## Phase 4: Agent Sidebar API [STATUS: COMPLETE]

**Goal:** Wire agent sidebar to real database. Agent actions persist and are visible in portal.

**Files modified:**
- `server/src/routes/agent.ts` - Complete agent API (created in Phase 1)
- `src/context/JourneyContext.tsx` - Added `instanceId` to TicketJourney, all actions now persist via API (optimistic updates), added `loadTicketInstance()` for restoring state from DB
- `src/lib/api.ts` - Added `removePhase()` API method
- `src/entry-sidebar.tsx` - Added MemoryRouter wrapper (AgentPage uses useNavigate)

**API endpoints (all require ZAF auth):**
```
GET    /api/agent/journeys           → list published journeys for installation
POST   /api/agent/apply              → apply journey to ticket (create instance)
GET    /api/agent/ticket/:ticketId   → get active instance for ticket
POST   /api/agent/instance/:id/activate-phase   → activate a phase
POST   /api/agent/instance/:id/remove-card      → remove a card
POST   /api/agent/instance/:id/remove-phase     → remove a phase
POST   /api/agent/instance/:id/add-card         → add a card to phase
DELETE /api/agent/instance/:id       → clear journey from ticket
```

**Key behavior:**
- Agent gets ticket ID from ZAF SDK (`client.get('ticket.id')`)
- Applying journey creates a `JourneyInstance` with `ticketId`
- All modifications update `progress` JSON field on instance (optimistic local + async API)
- `loadTicketInstance(ticketId)` restores full state from DB (activated phases, removed cards, added cards)
- Portal reads the same instance to show current state

**Completion criteria:**
- Agent can apply published journey to current ticket ✓
- Phase activation, card add/remove persists to DB ✓
- Instance state can be restored from DB ✓
- Same instance visible in portal preview ✓

---

## Phase 5: Zendesk Forms Integration [STATUS: COMPLETE]

**Goal:** Replace mock Zendesk forms with real API calls.

**Files modified:**
- `src/hooks/useZendeskForms.ts` - NEW: Hook for fetching Zendesk forms/fields via ZAF SDK with mock fallback
- `src/components/CardEditor.tsx` - Refactored to use `useZendeskForms` hook instead of inline mocks

**Approach: Option B (ZAF SDK `client.request()` from frontend)**

When running inside Zendesk:
```
1. CardEditor mounts → useZendeskForms.fetchForms() → ZAF client.request('/api/v2/ticket_forms.json')
2. Admin selects form → fetchFormFields(formId) → ZAF client.request('/api/v2/ticket_forms/{id}.json')
3. Resolves field IDs → ZAF client.request('/api/v2/ticket_fields.json')
4. Fields stored in formFields JSON column on card definition via save
```

When running standalone (dev):
- Falls back to mock data with simulated delays
- Shows "(connect to Zendesk for real data)" hint
- "Live" badge shown when connected to real Zendesk

**No server proxy needed** - ZAF SDK handles authentication automatically.

**Completion criteria:**
- Form dropdown shows real Zendesk ticket forms (or mocks in dev) ✓
- Selecting a form fetches and displays real fields ✓
- Form fields saved to card definition in DB ✓
- Graceful fallback to mock data when not in Zendesk ✓

---

## Phase 6: Gelato Integration [STATUS: COMPLETE]

**Goal:** Minimal Gelato changes to iframe the journeys service.

**Branch:** `journey-builder-test`

**Files modified in Gelato (3 files total):**
1. `app/controllers/journeys/locations_controller.rb` - Added `nav_bar` and `ticket_sidebar` overrides that set `@journeys_service_url` from env var
2. `app/views/journeys/locations/journeys_admin.html.erb` - Replaced React component with iframe to `{service_url}/admin`
3. `app/views/journeys/locations/journeys_sidebar.html.erb` - NEW: iframe to `{service_url}/sidebar` with `client.invoke('app.show')`

**No routes.rb changes needed** - `ticket_sidebar` route already exists in `:zendesk_app` concern.

**Environment variable:** `JOURNEYS_SERVICE_URL` (defaults to `http://localhost:5173` for dev)

**Zendesk app manifest update needed (via Zendesk Developer portal):**
- Add `ticket_sidebar` location pointing to Gelato's `/journeys/locations/ticket_sidebar`

**Completion criteria:**
- Opening Journeys in Zendesk navbar loads the admin builder ✓
- Opening a ticket shows the agent sidebar ✓
- Both iframe the external journeys service ✓
- Minimal Gelato changes (3 files, no route changes) ✓

---

## Phase 7: Portal Connection [STATUS: COMPLETE]

**Goal:** End-user portal reads journey instances from the shared DB, reflecting agent modifications.

**Approach: Self-served portal (simpler for MVP)**
- The journeys service serves its own portal at `/portal/:journeyId`
- Ticket-based access via `/portal/ticket/:ticketId` or `/portal/:journeyId?ticket=:ticketId`
- Gelato links to this portal URL from ticket notifications

**Files modified:**
- `server/src/routes/portal.ts` - Added `GET /api/portal/ticket/:ticketId` endpoint, added `applyAgentModifications()` helper, updated `complete-card` to handle agent modifications (removed cards/phases, added cards, preserved agent progress fields, skip submission FK for non-DB cards)
- `src/pages/PortalPage.tsx` - Added ticket-based access via URL params, apply agent modifications client-side, hide reset button for ticket-bound journeys
- `src/lib/api.ts` - Added `getPortalTicketInstance()` method
- `src/main.tsx` - Added `/portal/ticket/:ticketId` route

**API endpoints:**
```
GET    /api/portal/ticket/:ticketId   → get journey + instance for ticket (agent mods applied)
```

**Key behavior:**
- Portal accepts `ticketId` from URL param or query string
- Agent modifications (removed cards, removed phases, added cards) are applied to the journey definition before rendering
- End-user completing cards correctly accounts for agent modifications in progress computation
- Agent-added cards can be completed (submission FK skipped for non-DB cards)
- Phase auto-progression works correctly with modified card sets
- Journey completion triggers when all visible cards (accounting for modifications) are done
- Reset button hidden for ticket-bound journeys (agent-managed)
- Agent sees end-user completions via the same instance data

**Completion criteria:**
- End-user can see journey progress for their ticket ✓
- Portal reflects agent modifications (removed/added cards) ✓
- Completing cards updates the instance in real-time ✓
- Agent sees completion reflected in sidebar ✓
- Phase auto-advancement works with modified card sets ✓

---

## Phase 8: Deployment [STATUS: COMPLETE]

**Goal:** Deploy the journeys service to production using Vercel (frontend) + Railway (API).

**Architecture: Split Deploy**
```
Vercel (frontend)                    Railway (API)
├── admin.html  ─── /admin/*        ├── /api/journeys/*
├── sidebar.html ── /sidebar/*      ├── /api/agent/*
├── index.html  ─── /portal/*       ├── /api/portal/*
└── assets/                         └── Prisma → Neon PostgreSQL

Gelato (puma-dev)
├── JOURNEYS_SERVICE_URL → Vercel URL
└── iframes admin + sidebar
```

**Files created/modified:**
- `vercel.json` - NEW: SPA rewrites for admin/sidebar/portal, iframe CSP headers
- `server/Dockerfile` - NEW: Multi-stage Docker build (builder + production), runs migrations on start
- `server/.dockerignore` - NEW: Excludes node_modules, dist, .env
- `server/.env.example` - NEW: Documents all server env vars
- `.env.example` - NEW: Documents frontend env var (VITE_API_URL)
- `src/lib/api.ts` - Updated `API_BASE` to use `VITE_API_URL` env var
- `server/src/index.ts` - Updated CORS to use `ALLOWED_ORIGINS` env var, static serving only in dev mode

**Deployment steps:**

### 1. Deploy API to Railway
```bash
# In Railway dashboard:
# - New project → Deploy from GitHub repo
# - Set root directory to: server
# - Add environment variables:
#   DATABASE_URL=<neon connection string>
#   JOURNEYS_PUBLIC_KEY=<from Zendesk app settings>
#   ALLOWED_ORIGINS=https://your-app.vercel.app,https://your-subdomain.zendesk.com
#   NODE_ENV=production
#   PORT=3001
# - Railway auto-detects Dockerfile and deploys
# - Note the deployment URL (e.g., https://journeys-api.up.railway.app)
```

### 2. Deploy Frontend to Vercel
```bash
# In Vercel dashboard:
# - Import Git repository
# - Framework preset: Vite
# - Build command: npm run build (auto-detected from vercel.json)
# - Output directory: dist (auto-detected from vercel.json)
# - Add environment variable:
#   VITE_API_URL=https://journeys-api.up.railway.app (your Railway URL)
# - Deploy
# - Note the deployment URL (e.g., https://your-app.vercel.app)
```

### 3. Update Gelato
```bash
# Set env var in Gelato:
JOURNEYS_SERVICE_URL=https://your-app.vercel.app
```

### 4. Update Zendesk App Manifest
- In Zendesk Developer portal, update the app to allow iframing from the Vercel domain

**Environment Variables Summary:**

| Service | Variable | Value |
|---------|----------|-------|
| **Vercel** | `VITE_API_URL` | Railway deployment URL |
| **Railway** | `DATABASE_URL` | Neon PostgreSQL connection string |
| **Railway** | `JOURNEYS_PUBLIC_KEY` | ZAF app public key (RSA) |
| **Railway** | `ALLOWED_ORIGINS` | Vercel URL + Zendesk subdomain |
| **Railway** | `NODE_ENV` | `production` |
| **Railway** | `PORT` | `3001` (or Railway's assigned port) |
| **Gelato** | `JOURNEYS_SERVICE_URL` | Vercel deployment URL |

**Completion criteria:**
- Dockerfile builds and runs API server ✓
- Vercel config serves all 3 entry points with correct SPA rewrites ✓
- API_BASE configurable via env var ✓
- CORS configured for production origins ✓
- CSP headers allow Zendesk iframe embedding ✓
- Static serving disabled in production (Vercel handles it) ✓
- Prisma migrations auto-run on deploy ✓

---

## Current Progress Tracker

| Phase | Status | Notes |
|-------|--------|-------|
| Phase 1: Database & Schema | COMPLETE | Schema updated, migration applied, all APIs verified |
| Phase 2: Server & ZAF Auth | COMPLETE | JWT middleware, multi-page build, ZAF hook, entry points |
| Phase 3: Builder API CRUD | COMPLETE | API wired, frontend uses DB state, mock data removed |
| Phase 4: Agent Sidebar API | COMPLETE | API wired, optimistic updates + persistence, instance restore |
| Phase 5: Zendesk Forms | COMPLETE | ZAF SDK integration with mock fallback |
| Phase 6: Gelato Integration | COMPLETE | 3 files changed, no route changes |
| Phase 7: Portal Connection | COMPLETE | Ticket-based portal access, agent modifications applied, progress tracking works |
| Phase 8: Deployment | COMPLETE | Vercel (frontend) + Railway (API) + Neon (DB), Dockerfile, vercel.json, CORS, env vars |
