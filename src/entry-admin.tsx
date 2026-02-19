/**
 * Admin Builder entry point.
 * Loaded in Zendesk nav_bar location (full-page iframe).
 * Also works standalone for development.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import PortalPage from './pages/PortalPage.tsx'
import SchemaPage from './pages/SchemaPage.tsx'
import { JourneyProvider } from './context/JourneyContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/admin">
      <JourneyProvider>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/portal/:journeyId" element={<PortalPage />} />
          <Route path="/schema" element={<SchemaPage />} />
        </Routes>
      </JourneyProvider>
    </BrowserRouter>
  </StrictMode>,
)
