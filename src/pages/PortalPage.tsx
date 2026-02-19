import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { RotateCcw, Check, Lock, ChevronLeft, ChevronRight, Smartphone, Loader2 } from 'lucide-react'
import type { Journey, Card } from '@/types/journey'
import { getPhaseColorInfo } from '@/data/phase-colors'
import { getCardTypeInfo } from '@/data/card-types'
import { getPhaseIconComponent } from '@/data/phase-icons'
import { formatRelativeTime } from '@/lib/utils'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'

const SESSION_KEY = 'portal-session-'

interface PortalState {
  activePhaseId: string | null
  activeCardId: string | null
  cardStates: Record<string, { status: string; data: unknown; completedAt: string | null }>
  phaseStates: Record<string, { status: string; progress: number }>
  journeyCompleted: boolean
}

function getEndUserVisiblePhases(journey: Journey) {
  return journey.phases.filter(phase =>
    !phase.visibility || !phase.visibility.visibleTo || phase.visibility.visibleTo.includes('end-user')
  )
}

function getEndUserVisibleCards(phase: Journey['phases'][0]) {
  return phase.cards.filter(card =>
    !card.visibility || !card.visibility.visibleTo || card.visibility.visibleTo.includes('end-user')
  )
}

// Apply agent modifications (removed phases/cards, added cards) to the journey definition
function applyAgentModifications(journey: Journey, progress: any): Journey {
  const removedPhaseIds = new Set(progress.removedPhaseIds || [])
  const removedCardIds = new Set(progress.removedCardIds || [])
  const addedCards = progress.addedCards || {}

  return {
    ...journey,
    phases: journey.phases
      .filter(phase => !removedPhaseIds.has(phase.id))
      .map(phase => ({
        ...phase,
        cards: [
          ...phase.cards.filter(card => !removedCardIds.has(card.id)),
          ...(addedCards[phase.id] || []),
        ],
      })),
  }
}

function buildStateFromProgress(journey: Journey, progress: any): PortalState {
  const cardStates = progress?.cardStates || {}
  const phaseStates = progress?.phaseStates || {}

  const visiblePhases = getEndUserVisiblePhases(journey)

  // Find active phase
  let activePhaseId: string | null = null
  for (const p of visiblePhases) {
    const ps = phaseStates[p.id]
    if (ps && ps.status === 'active') {
      activePhaseId = p.id
      break
    }
  }
  if (!activePhaseId && visiblePhases.length > 0) {
    activePhaseId = visiblePhases[0].id
  }

  // Find active card
  let activeCardId: string | null = null
  if (activePhaseId) {
    const phase = visiblePhases.find(p => p.id === activePhaseId)
    if (phase) {
      const visibleCards = getEndUserVisibleCards(phase)
      for (const c of visibleCards) {
        const cs = cardStates[c.id]
        if (!cs || cs.status !== 'completed') {
          activeCardId = c.id
          break
        }
      }
    }
  }

  // Check if all completed
  const journeyCompleted = visiblePhases.length > 0 && visiblePhases.every(p => {
    const ps = phaseStates[p.id]
    return ps && ps.status === 'completed'
  })

  return { activePhaseId, activeCardId, cardStates, phaseStates, journeyCompleted }
}

