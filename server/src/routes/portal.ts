import { Router, Request, Response } from 'express'
import prisma from '../prisma'
import { dbJourneyToFrontend, dbInstanceToFrontend, serialize } from '../mappers'

const router = Router()

const journeyInclude = {
  settings: true,
  phases: {
    orderBy: { sequence: 'asc' as const },
    include: {
      cards: {
        orderBy: { sequence: 'asc' as const },
      },
    },
  },
}

// GET /api/portal/:journeyId - Get published journey definition
router.get('/:journeyId', async (req: Request, res: Response) => {
  try {
    const journeyId = BigInt(req.params.journeyId as string)
    const journey = await prisma.journeyDefinition.findUnique({
      where: { id: journeyId },
      include: journeyInclude,
    })

    if (!journey || journey.deletedAt) {
      res.status(404).json({ error: 'Journey not found' })
      return
    }

    if (journey.status !== 1) {
      res.status(403).json({ error: 'Journey is not published' })
      return
    }

    res.json(dbJourneyToFrontend(journey))
  } catch (err) {
    console.error('Error getting portal journey:', err)
    res.status(500).json({ error: 'Failed to get journey' })
  }
})

// POST /api/portal/:journeyId/start - Create or resume instance
router.post('/:journeyId/start', async (req: Request, res: Response) => {
  try {
    const journeyId = BigInt(req.params.journeyId as string)
    const { sessionId, ticketId, endUserId, installationId } = req.body

    // Try to resume existing session
    if (sessionId) {
      try {
        const existing = await prisma.journeyInstance.findUnique({
          where: { id: BigInt(sessionId) },
        })
        if (existing && existing.journeyDefinitionId === journeyId && existing.status === 0) {
          res.json(dbInstanceToFrontend(existing))
          return
        }
      } catch {
        // Invalid sessionId, create new
      }
    }

    // Check for existing instance for this ticket
    if (ticketId) {
      const existingForTicket = await prisma.journeyInstance.findFirst({
        where: {
          journeyDefinitionId: journeyId,
          ticketId: BigInt(ticketId),
          status: 0,
        },
      })
      if (existingForTicket) {
        res.json(dbInstanceToFrontend(existingForTicket))
        return
      }
    }

    // Get journey with phases
    const journey = await prisma.journeyDefinition.findUnique({
      where: { id: journeyId },
      include: journeyInclude,
    })

    if (!journey || journey.status !== 1) {
      res.status(404).json({ error: 'Published journey not found' })
      return
    }

    const firstPhaseId = journey.phases[0]?.id || null
    const initialProgress = buildInitialProgress(journey)

    const instance = await prisma.journeyInstance.create({
      data: {
        installationId: installationId ? BigInt(installationId) : journey.installationId,
        journeyDefinitionId: journeyId,
        ticketId: ticketId ? BigInt(ticketId) : null,
        endUserId: endUserId || null,
        status: 0,
        currentPhaseId: firstPhaseId,
        progress: initialProgress,
        startedAt: new Date(),
      },
    })

    res.status(201).json(dbInstanceToFrontend(instance))
  } catch (err) {
    console.error('Error starting instance:', err)
    res.status(500).json({ error: 'Failed to start journey instance' })
  }
})

// GET /api/portal/ticket/:ticketId - Get journey + instance for a ticket (end-user portal)
router.get('/ticket/:ticketId', async (req: Request, res: Response) => {
  try {
    const ticketId = BigInt(req.params.ticketId as string)

    const instance = await prisma.journeyInstance.findFirst({
      where: { ticketId, status: 0 },
      include: {
        journey: { include: journeyInclude },
      },
    })

    if (!instance) {
      res.json(null)
      return
    }

    // Apply agent modifications to the journey definition
    const journey = dbJourneyToFrontend(instance.journey)
    const progress = (instance.progress as any) || {}
    const modifiedJourney = applyAgentModifications(journey, progress)

    res.json({
      ...dbInstanceToFrontend(instance),
      journey: modifiedJourney,
    })
  } catch (err) {
    console.error('Error getting portal ticket journey:', err)
    res.status(500).json({ error: 'Failed to get ticket journey' })
  }
})

