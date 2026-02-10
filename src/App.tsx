import { useState, useCallback, useEffect, useMemo } from 'react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import {
  Play, Save, BookOpen, FileDown, FolderOpen,
  AlertCircle, Smartphone, ChevronRight,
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
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Separator } from '@/components/ui/separator'

export default function App() {
  const [journey, setJourney] = useState<Journey>(sampleJourney)
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [portalVisible, setPortalVisible] = useState(true)
  const [templateLibraryOpen, setTemplateLibraryOpen] = useState(false)
  const [aiJourneyOpen, setAiJourneyOpen] = useState(false)
  const [savedJourneysOpen, setSavedJourneysOpen] = useState(false)
  const [warnings, setWarnings] = useState<ValidationWarning[]>([])
  const portal = usePortalState(journey)

  const selectedPhase = journey.phases.find(p => p.id === selectedPhaseId) || null
  const selectedCard = selectedPhase?.cards.find(c => c.id === selectedCardId) || null

  // Structural fingerprint: changes when phases/cards are added/removed/reordered
  const journeyFingerprint = useMemo(() =>
    JSON.stringify(journey.phases.map(p => [p.id, p.cards.map(c => c.id), p.visibility?.visibleTo])),
    [journey.phases]
  )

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

  // Reinitialize portal when journey STRUCTURE changes (add/remove/reorder phases/cards)
  useEffect(() => {
    portal.reinitialize(journey)
  }, [journeyFingerprint])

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
      id: generateId(), name: template.name, description: template.description,
      status: 'draft', templateId: template.id,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      phases: template.phases.map((phase, i) => ({
        ...phase, id: generateId(), order: i,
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
      id: generateId(), name: partial.name || 'AI Generated Journey',
      description: partial.description || '', status: 'draft',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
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
      <TooltipProvider delayDuration={300}>
        <div className="h-screen flex flex-col bg-background overflow-hidden">
          {/* Top Bar */}
          <header className="border-b border-border glass flex-shrink-0 z-10">
            <div className="flex items-center justify-between px-4 h-12">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
                    <ChevronRight className="w-3.5 h-3.5 text-primary-foreground" strokeWidth={3} />
                  </div>
                  <h1 className="font-bold text-[14px] tracking-tight">Journey Builder</h1>
                </div>
                <Badge variant={journey.status === 'published' ? 'success' : 'warning'} size="sm">
                  {journey.status === 'draft' ? 'EAP' : 'Published'}
                </Badge>
                {journey.templateId && (
                  <Badge variant="outline" size="xs">From Template</Badge>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {/* Validation */}
                {(errorCount > 0 || warningCount > 0) && (
                  <div className="flex items-center gap-1 mr-1">
                    {errorCount > 0 && (
                      <Badge variant="destructive" size="sm">
                        <AlertCircle className="w-3 h-3 mr-1" />{errorCount}
                      </Badge>
                    )}
                    {warningCount > 0 && (
                      <Badge variant="warning" size="sm">
                        <AlertCircle className="w-3 h-3 mr-1" />{warningCount}
                      </Badge>
                    )}
                  </div>
                )}

                <Separator orientation="vertical" className="h-5 mx-1" />

                <ToolbarButton icon={BookOpen} label="Templates" onClick={() => setTemplateLibraryOpen(true)} />
                <ToolbarButton icon={FileDown} label="Export" onClick={handleExport} />
                <ToolbarButton icon={FolderOpen} label="Open" onClick={() => setSavedJourneysOpen(true)} />
                <ToolbarButton icon={Save} label="Save" onClick={handleSave} />

                <Separator orientation="vertical" className="h-5 mx-1" />

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={portalVisible ? 'default' : 'outline'}
                      size="xs"
                      onClick={() => setPortalVisible(!portalVisible)}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Preview
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Toggle preview</TooltipContent>
                </Tooltip>

                <Button size="xs" onClick={handlePublish} disabled={errorCount > 0}>
                  <Play className="w-3.5 h-3.5" />
                  Publish
                </Button>
              </div>
            </div>
          </header>

          {/* Journey Name Bar */}
          <div className="border-b border-border bg-card px-4 py-2 flex items-center gap-3 flex-shrink-0">
            <input
              type="text"
              value={journey.name}
              onChange={e => setJourney(j => ({ ...j, name: e.target.value, updatedAt: new Date().toISOString() }))}
              className="text-[15px] font-bold bg-transparent border-none outline-none flex-1 min-w-0 tracking-tight placeholder:text-muted-foreground/40"
              placeholder="Journey name..."
            />
            <span className="text-[11px] text-muted-foreground flex-shrink-0 tabular-nums">
              {formatRelativeTime(journey.updatedAt)}
            </span>
          </div>

          {/* Main Content: Builder + Portal */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* Builder Section */}
            <div className="flex-1 flex min-h-0 min-w-0 h-full overflow-hidden">
              {/* Left Pane - Phase Timeline */}
              <div className="w-[260px] flex-shrink-0 h-full overflow-hidden">
                <PhaseTimeline
                  phases={journey.phases}
                  selectedPhaseId={selectedPhaseId}
                  onSelectPhase={(id) => { setSelectedPhaseId(id); setSelectedCardId(null) }}
                  onReorderPhases={handleReorderPhases}
                  onAddPhase={handleAddPhase}
                  onOpenAiJourney={() => setAiJourneyOpen(true)}
                />
              </div>

              {/* Center Pane - Phase Editor */}
              <div className="flex-1 min-w-0 h-full overflow-hidden">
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
                <div className="w-72 flex-shrink-0 h-full border-l border-border bg-background overflow-hidden">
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

            {/* Portal Section */}
            {portalVisible && (
              <div className="w-[360px] flex-shrink h-full border-l border-border overflow-hidden" style={{ minWidth: 280 }}>
                <PortalPreview journey={journey} portal={portal} />
              </div>
            )}
          </div>

          {/* Modals */}
          <TemplateLibrary open={templateLibraryOpen} onClose={() => setTemplateLibraryOpen(false)} onSelectTemplate={handleSelectTemplate} />
          <AiJourneyModal open={aiJourneyOpen} onClose={() => setAiJourneyOpen(false)} onGenerate={handleAiGenerate} />
          <SavedJourneysModal open={savedJourneysOpen} onClose={() => setSavedJourneysOpen(false)} onLoadJourney={handleLoadJourney} />
        </div>
      </TooltipProvider>
    </DndProvider>
  )
}

function ToolbarButton({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon-xs" onClick={onClick}>
          <Icon className="w-3.5 h-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