export default function PortalPage() {
  const { journeyId, ticketId: ticketIdParam } = useParams<{ journeyId: string; ticketId: string }>()
  const [searchParams] = useSearchParams()
  // Support both /portal/ticket/:ticketId and /portal/:journeyId?ticket=123
  const ticketId = ticketIdParam || searchParams.get('ticket')
  const [journey, setJourney] = useState<Journey | null>(null)
  const [instanceId, setInstanceId] = useState<string | null>(null)
  const [portalState, setPortalState] = useState<PortalState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTicketBound, setIsTicketBound] = useState(false)

  // Load journey and start/resume instance
  useEffect(() => {
    async function init() {
      try {
        setLoading(true)
        setError(null)

        // Mode 1: Ticket-based access (from agent-applied journey)
        if (ticketId) {
          // Try loading by ticket first (works even without journeyId)
          const ticketData = await api.getPortalTicketInstance(ticketId)
          if (ticketData && ticketData.journey) {
            const progress = ticketData.progress || {}
            const modifiedJourney = applyAgentModifications(ticketData.journey, progress)
            setJourney(modifiedJourney)
            setInstanceId(ticketData.id)
            setIsTicketBound(true)
            const state = buildStateFromProgress(modifiedJourney, progress)
            setPortalState(state)
            return
          }
          // If no instance found for ticket but we have a journeyId, fall through to create one
          if (!journeyId) {
            setError('No active journey found for this ticket')
            return
          }
        }

        // Mode 2: Standard journey access (by journeyId)
        if (!journeyId) {
          setError('No journey specified')
          return
        }

        // Fetch published journey
        const j = await api.getPortalJourney(journeyId)
        setJourney(j)

        // Try to resume existing session (pass ticketId if present)
        const savedSessionId = sessionStorage.getItem(SESSION_KEY + journeyId)
        const instance = await api.startInstance(journeyId, savedSessionId || undefined, ticketId || undefined)
        setInstanceId(instance.id)
        sessionStorage.setItem(SESSION_KEY + journeyId, instance.id)

        // If this instance is ticket-bound, apply agent modifications
        if (instance.ticketId) {
          setIsTicketBound(true)
          const progress = instance.progress || {}
          const modifiedJourney = applyAgentModifications(j, progress)
          setJourney(modifiedJourney)
          const state = buildStateFromProgress(modifiedJourney, progress)
          setPortalState(state)
        } else {
          // Build state from instance progress
          const state = buildStateFromProgress(j, instance.progress)
          setPortalState(state)
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load journey')
      } finally {
        setLoading(false)
      }
    }

    init()
  }, [journeyId, ticketId])

  const handleCompleteCard = useCallback(async (cardId: string, data?: unknown) => {
    if (!instanceId || !journey || !portalState) return
    if (portalState.cardStates[cardId]?.status === 'completed') return

    try {
      const result = await api.completeCard(instanceId, cardId, data)
      // For ticket-bound instances, re-apply agent modifications to get the correct journey view
      const effectiveJourney = isTicketBound
        ? applyAgentModifications(journey, result.progress)
        : journey
      const state = buildStateFromProgress(effectiveJourney, result.progress)
      setPortalState(state)
    } catch (err) {
      console.error('Failed to complete card:', err)
    }
  }, [instanceId, journey, portalState, isTicketBound])

  const handleUpdateCardData = useCallback((cardId: string, data: unknown) => {
    if (!portalState) return
    setPortalState(prev => {
      if (!prev) return prev
      return {
        ...prev,
        cardStates: {
          ...prev.cardStates,
          [cardId]: { ...prev.cardStates[cardId], data },
        },
      }
    })
  }, [portalState])

  const handleNavigateToPhase = useCallback((phaseId: string) => {
    if (!portalState || !journey) return
    const ps = portalState.phaseStates[phaseId]
    if (!ps || ps.status === 'pending') return

    const phase = journey.phases.find(p => p.id === phaseId)
    if (!phase) return

    const visibleCards = getEndUserVisibleCards(phase)
    let activeCard = visibleCards[visibleCards.length - 1]?.id || null
    for (const card of visibleCards) {
      const cs = portalState.cardStates[card.id]
      if (!cs || cs.status !== 'completed') {
        activeCard = card.id
        break
      }
    }

    setPortalState(prev => prev ? { ...prev, activePhaseId: phaseId, activeCardId: activeCard } : prev)
  }, [portalState, journey])

  const handleReset = useCallback(async () => {
    // Ticket-bound journeys can't be fully reset (they're agent-managed)
    if (isTicketBound) return
    if (!journeyId) return
    sessionStorage.removeItem(SESSION_KEY + journeyId)
    try {
      const j = await api.getPortalJourney(journeyId)
      setJourney(j)
      const instance = await api.startInstance(journeyId)
      setInstanceId(instance.id)
      sessionStorage.setItem(SESSION_KEY + journeyId, instance.id)
      const state = buildStateFromProgress(j, instance.progress)
      setPortalState(state)
    } catch (err) {
      console.error('Failed to reset:', err)
    }
  }, [journeyId, isTicketBound])

  const isCardBlocked = useCallback((cardId: string): boolean => {
    if (!journey || !portalState) return true
    const activePhase = journey.phases.find(p => p.id === portalState.activePhaseId)
    if (!activePhase) return true
    const visibleCards = getEndUserVisibleCards(activePhase)
    const cardIndex = visibleCards.findIndex(c => c.id === cardId)
    for (let i = 0; i < cardIndex; i++) {
      const prevCard = visibleCards[i]
      const prevState = portalState.cardStates[prevCard.id]
      if (!prevState || prevState.status !== 'completed') return true
    }
    return false
  }, [journey, portalState])

  const getPhaseProgress = useCallback((phaseId: string): number => {
    if (!journey || !portalState) return 0
    const phase = journey.phases.find(p => p.id === phaseId)
    if (!phase) return 0
    const visibleCards = getEndUserVisibleCards(phase)
    if (visibleCards.length === 0) return 100
    const completedCount = visibleCards.filter(c => portalState.cardStates[c.id]?.status === 'completed').length
    return Math.round((completedCount / visibleCards.length) * 100)
  }, [journey, portalState])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          <p className="text-sm text-gray-500">Loading journey...</p>
        </div>
      </div>
    )
  }

  if (error || !journey || !portalState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-700">Journey Not Found</p>
          <p className="text-sm text-gray-500 mt-2">{error || 'This journey may not exist or is not published.'}</p>
        </div>
      </div>
    )
  }

  const singleMode = journey.mode !== 'multi'
  const visiblePhases = getEndUserVisiblePhases(journey)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      {/* Phone Frame */}
      <div
        className="relative flex-shrink-0"
        style={{ aspectRatio: '418 / 850', width: 320, maxHeight: 'calc(100vh - 80px)' }}
      >
        <img
          src="/Gold.png"
          alt=""
          className="absolute inset-0 w-full h-full z-10 pointer-events-none select-none"
          draggable={false}
        />
        <div
          className="absolute bg-white overflow-hidden flex flex-col"
          style={{ top: '3.2%', left: '5.6%', right: '5.6%', bottom: '3.2%', borderRadius: '8.5% / 4.2%' }}
        >
          <div className="flex-1 overflow-y-auto overflow-x-hidden pt-8 pb-4" style={{ scrollbarWidth: 'none' }}>
            {visiblePhases.length === 0 ? (
              <EmptyState />
            ) : portalState.journeyCompleted ? (
              <CompletedState journey={journey} onReset={handleReset} singleMode={singleMode} />
            ) : (
              <PortalContent
                journey={journey}
                portalState={portalState}
                visiblePhases={visiblePhases}
                singleMode={singleMode}
                onCompleteCard={handleCompleteCard}
                onUpdateCardData={handleUpdateCardData}
                onNavigateToPhase={handleNavigateToPhase}
                isCardBlocked={isCardBlocked}
                getPhaseProgress={getPhaseProgress}
              />
            )}
          </div>
        </div>
      </div>

      {/* Reset - hidden for ticket-bound journeys (agent-managed) */}
      {visiblePhases.length > 0 && !portalState.journeyCompleted && !isTicketBound && (
        <button
          onClick={handleReset}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 text-[11px] text-gray-500 hover:text-gray-700 transition-colors px-4 py-2 rounded-full bg-white shadow-md border border-gray-200"
        >
          <RotateCcw className="w-3 h-3" />
          Restart Journey
        </button>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 h-full">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center mb-4">
        <Smartphone className="w-6 h-6 text-gray-300" />
      </div>
      <p className="text-[14px] font-bold text-gray-800 tracking-tight">No Journey Yet</p>
      <p className="text-[12px] text-gray-500 mt-1.5 max-w-[200px] leading-relaxed">
        This journey has no content visible to end users.
      </p>
    </div>
  )
}