// GET /api/portal/instance/:instanceId
router.get('/instance/:instanceId', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.instanceId as string)
    const instance = await prisma.journeyInstance.findUnique({
      where: { id: instanceId },
      include: { submissions: true },
    })

    if (!instance) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }

    res.json({
      ...dbInstanceToFrontend(instance),
      submissions: serialize(instance.submissions),
    })
  } catch (err) {
    console.error('Error getting instance:', err)
    res.status(500).json({ error: 'Failed to get instance' })
  }
})

// POST /api/portal/instance/:instanceId/complete-card
router.post('/instance/:instanceId/complete-card', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.instanceId as string)
    const { cardId, data } = req.body

    if (!cardId) {
      res.status(400).json({ error: 'cardId is required' })
      return
    }

    const instance = await prisma.journeyInstance.findUnique({
      where: { id: instanceId },
      include: {
        journey: { include: journeyInclude },
      },
    })

    if (!instance || instance.status !== 0) {
      res.status(404).json({ error: 'Active instance not found' })
      return
    }

    // Check if this is a DB-defined card (vs agent-added card)
    const isDbCard = instance.journey.phases.some(p =>
      p.cards.some(c => c.id.toString() === cardId.toString())
    )

    // Create submission only for DB-defined cards (agent-added cards have no DB entry)
    if (isDbCard) {
      await prisma.journeySubmission.create({
        data: {
          journeyInstanceId: instanceId,
          journeyCardDefinitionId: BigInt(cardId),
          submittedData: data ?? {},
          submittedAt: new Date(),
        },
      })
    }

    // Update progress - account for agent modifications
    const progress = (instance.progress as any) || { cardStates: {}, phaseStates: {} }
    const removedPhaseIds = new Set(progress.removedPhaseIds || [])
    const removedCardIds = new Set(progress.removedCardIds || [])
    const addedCardsMap = progress.addedCards || {}

    const cardStates = { ...progress.cardStates }
    const phaseStates = { ...progress.phaseStates }

    cardStates[cardId.toString()] = {
      status: 'completed',
      data: data ?? null,
      completedAt: new Date().toISOString(),
    }

    const journey = instance.journey
    let currentPhaseId = instance.currentPhaseId
    let instanceStatus = 0
    let completedAt: Date | null = null

    // Build effective phases (excluding removed, including added cards)
    const sortedPhases = journey.phases
      .sort((a, b) => a.sequence - b.sequence)
      .filter(p => !removedPhaseIds.has(p.id.toString()))

    // Find which phase this card belongs to (check both DB cards and added cards)
    let cardPhaseId: string | null = null
    for (const phase of sortedPhases) {
      const dbCards = phase.cards.filter(c => !removedCardIds.has(c.id.toString()))
      const added = addedCardsMap[phase.id.toString()] || []
      const allCards = [...dbCards.map(c => c.id.toString()), ...added.map((c: any) => c.id)]
      if (allCards.includes(cardId.toString())) {
        cardPhaseId = phase.id.toString()
        break
      }
    }

    if (cardPhaseId) {
      const cardPhase = sortedPhases.find(p => p.id.toString() === cardPhaseId)!
      // Build effective visible cards for this phase
      const dbCards = cardPhase.cards
        .sort((a, b) => a.sequence - b.sequence)
        .filter(c => !removedCardIds.has(c.id.toString()))
        .filter(c => {
          const vis = c.visibility as any
          return !vis || !vis.visibleTo || vis.visibleTo.includes('end-user')
        })
      const addedCards = (addedCardsMap[cardPhaseId] || []).filter((c: any) => {
        const vis = c.visibility
        return !vis || !vis.visibleTo || vis.visibleTo.includes('end-user')
      })
      const visibleCardIds = [
        ...dbCards.map(c => c.id.toString()),
        ...addedCards.map((c: any) => c.id),
      ]

      // Activate next incomplete card
      let nextCardActivated = false
      for (const cId of visibleCardIds) {
        if (!cardStates[cId] || cardStates[cId].status !== 'completed') {
          if (!nextCardActivated) {
            cardStates[cId] = { ...cardStates[cId], status: 'active' }
            nextCardActivated = true
          }
        }
      }

      const allPhaseCompleted = visibleCardIds.every(cId =>
        cardStates[cId]?.status === 'completed'
      )
      const completedCount = visibleCardIds.filter(cId =>
        cardStates[cId]?.status === 'completed'
      ).length

      if (allPhaseCompleted) {
        phaseStates[cardPhaseId] = { status: 'completed', progress: 100 }

        const phaseIndex = sortedPhases.findIndex(p => p.id.toString() === cardPhaseId)
        if (phaseIndex < sortedPhases.length - 1) {
          const nextPhase = sortedPhases[phaseIndex + 1]
          currentPhaseId = nextPhase.id
          phaseStates[nextPhase.id.toString()] = { status: 'active', progress: 0 }

          const nextDbCards = nextPhase.cards
            .sort((a, b) => a.sequence - b.sequence)
            .filter(c => !removedCardIds.has(c.id.toString()))
            .filter(c => {
              const vis = c.visibility as any
              return !vis || !vis.visibleTo || vis.visibleTo.includes('end-user')
            })
          const nextAddedCards = (addedCardsMap[nextPhase.id.toString()] || []).filter((c: any) => {
            const vis = c.visibility
            return !vis || !vis.visibleTo || vis.visibleTo.includes('end-user')
          })
          const nextCardIds = [
            ...nextDbCards.map(c => c.id.toString()),
            ...nextAddedCards.map((c: any) => c.id),
          ]
          if (nextCardIds.length > 0) {
            cardStates[nextCardIds[0]] = {
              status: 'active', data: null, completedAt: null,
            }
          }
        } else {
          instanceStatus = 1
          completedAt = new Date()
        }
      } else {
        phaseStates[cardPhaseId] = {
          status: 'active',
          progress: Math.round((completedCount / visibleCardIds.length) * 100),
        }
      }
    }

    // Preserve agent modification fields in progress
    const updatedProgress = {
      cardStates,
      phaseStates,
      removedCardIds: progress.removedCardIds || [],
      removedPhaseIds: progress.removedPhaseIds || [],
      addedCards: progress.addedCards || {},
      activatedPhaseIds: progress.activatedPhaseIds || [],
    }

    const updatedInstance = await prisma.journeyInstance.update({
      where: { id: instanceId },
      data: {
        currentPhaseId,
        progress: updatedProgress,
        status: instanceStatus,
        completedAt,
      },
    })

    res.json(dbInstanceToFrontend(updatedInstance))
  } catch (err) {
    console.error('Error completing card:', err)
    res.status(500).json({ error: 'Failed to complete card' })
  }
})

