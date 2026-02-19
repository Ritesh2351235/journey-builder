import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import PortalPage from './pages/PortalPage.tsx'
import SchemaPage from './pages/SchemaPage.tsx'
import AgentPage from './pages/AgentPage.tsx'
import { JourneyProvider } from './context/JourneyContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <JourneyProvider>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/portal/ticket/:ticketId" element={<PortalPage />} />
          <Route path="/portal/:journeyId" element={<PortalPage />} />
          <Route path="/schema" element={<SchemaPage />} />
          <Route path="/agent" element={<AgentPage />} />
        </Routes>
      </JourneyProvider>
    </BrowserRouter>
  </StrictMode>,
)
