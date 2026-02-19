import { useState, useEffect, useRef } from 'react'
import { CheckCircle, Circle, Clock, ChevronRight, Smartphone, Lock, Bell } from 'lucide-react'
import { useJourneyContext, type AgentCardItem, type AgentPhase } from '@/context/JourneyContext'

// Agent-only card types not shown to end-users (none for MVP)
const AGENT_ONLY_TYPES = new Set<string>()

/**
 * Live end-user portal preview shown alongside the agent sidebar.
 *
 * Phase status is driven by card completion (not agent navigation):
 *  - "completed" = all end-user-visible cards in the phase are completed
 *  - "active"    = first non-completed activated phase (cards are interactive)
 *  - "upcoming"  = activated but waiting for earlier phase to finish (visible, locked)
 */
export function AgentPortalPreview() {
  const { activeTicket, completeCard } = useJourneyContext()

  if (!activeTicket) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-gray-50 px-8">
        <div className="text-center">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Smartphone className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-sm font-semibold text-gray-600 mb-1">End-User Portal Preview</h3>
          <p className="text-xs text-gray-400 max-w-[200px]">
            Apply a journey from the agent sidebar to see the live end-user view here.
          </p>
        </div>
      </div>
    )
  }

  const { journey, removedCardIds, removedPhaseIds, activatedPhaseIds, completedCardIds } = activeTicket

  // --- iOS-style push notification when a phase is activated ---
  const [notification, setNotification] = useState<{ title: string; body: string } | null>(null)
  const prevActivatedRef = useRef<Set<string>>(new Set(activatedPhaseIds))

  useEffect(() => {
    const prev = prevActivatedRef.current
    // Find newly activated phase IDs
    const newIds = [...activatedPhaseIds].filter(id => !prev.has(id))
    prevActivatedRef.current = new Set(activatedPhaseIds)

    if (newIds.length === 0) return

    const phase = journey.phases.find(p => p.id === newIds[newIds.length - 1])
    if (!phase) return

    setNotification({
      title: journey.name,
      body: `Phase "${phase.name}" is now active. Complete the tasks to proceed.`,
    })

    const timer = setTimeout(() => setNotification(null), 4000)
    return () => clearTimeout(timer)
  }, [activatedPhaseIds, journey])

  // Show ALL non-removed phases (end-user sees the full journey scope)
  const visiblePhases = journey.phases.filter(
    p => !removedPhaseIds.has(p.id)
  )

  /** Get end-user-visible cards for a phase (excluding removed + agent-only) */
  const getEndUserCards = (phase: AgentPhase) =>
    phase.cards.filter(c => !removedCardIds.has(c.id) && !AGENT_ONLY_TYPES.has(c.type))

  /** Is every end-user card in this phase completed? */
  const isPhaseComplete = (phase: AgentPhase) => {
    const cards = getEndUserCards(phase)
    return cards.length > 0 && cards.every(c => completedCardIds.has(c.id))
  }

  /**
   * Phase status:
   *  - "locked"    = not activated by agent yet (cards visible but blocked)
   *  - "completed" = activated + all end-user cards done
   *  - "active"    = activated + first non-completed activated phase (cards interactive)
   *  - "upcoming"  = activated but waiting on an earlier phase to finish
   */
  const getPhaseStatus = (phase: AgentPhase): 'completed' | 'active' | 'upcoming' | 'locked' => {
    if (!activatedPhaseIds.has(phase.id)) return 'locked'
    if (isPhaseComplete(phase)) return 'completed'

    // Among activated non-completed phases, am I the first?
    const firstActiveIncomplete = visiblePhases.find(
      p => activatedPhaseIds.has(p.id) && !isPhaseComplete(p)
    )
    if (firstActiveIncomplete?.id === phase.id) return 'active'

    return 'upcoming'
  }

  const completedCount = visiblePhases.filter(p => isPhaseComplete(p)).length

  return (
    <div className="h-full flex flex-col items-center justify-center bg-gray-100 px-4 py-6 overflow-hidden">
      {/* Phone mockup */}
      <div
        className="relative flex-shrink"
        style={{ aspectRatio: '418 / 850', width: 360, maxHeight: 'calc(100% - 24px)' }}
      >
        {/* Phone frame */}
        <img
          src="/Gold.png"
          alt=""
          className="absolute inset-0 w-full h-full z-10 pointer-events-none select-none"
          draggable={false}
        />

        {/* Screen content */}
        <div
          className="absolute bg-white overflow-hidden flex flex-col"
          style={{ top: '3.2%', left: '5.6%', right: '5.6%', bottom: '3.2%', borderRadius: '8.5% / 4.2%' }}
        >
          {/* iOS-style push notification overlay */}
          {notification && (
            <div
              className="absolute left-2 right-2 z-20 animate-in slide-in-from-top duration-300"
              style={{ top: '4.5%' }}
            >
              <div
                className="bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-gray-200/60 px-3 py-2.5 flex items-start gap-2.5"
                onClick={() => setNotification(null)}
              >
                <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Bell className="w-3.5 h-3.5 text-white" fill="white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-bold text-gray-900 truncate">{notification.title}</p>
                    <span className="text-[8px] text-gray-400 flex-shrink-0 ml-1">now</span>
                  </div>
                  <p className="text-[9px] text-gray-600 leading-snug mt-0.5 line-clamp-2">{notification.body}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto overflow-x-hidden" style={{ scrollbarWidth: 'none' }}>
            {/* Status bar spacer */}
            <div className="h-10" />

            {/* Journey header */}
            <div className="px-4 pb-3">
              <div className="flex items-center gap-1.5 mb-1">
                <div className="w-4 h-4 rounded bg-blue-600 flex items-center justify-center">
                  <ChevronRight className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </div>
                <span className="text-[9px] font-bold text-blue-600 uppercase tracking-wider">My Journey</span>
              </div>
              <h2 className="text-[13px] font-bold text-gray-900 leading-tight">{journey.name}</h2>
              {journey.description && (
                <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{journey.description}</p>
              )}
            </div>

            {visiblePhases.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Circle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-[11px] text-gray-400">No phases available.</p>
              </div>
            ) : (
              <>
                {/* Overall progress (shows all phases from the journey) */}
                <div className="px-4 mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-gray-500">Journey Progress</span>
                    <span className="text-[10px] font-medium text-gray-700">
                      {completedCount}/{visiblePhases.length} phases
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(
                          (completedCount / visiblePhases.length) * 100,
                          visiblePhases.length > 0 ? 8 : 0
                        )}%`
                      }}
                    />
                  </div>
                </div>

                {/* Phase list */}
                <div className="px-4 space-y-3 pb-6">
                  {visiblePhases.map((phase, idx) => {
                    const status = getPhaseStatus(phase)
                    const visibleCards = getEndUserCards(phase)
                    const completedInPhase = visibleCards.filter(c => completedCardIds.has(c.id)).length

                    return (
                      <div key={phase.id} className="relative">
                        {/* Timeline connector */}
                        {idx < visiblePhases.length - 1 && (
                          <div
                            className={`absolute left-[11px] top-6 w-0.5 ${
                              status === 'completed' ? 'bg-green-300' : 'bg-gray-200'
                            }`}
                            style={{ height: 'calc(100% + 4px)' }}
                          />
                        )}

                        {/* Phase header */}
                        <div className="flex items-start gap-2.5 mb-2">
                          <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center border-2 bg-white ${
                            status === 'completed' ? 'border-green-500'
                              : status === 'active' ? 'border-blue-500'
                              : status === 'upcoming' ? 'border-gray-300'
                              : 'border-gray-200'
                          }`}>
                            {status === 'completed' ? (
                              <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                            ) : status === 'active' ? (
                              <Clock className="w-3.5 h-3.5 text-blue-500" />
                            ) : status === 'locked' ? (
                              <Lock className="w-2.5 h-2.5 text-gray-300" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-gray-300" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-0.5">
                            <div className="flex items-center gap-1.5">
                              <h4 className={`text-[11px] font-semibold truncate ${
                                status === 'locked' ? 'text-gray-400'
                                  : status === 'upcoming' ? 'text-gray-500'
                                  : 'text-gray-900'
                              }`}>{phase.name}</h4>
                              <span className={`text-[8px] px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                                status === 'completed' ? 'bg-green-100 text-green-700'
                                  : status === 'active' ? 'bg-blue-100 text-blue-700'
                                  : status === 'upcoming' ? 'bg-gray-100 text-gray-500'
                                  : 'bg-gray-100 text-gray-400'
                              }`}>
                                {status === 'completed' ? 'Done'
                                  : status === 'active' ? 'Active'
                                  : status === 'upcoming' ? 'Upcoming'
                                  : 'Locked'}
                              </span>
                            </div>
                            <p className={`text-[9px] mt-0.5 ${
                              status === 'locked' ? 'text-gray-300'
                                : status === 'upcoming' ? 'text-gray-400'
                                : 'text-gray-400'
                            }`}>
                              {status === 'completed'
                                ? `${visibleCards.length}/${visibleCards.length} completed`
                                : status === 'active'
                                ? `${completedInPhase}/${visibleCards.length} completed`
                                : `${visibleCards.length} ${visibleCards.length === 1 ? 'card' : 'cards'}`
                              }
                            </p>
                          </div>
                        </div>

                        {/* Cards */}
                        {visibleCards.length > 0 && (
                          <div className="ml-8 space-y-1.5">
                            {visibleCards.map((card, cardIdx) => (
                              <PortalCard
                                key={card.id}
                                card={card}
                                index={cardIdx}
                                phaseStatus={status}
                                isCompleted={completedCardIds.has(card.id)}
                                onComplete={() => completeCard(card.id)}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Label below phone */}
      <div className="mt-3 text-center flex-shrink-0">
        <div className="flex items-center gap-1.5 justify-center">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[10px] font-medium text-gray-500">Live End-User View</span>
        </div>
      </div>
    </div>
  )
}

/** Individual card in the portal with completion interaction. */
function PortalCard({
  card,
  index,
  phaseStatus,
  isCompleted,
  onComplete,
}: {
  card: AgentCardItem
  index: number
  phaseStatus: 'completed' | 'active' | 'upcoming' | 'locked'
  isCompleted: boolean
  onComplete: () => void
}) {
  const canInteract = phaseStatus === 'active' && !isCompleted
  const isLocked = phaseStatus === 'locked' || phaseStatus === 'upcoming'

  return (
    <div
      className={`rounded-md px-2.5 py-2 border transition-all ${
        isCompleted
          ? 'bg-green-50/50 border-green-200'
          : canInteract
          ? 'bg-blue-50 border-blue-200 cursor-pointer hover:bg-blue-100/80 hover:border-blue-300'
          : isLocked
          ? 'bg-gray-50/50 border-gray-100 opacity-50'
          : 'bg-gray-50 border-gray-200'
      }`}
      onClick={canInteract ? onComplete : undefined}
      role={canInteract ? 'button' : undefined}
      tabIndex={canInteract ? 0 : undefined}
      onKeyDown={canInteract ? (e) => { if (e.key === 'Enter' || e.key === ' ') onComplete() } : undefined}
    >
      <div className="flex items-start gap-2">
        {/* Status indicator */}
        <div className={`flex-shrink-0 w-4 h-4 rounded-full mt-0.5 flex items-center justify-center transition-colors ${
          isCompleted
            ? 'bg-green-500'
            : canInteract
            ? 'bg-blue-500'
            : isLocked
            ? 'bg-gray-200'
            : 'bg-gray-300'
        }`}>
          {isCompleted ? (
            <CheckCircle className="w-3 h-3 text-white" />
          ) : isLocked ? (
            <Lock className="w-2 h-2 text-gray-400" />
          ) : (
            <span className="text-[7px] text-white font-bold">{index + 1}</span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className={`text-[10px] font-medium truncate ${
            isCompleted ? 'text-green-700 line-through' : isLocked ? 'text-gray-400' : 'text-gray-800'
          }`}>{card.title}</p>
          {card.description && (
            <p className={`text-[9px] mt-0.5 line-clamp-1 ${
              isLocked ? 'text-gray-300' : 'text-gray-400'
            }`}>{card.description}</p>
          )}

          {/* Tap to complete hint for active cards */}
          {canInteract && (
            <p className="text-[8px] text-blue-500 mt-1 font-medium">Tap to complete</p>
          )}

          {/* Completed label */}
          {isCompleted && (
            <p className="text-[8px] text-green-600 mt-0.5 font-medium">Completed</p>
          )}
        </div>
      </div>
    </div>
  )
}