// Apply agent modifications (removed phases/cards, added cards) to journey definition
function applyAgentModifications(journey: any, progress: any) {
  const removedPhaseIds = new Set(progress.removedPhaseIds || [])
  const removedCardIds = new Set(progress.removedCardIds || [])
  const addedCards = progress.addedCards || {}

  return {
    ...journey,
    phases: journey.phases
      .filter((phase: any) => !removedPhaseIds.has(phase.id))
      .map((phase: any) => ({
        ...phase,
        cards: [
          ...phase.cards.filter((card: any) => !removedCardIds.has(card.id)),
          ...(addedCards[phase.id] || []),
        ],
      })),
  }
}

function buildInitialProgress(journey: any) {
  const cardStates: Record<string, any> = {}
  const phaseStates: Record<string, any> = {}

  const sortedPhases = journey.phases.sort((a: any, b: any) => a.sequence - b.sequence)
  const visiblePhases = sortedPhases.filter((p: any) => {
    const vis = p.visibility as any
    return !vis || !vis.visibleTo || vis.visibleTo.includes('end-user')
  })

  visiblePhases.forEach((phase: any, phaseIndex: number) => {
    phaseStates[phase.id.toString()] = {
      status: phaseIndex === 0 ? 'active' : 'pending',
      progress: 0,
    }

    const visibleCards = phase.cards
      .sort((a: any, b: any) => a.sequence - b.sequence)
      .filter((c: any) => {
        const vis = c.visibility as any
        return !vis || !vis.visibleTo || vis.visibleTo.includes('end-user')
      })

    visibleCards.forEach((card: any, cardIndex: number) => {
      cardStates[card.id.toString()] = {
        status: phaseIndex === 0 && cardIndex === 0 ? 'active' : 'pending',
        data: null,
        completedAt: null,
      }
    })
  })

  return { cardStates, phaseStates }
}

export default router
