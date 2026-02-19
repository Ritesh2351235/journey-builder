import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ChevronDown, Route, Edit3, X, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { useJourneyContext, type AgentCardItem } from '@/context/JourneyContext'
import type { Journey, Card } from '@/types/journey'
import { CardWrapper } from '@/components/agent/card-wrapper'
import { ConfirmationModal } from '@/components/agent/confirmation-modal'
import { FloatingActionButton } from '@/components/agent/floating-action-button'
import { DraggableCardWrapper } from '@/components/agent/draggable-card-wrapper'
import { CardTypeModal } from '@/components/agent/card-type-modal'
import { AgentPortalPreview } from '@/components/agent/AgentPortalPreview'
import { EventCanvas } from '@/components/agent/EventCanvas'

// Agent-only card types (not visible to end-users in portal)
const AGENT_ONLY_TYPES = new Set<string>()

let cardIdCounter = 2000
const generateCardId = () => `agent-card-${cardIdCounter++}`

/**
 * Convert an admin-published Journey into an AgentJourney for the shared context.
 */
function convertToAgentJourney(journey: Journey) {
  return {
    id: `agent-${journey.id}`,
    name: journey.name,
    description: journey.description,
    sourceJourneyId: journey.id,
    phases: journey.phases.map(phase => ({
      id: phase.id,
      name: phase.name,
      cards: phase.cards.map(card => adminCardToAgent(card, phase.name)),
    })),
  }
}

/** Map an admin Card to an AgentCardItem with type-appropriate metadata. */
function adminCardToAgent(card: Card, phaseName: string): AgentCardItem {
  const meta: Record<string, unknown> = {}

  if (card.assignedTo) meta.assignedTo = card.assignedTo

  switch (card.type) {
    case 'information':
      meta.sender = 'System'
      meta.actionLabel = 'View Details'
      meta.actionLink = '#'
      break
    case 'form':
      meta.requester = 'System'
      meta.fieldLabel = card.description || 'Enter your response'
      meta.fieldPlaceholder = 'Type here...'
      if (card.formId) meta.formId = card.formId
      if (card.formName) meta.formName = card.formName
      break
  }

  return {
    id: card.id,
    type: card.type,
    title: card.title,
    description: card.description,
    meta,
  }
}

/** Create a brand-new AgentCardItem when the agent adds a card via the FAB. */
function createNewAgentCard(type: string): AgentCardItem {
  const id = generateCardId()
  const templates: Record<string, Omit<AgentCardItem, 'id'>> = {
    information: {
      type: 'information', title: 'New Information', description: 'Display important information to the user.',
      meta: { sender: 'System', actionLabel: 'View Details', actionLink: '#' },
    },
    form: {
      type: 'form', title: 'New Form', description: 'Collect information with this form.',
      meta: { requester: 'You', fieldLabel: 'Enter your response', fieldPlaceholder: 'Type here...' },
    },
  }

  const template = templates[type] || templates.information
  return { id, ...template }
}

