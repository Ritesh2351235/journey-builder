import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import type { Journey } from '@/types/journey'
import { api } from '@/lib/api'

// The agent works with CardItem (JSX-based cards) for rich rendering
export interface AgentCardItem {
  id: string
  type: string // card type identifier for the portal to know what kind
  title: string
  description?: string
  meta?: Record<string, unknown> // extra data (details, assignee, etc.)
}

export interface AgentPhase {
  id: string
  name: string
  cards: AgentCardItem[]
}

export interface AgentJourney {
  id: string
  name: string
  description: string
  phases: AgentPhase[]
  sourceJourneyId?: string // links back to the admin-published journey
}

// Represents a ticket with a journey applied by an agent
export interface TicketJourney {
  ticketId: string
  instanceId?: string // DB instance ID (set after API call)
  journey: AgentJourney
  currentPhaseIndex: number
  removedCardIds: Set<string>
  removedPhaseIds: Set<string>
  activatedPhaseIds: Set<string>
  completedCardIds: Set<string>
  // Cards the agent added (keyed by phase id)
  addedCards: Map<string, AgentCardItem[]>
}

interface JourneyContextValue {
  // Published journeys from admin builder
  publishedJourneys: Journey[]
  publishJourney: (journey: Journey) => void

  // Active ticket journey (what agent has applied)
  activeTicket: TicketJourney | null
  applyJourneyToTicket: (ticketId: string, journey: AgentJourney) => void
  clearTicketJourney: () => void
  loadTicketInstance: (ticketId: string) => Promise<void>

  // Agent actions that update the ticket journey (reflected in portal)
  activatePhase: (phaseId: string) => void
  removePhase: (phaseId: string) => void
  removeCard: (cardId: string) => void
  addCardToPhase: (phaseId: string, card: AgentCardItem) => void
  setCurrentPhaseIndex: (index: number) => void
  reorderCards: (phaseId: string, cards: AgentCardItem[]) => void

  // End-user actions
  completeCard: (cardId: string) => void
}

const JourneyContext = createContext<JourneyContextValue | null>(null)

