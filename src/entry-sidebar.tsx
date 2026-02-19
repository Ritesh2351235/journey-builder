/**
 * Agent Sidebar entry point.
 * Loaded in Zendesk ticket_sidebar location (sidebar iframe).
 * Also works standalone for development.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import './index.css'
import AgentPage from './pages/AgentPage.tsx'
import { JourneyProvider } from './context/JourneyContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MemoryRouter>
      <JourneyProvider>
        <AgentPage />
      </JourneyProvider>
    </MemoryRouter>
  </StrictMode>,
)
