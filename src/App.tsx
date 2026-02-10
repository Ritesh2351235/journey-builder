import { useState, useCallback, useRef, useEffect } from 'react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import {
  Play, Save, BookOpen, Eye, EyeOff, FileDown, FolderOpen,
  AlertCircle, Smartphone, PanelRightClose, PanelRightOpen, Settings2,
} from 'lucide-react'
import type { Journey, Phase, Card, CardType, JourneyTemplate, ValidationWarning } from '@/types/journey'
import { sampleJourney, journeyTemplates } from '@/data/sample-journeys'
import { generateId, formatRelativeTime } from '@/lib/utils'
import { usePortalState } from '@/hooks/usePortalState'
import { PhaseTimeline } from '@/components/PhaseTimeline'
import { PhaseEditor } from '@/components/PhaseEditor'
import { CardEditor } from '@/components/CardEditor'
import { PortalPreview } from '@/components/PortalPreview'
import { TemplateLibrary } from '@/components/TemplateLibrary'
import { AiJourneyModal } from '@/components/AiJourneyModal'
import { SavedJourneysModal } from '@/components/SavedJourneysModal'

export default function App() {
  const [journey, setJourney] = useState<Journey>(sampleJourney)
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [portalVisible, setPortalVisible] = useState(true)
  const [templateLibraryOpen, setTemplateLibraryOpen] = useState(false)
  const [aiJourneyOpen, setAiJourneyOpen] = useState(false)
  const [savedJourneysOpen, setSavedJourneysOpen] = useState(false)
  const [warnings, setWarnings] = useState<ValidationWarning[]>([])
  const [builderWidth, setBuilderWidth] = useState(65) // percentage

  const portal = usePortalState(journey)
  const dividerRef = useRef<HTMLDivElement>(null)

  const selectedPhase = journey.phases.find(p => p.id === selectedPhaseId) || null
  const selectedCard = selectedPhase?.cards.find(c => c.id === selectedCardId) || null

  // Validate journey
  useEffect(() => {
    const w: ValidationWarning[] = []
    journey.phases.forEach(phase => {
      phase.cards.forEach(card => {
        if (card.visibility) {
          const overlap = card.visibility.visibleTo?.filter(r => card.visibility.hiddenFrom?.includes(r))
          if (overlap && overlap.length > 0) {
            w.push({
              id: `vis-${card.id}`, type: 'error', severity: 'high',
              message: `Card "${card.title || 'Untitled'}" has conflicting visibility`,
              phaseId: phase.id, cardId: card.id,
            })
          }
        }
      })
    })
    setWarnings(w)
  }, [journey])

  // Reinitialize portal when journey changes
  useEffect(() => {
    portal.reinitialize(journey)
  }, [journey.phases.length, journey.id])

  // Split divider drag handler
  const handleDividerDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = builderWidth

    const onMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX
      const containerWidth = document.body.clientWidth
      const newWidth = startWidth + (dx / containerWidth) * 100
      setBuilderWidth(Math.max(40, Math.min(80, newWidth)))
    }

    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [builderWidth])

  // Journey operations
  const handleAddPhase = () => {
    const newPhase: Phase = {
      id: generateId(), name: 'New Phase',
      description: 'Describe the purpose of this phase',
      type: 'manual', color: 'neutral', icon: 'target',
      order: journey.phases.length, cards: [],
      completionRules: [], logicRules: [],
      visibility: { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
      createdAt: new Date().toISOString(),
    }
    setJourney(j => ({ ...j, phases: [...j.phases, newPhase], updatedAt: new Date().toISOString() }))
    setSelectedPhaseId(newPhase.id)
    setSelectedCardId(null)
  }

  const handleUpdatePhase = (updates: Partial<Phase>) => {
    if (!selectedPhaseId) return
    setJourney(j => ({
      ...j,
      phases: j.phases.map(p => p.id === selectedPhaseId ? { ...p, ...updates } : p),
      updatedAt: new Date().toISOString(),
    }))
  }

  const handleDeletePhase = () => {
    if (!selectedPhaseId) return
    setJourney(j => ({
      ...j,
      phases: j.phases.filter(p => p.id !== selectedPhaseId).map((p, i) => ({ ...p, order: i })),
      updatedAt: new Date().toISOString(),
    }))
    setSelectedPhaseId(null)
    setSelectedCardId(null)
  }

  const handleAddCard = (type: CardType) => {
    if (!selectedPhaseId) return
    const newCard: Card = {
      id: generateId(), type, title: '', description: '',
      required: false, blocking: false,
      visibility: { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
    }
    setJourney(j => ({
      ...j,
      phases: j.phases.map(p => p.id === selectedPhaseId ? { ...p, cards: [...p.cards, newCard] } : p),
      updatedAt: new Date().toISOString(),
    }))
    setSelectedCardId(newCard.id)
  }

  const handleReorderCards = (cards: Card[]) => {
    if (!selectedPhaseId) return
    setJourney(j => ({
      ...j,
      phases: j.phases.map(p => p.id === selectedPhaseId ? { ...p, cards } : p),
      updatedAt: new Date().toISOString(),
    }))
  }

  const handleReorderPhases = (phases: Phase[]) => {
    setJourney(j => ({ ...j, phases, updatedAt: new Date().toISOString() }))
  }

  const handleUpdateCard = (updates: Partial<Card>) => {
    if (!selectedPhaseId || !selectedCardId) return
    setJourney(j => ({
      ...j,
      phases: j.phases.map(p => p.id === selectedPhaseId ? {
        ...p, cards: p.cards.map(c => c.id === selectedCardId ? { ...c, ...updates } : c),
      } : p),
      updatedAt: new Date().toISOString(),
    }))
  }

  const handleDeleteCard = () => {
    if (!selectedPhaseId || !selectedCardId) return
    setJourney(j => ({
      ...j,
      phases: j.phases.map(p => p.id === selectedPhaseId ? {
        ...p, cards: p.cards.filter(c => c.id !== selectedCardId),
      } : p),
      updatedAt: new Date().toISOString(),
    }))
    setSelectedCardId(null)
  }

  const handleSelectTemplate = (template: JourneyTemplate) => {
    const newJourney: Journey = {
      id: generateId(),
      name: template.name,
      description: template.description,
      status: 'draft',
      templateId: template.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      phases: template.phases.map((phase, i) => ({
        ...phase,
        id: generateId(),
        order: i,
        cards: phase.cards.map(card => ({ ...card, id: generateId() })),
        completionRules: (phase.completionRules || []).map(r => ({ ...r, id: generateId() })),
        logicRules: (phase.logicRules || []).map(r => ({ ...r, id: generateId() })),
      })),
    }
    setJourney(newJourney)
    setSelectedPhaseId(newJourney.phases[0]?.id || null)
    setSelectedCardId(null)
  }

  const handleAiGenerate = (partial: Partial<Journey>) => {
    const newJourney: Journey = {
      id: generateId(),
      name: partial.name || 'AI Generated Journey',
      description: partial.description || '',
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      phases: partial.phases || [],
    }
    setJourney(newJourney)
    setSelectedPhaseId(newJourney.phases[0]?.id || null)
    setSelectedCardId(null)
  }

  const handleSave = () => {
    const stored = localStorage.getItem('saved-journeys')
    const existing: Journey[] = stored ? JSON.parse(stored) : []
    const idx = existing.findIndex(j => j.id === journey.id)
    if (idx >= 0) existing[idx] = journey; else existing.push(journey)
    localStorage.setItem('saved-journeys', JSON.stringify(existing))
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(journey, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${journey.name.toLowerCase().replace(/\s+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handlePublish = () => {
    if (warnings.some(w => w.type === 'error')) return
    setJourney(j => ({ ...j, status: 'published', updatedAt: new Date().toISOString() }))
  }

  const handleLoadJourney = (j: Journey) => {
    setJourney(j)
    setSelectedPhaseId(j.phases[0]?.id || null)
    setSelectedCardId(null)
  }

  const errorCount = warnings.filter(w => w.type === 'error').length
  const warningCount = warnings.filter(w => w.type === 'warning').length

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen flex flex-col bg-background overflow-hidden">
        {/* Top Bar */}
        <div className="border-b border-border bg-card shadow-sm flex-shrink-0">
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <h1 className="font-semibold text-[14px]">Journey Builder</h1>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                journey.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {journey.status === 'draft' ? 'EAP' : 'Published'}
              </span>
              {journey.templateId && (
                <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full border border-border text-muted-foreground">From Template</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Validation */}
              {(errorCount > 0 || warningCount > 0) && (
                <div className="flex items-center gap-1 mr-2">
                  {errorCount > 0 && (
                    <span className="flex items-center gap-1 text-[10px] font-medium bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                      <AlertCircle className="w-3 h-3" />{errorCount}
                    </span>
                  )}
                  {warningCount > 0 && (
                    <span className="flex items-center gap-1 text-[10px] font-medium bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                      <AlertCircle className="w-3 h-3" />{warningCount}
                    </span>
                  )}
                </div>
              )}

              <div className="w-px h-5 bg-border mx-1" />

              <ToolbarButton icon={BookOpen} label="Templates" onClick={() => setTemplateLibraryOpen(true)} />
              <ToolbarButton icon={FileDown} label="Export" onClick={handleExport} />
              <ToolbarButton icon={FolderOpen} label="Open" onClick={() => setSavedJourneysOpen(true)} />
              <ToolbarButton icon={Save} label="Save" onClick={handleSave} />

              <div className="w-px h-5 bg-border mx-1" />

              {/* Portal Toggle */}
              <button
                onClick={() => setPortalVisible(!portalVisible)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-all ${
                  portalVisible ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Portal
              </button>

              <button
                onClick={handlePublish}
                disabled={errorCount > 0}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-3.5 h-3.5" />
                Publish
              </button>
            </div>
          </div>
        </div>

        {/* Journey Name Bar */}
        <div className="border-b border-border bg-card px-4 py-2 flex items-center gap-3 flex-shrink-0">
          <input
            type="text"
            value={journey.name}
            onChange={e => setJourney(j => ({ ...j, name: e.target.value, updatedAt: new Date().toISOString() }))}
            className="text-[15px] font-semibold bg-transparent border-none outline-none flex-1 min-w-0"
            placeholder="Journey name..."
          />
          <span className="text-[11px] text-muted-foreground flex-shrink-0">
            {formatRelativeTime(journey.updatedAt)}
          </span>
        </div>

        {/* Main Content: Builder + Portal */}
        <div className="flex-1 flex min-h-0">
          {/* Builder Section */}
          <div className="flex min-h-0 h-full" style={{ width: portalVisible ? `${builderWidth}%` : '100%' }}>
            {/* Left Pane - Phase Timeline */}
            <div className="w-72 flex-shrink-0 h-full">
              <PhaseTimeline
                phases={journey.phases}
                selectedPhaseId={selectedPhaseId}
                onSelectPhase={(id) => { setSelectedPhaseId(id); setSelectedCardId(null); }}
                onReorderPhases={handleReorderPhases}
                onAddPhase={handleAddPhase}
                onOpenAiJourney={() => setAiJourneyOpen(true)}
              />
            </div>

            {/* Center Pane - Phase Editor */}
            <div className="flex-1 min-w-0 h-full">
              <PhaseEditor
                phase={selectedPhase}
                selectedCardId={selectedCardId}
                onSelectCard={setSelectedCardId}
                onAddCard={handleAddCard}
                onReorderCards={handleReorderCards}
                onUpdatePhase={handleUpdatePhase}
                onDeletePhase={handleDeletePhase}
              />
            </div>

            {/* Right Pane - Card Editor */}
            {selectedCard && (
              <div className="w-80 flex-shrink-0 h-full border-l border-border bg-background">
                <CardEditor
                  card={selectedCard}
                  phase={selectedPhase}
                  onUpdateCard={handleUpdateCard}
                  onDeleteCard={handleDeleteCard}
                  onClose={() => setSelectedCardId(null)}
                />
              </div>
            )}
          </div>

          {/* Split Divider */}
          {portalVisible && (
            <div
              ref={dividerRef}
              className="w-1.5 bg-border hover:bg-primary/30 cursor-col-resize transition-colors flex-shrink-0 relative group"
              onMouseDown={handleDividerDrag}
            >
              <div className="absolute inset-y-0 -left-1 -right-1" />
              <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-1 h-8 rounded-full bg-muted-foreground/20 group-hover:bg-primary/50 transition-colors" />
            </div>
          )}

          {/* Portal Section */}
          {portalVisible && (
            <div className="flex-1 min-w-0 h-full">
              <PortalPreview journey={journey} portal={portal} />
            </div>
          )}
        </div>

        {/* Modals */}
        <TemplateLibrary open={templateLibraryOpen} onClose={() => setTemplateLibraryOpen(false)} onSelectTemplate={handleSelectTemplate} />
        <AiJourneyModal open={aiJourneyOpen} onClose={() => setAiJourneyOpen(false)} onGenerate={handleAiGenerate} />
        <SavedJourneysModal open={savedJourneysOpen} onClose={() => setSavedJourneysOpen(false)} onLoadJourney={handleLoadJourney} />
      </div>
    </DndProvider>
  )
}

function ToolbarButton({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-border hover:bg-accent transition-colors"
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  )
}