/** Render an AgentCardItem as a JSX card component for the agent sidebar. */
function renderAgentCard(card: AgentCardItem): React.ReactNode {
  const meta = card.meta || {}

  switch (card.type) {
    case 'information':
      return (
        <div key={card.id} className="border border-blue-200 rounded-lg shadow-sm bg-blue-50 p-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">Info</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
          {card.description && <p className="text-sm text-gray-600 mt-1">{card.description}</p>}
        </div>
      )

    case 'form':
      return (
        <div key={card.id} className="border border-orange-200 rounded-lg shadow-sm bg-orange-50 p-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">Form</span>
            {meta.formName ? (
              <span className="text-xs text-gray-500">{String(meta.formName)}</span>
            ) : null}
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
          {card.description && <p className="text-sm text-gray-600 mt-1">{card.description}</p>}
          {Array.isArray(meta.formFields) && (
            <div className="mt-3 space-y-1.5">
              {(meta.formFields as Array<{ title: string; type: string; required?: boolean }>).map((field, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="w-1 h-1 rounded-full bg-gray-400" />
                  <span>{field.title}</span>
                  {field.required && <span className="text-orange-500">*</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )

    default:
      return (
        <div key={card.id} className="border border-gray-200 rounded-lg shadow-sm bg-white p-4">
          <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
          {card.description && <p className="text-sm text-gray-600 mt-1">{card.description}</p>}
        </div>
      )
  }
}

export default function AgentPage() {
  const navigate = useNavigate()
  const {
    publishedJourneys,
    activeTicket,
    applyJourneyToTicket,
    clearTicketJourney,
    activatePhase,
    removePhase,
    removeCard,
    addCardToPhase,
    setCurrentPhaseIndex,
    reorderCards,
  } = useJourneyContext()

  // Local UI state only
  const [selectedPublishedId, setSelectedPublishedId] = useState<string | null>(null)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false)
  const [isCardTypeModalOpen, setIsCardTypeModalOpen] = useState(false)

  // Track which phases we've already notified about (to avoid repeat toasts)
  const notifiedPhasesRef = useRef<Set<string>>(new Set())

  // Monitor card completions and notify when an entire phase is done by end-user
  useEffect(() => {
    if (!activeTicket) {
      notifiedPhasesRef.current = new Set()
      return
    }

    const { journey: j, completedCardIds, activatedPhaseIds: activated, removedCardIds: removed, removedPhaseIds: removedPhases } = activeTicket

    for (const phase of j.phases) {
      if (removedPhases.has(phase.id)) continue
      if (!activated.has(phase.id)) continue
      if (notifiedPhasesRef.current.has(phase.id)) continue

      const endUserCards = phase.cards.filter(
        c => !removed.has(c.id) && !AGENT_ONLY_TYPES.has(c.type)
      )

      if (endUserCards.length > 0 && endUserCards.every(c => completedCardIds.has(c.id))) {
        notifiedPhasesRef.current.add(phase.id)
        toast.success(`Phase "${phase.name}" completed by end-user!`, {
          description: 'You can now activate the next phase.',
          duration: 5000,
        })
      }
    }
  }, [activeTicket])

  // Derived state from shared context
  const isJourneyApplied = !!activeTicket
  const journey = activeTicket?.journey
  const currentPhaseIndex = activeTicket?.currentPhaseIndex ?? 0
  const currentPhase = journey?.phases[currentPhaseIndex]

  const activePhases = journey && activeTicket
    ? journey.phases.filter(p => !activeTicket.removedPhaseIds.has(p.id))
    : []

  const activePhaseIndex = journey && activeTicket
    ? journey.phases
        .slice(0, currentPhaseIndex + 1)
        .filter(p => !activeTicket.removedPhaseIds.has(p.id)).length - 1
    : 0

  const currentCards = currentPhase && activeTicket
    ? currentPhase.cards.filter(c => !activeTicket.removedCardIds.has(c.id))
    : []

  const selectedPublishedJourney = publishedJourneys.find(j => j.id === selectedPublishedId)

  // Phase completion helpers for sidebar display
  const getPhaseEndUserCards = (phase: typeof journey extends undefined ? never : NonNullable<typeof journey>['phases'][0]) => {
    if (!activeTicket) return []
    return phase.cards.filter(c => !activeTicket.removedCardIds.has(c.id) && !AGENT_ONLY_TYPES.has(c.type))
  }

  const isPhaseCompleted = (phase: typeof currentPhase) => {
    if (!phase || !activeTicket) return false
    const cards = getPhaseEndUserCards(phase)
    return cards.length > 0 && cards.every(c => activeTicket.completedCardIds.has(c.id))
  }

  const getPhaseCompletionCount = (phase: typeof currentPhase) => {
    if (!phase || !activeTicket) return { completed: 0, total: 0 }
    const cards = getPhaseEndUserCards(phase)
    return {
      completed: cards.filter(c => activeTicket.completedCardIds.has(c.id)).length,
      total: cards.length,
    }
  }

  // --- Handlers ---

  const handleJourneySelect = (j: Journey) => {
    setSelectedPublishedId(j.id)
    setIsDropdownOpen(false)
  }

  const handleApplyJourney = () => {
    if (!selectedPublishedJourney) return
    const agentJourney = convertToAgentJourney(selectedPublishedJourney)
    applyJourneyToTicket(`ticket-${Date.now()}`, agentJourney)
    setSelectedPublishedId(null)
    toast.success('Journey applied successfully!')
  }

  const handleChangeJourney = () => {
    setIsConfirmationModalOpen(true)
  }

  const handleConfirmChangeJourney = () => {
    clearTicketJourney()
    toast.success('Journey removed. You can now select a new journey.')
    setIsConfirmationModalOpen(false)
  }

  const handlePreviousPhase = () => {
    if (currentPhaseIndex > 0) {
      setCurrentPhaseIndex(currentPhaseIndex - 1)
    }
  }

  const handleNextPhase = () => {
    if (journey && currentPhaseIndex < journey.phases.length - 1) {
      setCurrentPhaseIndex(currentPhaseIndex + 1)
    }
  }

  const handleRemovePhase = () => {
    if (!journey || !currentPhase || !activeTicket) return

    const remainingActive = activePhases.filter(p => p.id !== currentPhase.id)
    if (remainingActive.length === 0) {
      toast.error('Cannot remove the last phase!')
      return
    }

    removePhase(currentPhase.id)

    // Navigate to the next non-removed phase
    const newRemovedIds = new Set([...activeTicket.removedPhaseIds, currentPhase.id])
    let nextIndex = currentPhaseIndex

    for (let i = currentPhaseIndex + 1; i < journey.phases.length; i++) {
      if (!newRemovedIds.has(journey.phases[i].id)) {
        nextIndex = i
        break
      }
    }
    if (nextIndex === currentPhaseIndex) {
      for (let i = currentPhaseIndex - 1; i >= 0; i--) {
        if (!newRemovedIds.has(journey.phases[i].id)) {
          nextIndex = i
          break
        }
      }
    }

    setCurrentPhaseIndex(nextIndex)
    toast.success('Phase removed!')
  }

  const handleActivatePhase = () => {
    if (currentPhase) {
      activatePhase(currentPhase.id)
      toast.success(`Phase "${currentPhase.name}" activated and pushed to end-user!`)
    }
  }

  const handleRemoveCard = (cardId: string) => {
    removeCard(cardId)
    toast.success('Card removed!')
  }

  const handleMenuItemClick = (itemId: string) => {
    if (!journey || !currentPhase) return
    if (itemId === 'other') {
      setIsCardTypeModalOpen(true)
      return
    }
    const newCard = createNewAgentCard(itemId)
    addCardToPhase(currentPhase.id, newCard)
    toast.success(`New ${itemId} card added!`)
  }

  const handleSelectCardType = (cardType: string) => {
    if (!journey || !currentPhase) return
    const newCard = createNewAgentCard(cardType)
    addCardToPhase(currentPhase.id, newCard)
    toast.success(`New ${cardType} card added!`)
  }

  const moveCard = useCallback((dragIndex: number, hoverIndex: number) => {
    if (!activeTicket || !currentPhase) return

    const visibleCards = currentPhase.cards.filter(c => !activeTicket.removedCardIds.has(c.id))
    const reordered = [...visibleCards]
    const [dragged] = reordered.splice(dragIndex, 1)
    reordered.splice(hoverIndex, 0, dragged)

    const removedCards = currentPhase.cards.filter(c => activeTicket.removedCardIds.has(c.id))
    reorderCards(currentPhase.id, [...reordered, ...removedCards])
  }, [activeTicket, currentPhase, reorderCards])

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen w-full bg-gray-100 flex">
        {/* Agent Sidebar */}
        <div className="h-full w-[375px] flex-shrink-0 bg-gray-50 flex flex-col relative border-r border-gray-200">
          <Toaster position="bottom-center" toastOptions={{ className: 'w-[343px]' }} />

          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow-md flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="p-1.5 hover:bg-blue-500 rounded-md transition-colors"
                title="Back to Journey Builder"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h1 className="text-lg font-semibold">Journeys Agent</h1>
                <p className="text-xs text-blue-100 mt-0.5">Apply and Manage Journeys</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/')}
              className="px-3 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Journeys
            </button>
          </div>

          {/* Journey Selection */}
          <div className="p-4 bg-white border-b border-gray-200">
            {isJourneyApplied && journey ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-green-50 border border-green-200 rounded-md px-3 py-2 flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <span className="text-xs font-medium text-green-700">{journey.name} Active</span>
                </div>
                <button
                  onClick={handleChangeJourney}
                  className="px-3 py-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors border border-blue-200"
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <label className="block text-xs font-medium text-gray-700 mb-2">
                  Select Journey
                </label>
                <div className="relative">
                  <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-sm hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <span className={selectedPublishedJourney ? 'text-gray-900' : 'text-gray-500'}>
                      {selectedPublishedJourney ? selectedPublishedJourney.name : 'Choose a journey...'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>

                  {isDropdownOpen && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                      {publishedJourneys
                        .filter(j => j.status === 'published')
                        .map(j => (
                          <button
                            key={j.id}
                            onClick={() => handleJourneySelect(j)}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                          >
                            <div className="font-medium">{j.name}</div>
                            {j.description && (
                              <div className="text-xs text-gray-500 mt-0.5 truncate">{j.description}</div>
                            )}
                          </button>
                        ))}
                      {publishedJourneys.filter(j => j.status === 'published').length === 0 && (
                        <div className="px-3 py-4 text-sm text-gray-500 text-center">
                          No published journeys available. Create and publish one from the builder.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {selectedPublishedJourney && (
                  <button
                    onClick={handleApplyJourney}
                    className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                  >
                    Apply Journey
                  </button>
                )}
              </>
            )}
          </div>

          {/* Phase Navigation */}
          {isJourneyApplied && journey && (
            <>
              <div className="bg-white border-b border-gray-200 px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <button
                    onClick={handlePreviousPhase}
                    disabled={currentPhaseIndex === 0}
                    className="p-1.5 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>

                  <div className="flex-1 text-center">
                    <div className="text-xs text-gray-500 mb-0.5">
                      Phase {activePhaseIndex + 1} of {activePhases.length}
                    </div>
                    <div className="text-sm font-semibold text-gray-900">
                      {currentPhase?.name}
                    </div>
                  </div>

                  <button
                    onClick={handleNextPhase}
                    disabled={currentPhaseIndex === journey.phases.length - 1}
                    className="p-1.5 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: `${activePhases.length > 0 ? ((activePhaseIndex + 1) / activePhases.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              {/* Phase Status */}
              <div className="bg-white border-b border-gray-200 px-4 py-3">
                {(() => {
                  const isActivated = currentPhase && activeTicket?.activatedPhaseIds.has(currentPhase.id)
                  const completed = isPhaseCompleted(currentPhase)
                  const progress = getPhaseCompletionCount(currentPhase)

                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
                          completed
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isActivated
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-gray-100 text-gray-600 border border-gray-200'
                        }`}>
                          <div className={`w-2 h-2 rounded-full ${
                            completed ? 'bg-emerald-500' : isActivated ? 'bg-green-500' : 'bg-gray-400'
                          }`} />
                          {completed ? 'Phase Completed' : isActivated ? 'Phase Activated' : 'Phase Not Activated'}
                        </div>
                        {!isActivated ? (
                          <button
                            onClick={handleActivatePhase}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5"
                            title="Activate this phase and push cards to end-user"
                          >
                            Activate Phase
                          </button>
                        ) : (
                          <button
                            onClick={handleRemovePhase}
                            className="bg-red-50 hover:bg-red-100 text-red-600 px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            Remove Phase
                          </button>
                        )}
                      </div>

                      {/* End-user completion progress (only for activated phases) */}
                      {isActivated && progress.total > 0 && (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                completed ? 'bg-emerald-500' : 'bg-blue-500'
                              }`}
                              style={{ width: `${(progress.completed / progress.total) * 100}%` }}
                            />
                          </div>
                          <span className={`text-[10px] font-medium flex-shrink-0 ${
                            completed ? 'text-emerald-600' : 'text-gray-500'
                          }`}>
                            {completed ? (
                              <span className="flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                All done
                              </span>
                            ) : (
                              `${progress.completed}/${progress.total} by end-user`
                            )}
                          </span>
                        </div>
                      )}

                      {/* Inline notification when end-user finishes the phase */}
                      {completed && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 flex items-start gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-emerald-800">Phase completed by end-user</p>
                            <p className="text-[11px] text-emerald-600 mt-0.5">
                              All cards have been completed. Activate the next phase to continue the journey.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>

              {/* Cards Container */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-4">
                  {currentCards.map((card, index) => (
                    <DraggableCardWrapper
                      key={card.id}
                      id={card.id}
                      index={index}
                      moveCard={moveCard}
                    >
                      <CardWrapper
                        canPush={!AGENT_ONLY_TYPES.has(card.type)}
                        onRemove={() => handleRemoveCard(card.id)}
                      >
                        {renderAgentCard(card)}
                      </CardWrapper>
                    </DraggableCardWrapper>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Empty State */}
          {!isJourneyApplied && (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Route className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">
                  {!selectedPublishedJourney ? 'Select a Journey' : 'Apply Journey'}
                </h3>
                <p className="text-xs text-gray-500 max-w-xs">
                  {!selectedPublishedJourney
                    ? 'Choose a published journey from the dropdown above to get started.'
                    : 'Click "Apply Journey" to begin working through the phases.'}
                </p>
              </div>
            </div>
          )}

          {/* Modals */}
          <ConfirmationModal
            isOpen={isConfirmationModalOpen}
            title="Change Journey"
            message="Are you sure you want to change the journey? All progress will be lost."
            confirmText="Change Journey"
            cancelText="Cancel"
            onConfirm={handleConfirmChangeJourney}
            onCancel={() => setIsConfirmationModalOpen(false)}
          />

          <CardTypeModal
            isOpen={isCardTypeModalOpen}
            onClose={() => setIsCardTypeModalOpen(false)}
            onSelectCardType={handleSelectCardType}
          />

          {/* FAB */}
          {isJourneyApplied && <FloatingActionButton onMenuItemClick={handleMenuItemClick} />}
        </div>

        {/* Phone Mockup - wider panel next to sidebar */}
        <div className="h-full w-[420px] flex-shrink-0 border-r border-gray-200">
          <AgentPortalPreview />
        </div>

        {/* Backend Event Canvas - fills remaining space */}
        <div className="flex-1 h-full min-w-0">
          <EventCanvas />
        </div>
      </div>
    </DndProvider>
  )
}