function CompletedState({ journey, onReset, singleMode }: { journey: Journey; onReset: () => void; singleMode?: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 h-full">
      <div className="mb-5">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-200">
          <Check className="w-9 h-9 text-white" strokeWidth={2.5} />
        </div>
      </div>
      <p className="text-[17px] font-extrabold text-gray-800 tracking-tight">{journey.name}</p>
      <p className="text-[11px] text-emerald-600 font-semibold mt-1">Completed</p>
      <p className="text-[12px] text-gray-500 mt-2 max-w-[220px] leading-relaxed">
        {singleMode ? "You've completed all tasks in this journey." : "You've completed all phases of this journey."}
      </p>
      <button
        onClick={onReset}
        className="mt-5 flex items-center gap-1.5 text-[12px] font-semibold text-gray-500 hover:text-gray-700 border border-gray-200 rounded-full px-4 py-2 transition-all hover:bg-gray-50"
      >
        <RotateCcw className="w-3 h-3" />
        Start Over
      </button>
    </div>
  )
}

function PortalContent({ journey, portalState, visiblePhases, singleMode, onCompleteCard, onUpdateCardData, onNavigateToPhase, isCardBlocked, getPhaseProgress }: {
  journey: Journey
  portalState: PortalState
  visiblePhases: Journey['phases']
  singleMode?: boolean
  onCompleteCard: (cardId: string, data?: unknown) => void
  onUpdateCardData: (cardId: string, data: unknown) => void
  onNavigateToPhase: (phaseId: string) => void
  isCardBlocked: (cardId: string) => boolean
  getPhaseProgress: (phaseId: string) => number
}) {
  const activePhase = journey.phases.find(p => p.id === portalState.activePhaseId)
  const activeCards = activePhase ? getEndUserVisibleCards(activePhase) : []

  const totalCards = visiblePhases.reduce((acc, p) => acc + getEndUserVisibleCards(p).length, 0)
  const completedCards = visiblePhases.reduce((acc, p) => {
    return acc + getEndUserVisibleCards(p).filter(c => portalState.cardStates[c.id]?.status === 'completed').length
  }, 0)
  const overallProgress = totalCards > 0 ? Math.round((completedCards / totalCards) * 100) : 0

  const activeColorInfo = activePhase ? getPhaseColorInfo(activePhase.color) : null

  return (
    <div className="min-h-full flex flex-col">
      <div className="px-5 pt-4 pb-3">
        <h2 className="text-[16px] font-extrabold tracking-tight text-gray-800 leading-tight">{journey.name}</h2>
        {!singleMode && (
          <p className="text-[11px] text-gray-500 mt-1">{visiblePhases.length} phase{visiblePhases.length !== 1 ? 's' : ''}</p>
        )}
        <div className="mt-3 flex items-center gap-2.5">
          <Progress
            value={overallProgress}
            className="flex-1 h-[6px]"
            indicatorStyle={{ backgroundColor: activeColorInfo?.dot || '#3b82f6' }}
          />
          <span className="text-[11px] font-bold tabular-nums" style={{ color: activeColorInfo?.dot || '#3b82f6' }}>
            {overallProgress}%
          </span>
        </div>
      </div>

      {!singleMode && (
        <div className="px-3 py-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <div className="flex items-center gap-1">
            {visiblePhases.map((phase, i) => {
              const ps = portalState.phaseStates[phase.id] || { status: 'pending', progress: 0 }
              const isActive = phase.id === portalState.activePhaseId
              const isCompleted = ps.status === 'completed'
              const isPending = ps.status === 'pending'
              const colorInfo = getPhaseColorInfo(phase.color)

              return (
                <button
                  key={phase.id}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-semibold transition-all whitespace-nowrap flex-shrink-0 ${
                    isActive ? 'shadow-sm' : isCompleted ? 'bg-emerald-50 text-emerald-700' : 'text-gray-400'
                  } ${isPending ? 'opacity-40 cursor-default' : 'cursor-pointer hover:opacity-80'}`}
                  style={isActive ? { backgroundColor: colorInfo.bg, color: colorInfo.text, boxShadow: `0 1px 3px ${colorInfo.dot}25` } : undefined}
                  onClick={() => !isPending && onNavigateToPhase(phase.id)}
                >
                  {isCompleted ? (
                    <Check className="w-3 h-3 text-emerald-500" strokeWidth={3} />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold border"
                      style={isActive ? { borderColor: colorInfo.dot, color: colorInfo.text } : { borderColor: 'currentColor' }}
                    >
                      {i + 1}
                    </span>
                  )}
                  {phase.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {!singleMode && <div className="mx-5 h-px bg-gray-100" />}

      {activePhase && activeColorInfo && (
        <div className="flex-1 flex flex-col">
          {!singleMode && (
            <div className="mx-4 mt-4 rounded-xl overflow-hidden" style={{ backgroundColor: activeColorInfo.bg }}>
              <div className="px-4 py-3.5">
                <div className="flex items-center gap-2 mb-1.5">
                  {(() => {
                    const PhaseIcon = getPhaseIconComponent(activePhase.icon)
                    return (
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${activeColorInfo.dot}20`, color: activeColorInfo.text }}>
                        <PhaseIcon className="w-3.5 h-3.5" />
                      </div>
                    )
                  })()}
                  <h3 className="text-[13px] font-extrabold tracking-tight" style={{ color: activeColorInfo.text }}>
                    {activePhase.name}
                  </h3>
                </div>
                {activePhase.description && (
                  <p className="text-[11px] leading-relaxed opacity-75" style={{ color: activeColorInfo.text }}>
                    {activePhase.description}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-2.5">
                  <div className="flex-1 h-[4px] rounded-full overflow-hidden" style={{ backgroundColor: `${activeColorInfo.dot}20` }}>
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${getPhaseProgress(activePhase.id)}%`, backgroundColor: activeColorInfo.dot }}
                    />
                  </div>
                  <span className="text-[10px] font-bold tabular-nums" style={{ color: activeColorInfo.text }}>
                    {activeCards.filter(c => portalState.cardStates[c.id]?.status === 'completed').length}/{activeCards.length}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className={`px-4 py-3 flex flex-col gap-2 ${singleMode ? 'mt-1' : ''}`}>
            {activeCards.map(card => (
              <PortalCard
                key={card.id}
                card={card}
                cardState={portalState.cardStates[card.id]}
                activeCardId={portalState.activeCardId}
                phaseColor={activeColorInfo}
                blocked={isCardBlocked(card.id)}
                onComplete={onCompleteCard}
                onUpdateData={onUpdateCardData}
              />
            ))}
          </div>

          {!singleMode && (
            <PhaseNav
              activePhaseId={portalState.activePhaseId}
              phaseStates={portalState.phaseStates}
              visiblePhases={visiblePhases}
              onNavigateToPhase={onNavigateToPhase}
            />
          )}
        </div>
      )}
    </div>
  )
}

function PortalCard({ card, cardState, activeCardId, phaseColor, blocked, onComplete, onUpdateData }: {
  card: Card
  cardState: { status: string; data: unknown; completedAt: string | null } | undefined
  activeCardId: string | null
  phaseColor: ReturnType<typeof getPhaseColorInfo>
  blocked: boolean
  onComplete: (cardId: string, data?: unknown) => void
  onUpdateData: (cardId: string, data: unknown) => void
}) {
  const status = cardState?.status || 'pending'
  const isActive = status === 'active' || card.id === activeCardId
  const isCompleted = status === 'completed'
  const isBlocked = blocked && !isCompleted
  const cardType = getCardTypeInfo(card.type)

  return (
    <div className={`rounded-xl border transition-all duration-200 ${
      isCompleted ? 'bg-emerald-50/50 border-emerald-200/60'
        : isActive && !isBlocked ? 'bg-white border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.06)]'
        : isBlocked ? 'bg-gray-50/30 border-gray-200/50 opacity-50'
        : 'bg-gray-50/20 border-gray-200/40 opacity-55'
    }`}>
      <div className="px-3.5 py-3">
        <div className="flex items-start gap-2.5">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-px">
            {isCompleted ? (
              <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm">
                <Check className="w-3 h-3 text-white" strokeWidth={3} />
              </div>
            ) : isBlocked ? (
              <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">
                <Lock className="w-3 h-3 text-gray-400" />
              </div>
            ) : isActive ? (
              <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ backgroundColor: `${phaseColor.dot}15` }}>
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: phaseColor.dot }} />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className={`text-[12px] font-bold block leading-tight tracking-tight ${
                  isCompleted ? 'text-gray-500 line-through decoration-emerald-300' : 'text-gray-800'
                }`}>
                  {card.title || 'Untitled'}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">{cardType.label}</span>
              </div>
              {card.type === 'form' && !isCompleted && (
                <Badge variant="info" size="xs" className="uppercase tracking-wider flex-shrink-0">Form</Badge>
              )}
            </div>
            {card.description && (
              <p className="text-[11px] text-gray-500 leading-relaxed mt-1.5">{card.description}</p>
            )}
          </div>
        </div>

        {isActive && !isBlocked && (
          <div className="mt-3" style={{ paddingLeft: 30 }}>
            <CardAction card={card} cardState={cardState} phaseColor={phaseColor} onComplete={onComplete} onUpdateData={onUpdateData} />
          </div>
        )}

        {isCompleted && cardState?.completedAt && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-600 font-semibold" style={{ paddingLeft: 30 }}>
            <Check className="w-3 h-3" />
            Done {formatRelativeTime(cardState.completedAt)}
          </div>
        )}

        {isBlocked && !isCompleted && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-gray-400" style={{ paddingLeft: 30 }}>
            <Lock className="w-3 h-3" />
            Complete previous steps first
          </div>
        )}
      </div>
    </div>
  )
}

function CardAction({ card, cardState, phaseColor, onComplete, onUpdateData }: {
  card: Card
  cardState: { status: string; data: unknown; completedAt: string | null } | undefined
  phaseColor: ReturnType<typeof getPhaseColorInfo>
  onComplete: (cardId: string, data?: unknown) => void
  onUpdateData: (cardId: string, data: unknown) => void
}) {
  const primaryBtnClass = "w-full py-2.5 text-[12px] font-bold rounded-lg transition-all active:scale-[0.98] text-white shadow-sm"
  const secondaryBtnClass = "w-full py-2.5 text-[12px] font-bold rounded-lg transition-all active:scale-[0.98] bg-gray-100 hover:bg-gray-200 text-gray-800"

  switch (card.type) {
    case 'information':
      return (
        <button onClick={() => onComplete(card.id)} className={secondaryBtnClass}>
          Got it
        </button>
      )

    case 'form':
      return (
        <div className="space-y-2">
          <input
            type="text"
            placeholder="Enter your response..."
            className="w-full px-3 py-2.5 text-[12px] border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:border-transparent transition-all placeholder:text-gray-400"
            style={{ '--tw-ring-color': `${phaseColor.dot}30` } as React.CSSProperties}
            onChange={e => onUpdateData(card.id, e.target.value)}
          />
          <button onClick={() => onComplete(card.id, cardState?.data)} className={primaryBtnClass} style={{ backgroundColor: phaseColor.dot }}>
            Submit
          </button>
        </div>
      )

    default:
      return (
        <button onClick={() => onComplete(card.id)} className={primaryBtnClass} style={{ backgroundColor: phaseColor.dot }}>
          Complete
        </button>
      )
  }
}

function PhaseNav({ activePhaseId, phaseStates, visiblePhases, onNavigateToPhase }: {
  activePhaseId: string | null
  phaseStates: Record<string, { status: string; progress: number }>
  visiblePhases: Journey['phases']
  onNavigateToPhase: (phaseId: string) => void
}) {
  const currentIndex = visiblePhases.findIndex(p => p.id === activePhaseId)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex < visiblePhases.length - 1
  const currentPhaseState = activePhaseId ? phaseStates[activePhaseId] : null
  const canGoNext = hasNext && currentPhaseState?.status === 'completed'

  return (
    <div className="flex justify-between items-center px-4 py-3 mt-auto border-t border-gray-100">
      {hasPrev ? (
        <button
          onClick={() => onNavigateToPhase(visiblePhases[currentIndex - 1].id)}
          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-gray-500 rounded-full border border-gray-200 hover:bg-gray-50 transition-all hover:text-gray-700"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Back
        </button>
      ) : <div />}
      {hasNext ? (
        <button
          onClick={() => canGoNext && onNavigateToPhase(visiblePhases[currentIndex + 1].id)}
          disabled={!canGoNext}
          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-gray-500 rounded-full border border-gray-200 hover:bg-gray-50 transition-all hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      ) : <div />}
    </div>
  )
}