export function useJourneyContext() {
  const ctx = useContext(JourneyContext)
  if (!ctx) throw new Error('useJourneyContext must be used within JourneyProvider')
  return ctx
}

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [publishedJourneys, setPublishedJourneys] = useState<Journey[]>([])
  const [activeTicket, setActiveTicket] = useState<TicketJourney | null>(null)

  // Load published journeys from API on mount
  useEffect(() => {
    api.listPublishedJourneys()
      .then(journeys => setPublishedJourneys(journeys))
      .catch(err => {
        console.warn('Failed to load published journeys from API:', err.message)
      })
  }, [])

  const publishJourney = useCallback((journey: Journey) => {
    setPublishedJourneys(prev => {
      const existing = prev.findIndex(j => j.id === journey.id)
      if (existing >= 0) {
        const updated = [...prev]
        updated[existing] = { ...journey, status: 'published' }
        return updated
      }
      return [...prev, { ...journey, status: 'published' }]
    })
  }, [])

  const applyJourneyToTicket = useCallback((ticketId: string, journey: AgentJourney) => {
    // Update local state immediately (optimistic)
    setActiveTicket({
      ticketId,
      journey,
      currentPhaseIndex: 0,
      removedCardIds: new Set(),
      removedPhaseIds: new Set(),
      activatedPhaseIds: journey.phases.length > 0 ? new Set([journey.phases[0].id]) : new Set(),
      completedCardIds: new Set(),
      addedCards: new Map(),
    })

    // Persist via API (fire-and-forget)
    if (journey.sourceJourneyId) {
      api.applyJourneyToTicket(journey.sourceJourneyId, ticketId)
        .then(instance => {
          // Update with DB instance ID
          setActiveTicket(prev => prev ? { ...prev, instanceId: instance.id } : prev)
        })
        .catch(err => console.warn('Failed to persist journey application:', err.message))
    }
  }, [])

  const clearTicketJourney = useCallback(() => {
    const instanceId = activeTicket?.instanceId
    setActiveTicket(null)

    // Persist cancellation via API
    if (instanceId) {
      api.cancelInstance(instanceId)
        .catch(err => console.warn('Failed to cancel instance:', err.message))
    }
  }, [activeTicket?.instanceId])

  /**
   * Load an existing journey instance for a ticket from the API.
   * Used when the agent sidebar opens on a ticket that already has a journey.
   */
  const loadTicketInstance = useCallback(async (ticketId: string) => {
    try {
      const data = await api.getTicketInstance(ticketId)
      if (!data || !data.journey) return

      const progress = data.progress || {}

      // Convert the DB journey + instance back to local state
      const agentJourney: AgentJourney = {
        id: `agent-${data.journey.id}`,
        name: data.journey.name,
        description: data.journey.description || '',
        sourceJourneyId: data.journey.id,
        phases: (data.journey.phases || []).map((phase: any) => ({
          id: phase.id,
          name: phase.name,
          cards: [
            // Original cards
            ...(phase.cards || []).map((card: any) => ({
              id: card.id,
              type: card.type,
              title: card.title,
              description: card.description || '',
              meta: {
                ...(card.assignedTo ? { assignedTo: card.assignedTo } : {}),
                ...(card.formId ? { formId: card.formId } : {}),
                ...(card.formName ? { formName: card.formName } : {}),
                ...(card.formFields ? { formFields: card.formFields } : {}),
              },
            })),
            // Agent-added cards for this phase
            ...((progress.addedCards || {})[phase.id] || []),
          ],
        })),
      }

      // Determine current phase index from activatedPhaseIds
      const activatedIds = progress.activatedPhaseIds || []
      let currentPhaseIndex = 0
      if (activatedIds.length > 0) {
        const lastActivated = activatedIds[activatedIds.length - 1]
        const idx = agentJourney.phases.findIndex(p => p.id === lastActivated)
        if (idx >= 0) currentPhaseIndex = idx
      }

      setActiveTicket({
        ticketId,
        instanceId: data.id,
        journey: agentJourney,
        currentPhaseIndex,
        removedCardIds: new Set(progress.removedCardIds || []),
        removedPhaseIds: new Set(progress.removedPhaseIds || []),
        activatedPhaseIds: new Set(activatedIds),
        completedCardIds: new Set(
          Object.entries(progress.cardStates || {})
            .filter(([, state]: [string, any]) => state.status === 'completed')
            .map(([id]: [string, any]) => id)
        ),
        addedCards: new Map(
          Object.entries(progress.addedCards || {}).map(([phaseId, cards]) => [phaseId, cards as AgentCardItem[]])
        ),
      })
    } catch (err: any) {
      console.warn('Failed to load ticket instance:', err.message)
    }
  }, [])

  const activatePhase = useCallback((phaseId: string) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      const newActivated = new Set(prev.activatedPhaseIds)
      newActivated.add(phaseId)

      // Persist via API
      if (prev.instanceId) {
        api.activatePhase(prev.instanceId, phaseId)
          .catch(err => console.warn('Failed to persist phase activation:', err.message))
      }

      return { ...prev, activatedPhaseIds: newActivated }
    })
  }, [])

  const removePhase = useCallback((phaseId: string) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      const newRemoved = new Set(prev.removedPhaseIds)
      newRemoved.add(phaseId)

      // Persist via API
      if (prev.instanceId) {
        api.removePhase(prev.instanceId, phaseId)
          .catch(err => console.warn('Failed to persist phase removal:', err.message))
      }

      return { ...prev, removedPhaseIds: newRemoved }
    })
  }, [])

  const removeCard = useCallback((cardId: string) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      const newRemoved = new Set(prev.removedCardIds)
      newRemoved.add(cardId)

      // Persist via API
      if (prev.instanceId) {
        api.removeCard(prev.instanceId, cardId)
          .catch(err => console.warn('Failed to persist card removal:', err.message))
      }

      return { ...prev, removedCardIds: newRemoved }
    })
  }, [])

  const addCardToPhase = useCallback((phaseId: string, card: AgentCardItem) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      const newAdded = new Map(prev.addedCards)
      const existing = newAdded.get(phaseId) || []
      newAdded.set(phaseId, [...existing, card])
      // Also add to the journey's phase cards so portal sees it
      const newJourney = {
        ...prev.journey,
        phases: prev.journey.phases.map(p =>
          p.id === phaseId ? { ...p, cards: [...p.cards, card] } : p
        ),
      }

      // Persist via API
      if (prev.instanceId) {
        api.addCard(prev.instanceId, phaseId, card)
          .catch(err => console.warn('Failed to persist card addition:', err.message))
      }

      return { ...prev, addedCards: newAdded, journey: newJourney }
    })
  }, [])

  const setCurrentPhaseIndex = useCallback((index: number) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      return { ...prev, currentPhaseIndex: index }
    })
  }, [])

  const completeCard = useCallback((cardId: string) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      const newCompleted = new Set(prev.completedCardIds)
      newCompleted.add(cardId)
      return { ...prev, completedCardIds: newCompleted }
    })
  }, [])

  const reorderCards = useCallback((phaseId: string, cards: AgentCardItem[]) => {
    setActiveTicket(prev => {
      if (!prev) return prev
      const newJourney = {
        ...prev.journey,
        phases: prev.journey.phases.map(p =>
          p.id === phaseId ? { ...p, cards } : p
        ),
      }
      return { ...prev, journey: newJourney }
    })
  }, [])

  return (
    <JourneyContext.Provider value={{
      publishedJourneys,
      publishJourney,
      activeTicket,
      applyJourneyToTicket,
      clearTicketJourney,
      loadTicketInstance,
      activatePhase,
      removePhase,
      removeCard,
      addCardToPhase,
      setCurrentPhaseIndex,
      reorderCards,
      completeCard,
    }}>
      {children}
    </JourneyContext.Provider>
  )
}
