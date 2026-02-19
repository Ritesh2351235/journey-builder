import { Router, Request, Response } from 'express'
import prisma from '../prisma'
import { dbJourneyToFrontend, dbInstanceToFrontend } from '../mappers'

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

function getInstallationId(req: Request): bigint {
  const fromAuth = (req as any).installationId
  if (fromAuth) return BigInt(fromAuth)
  const fromHeader = req.headers['x-installation-id']
  if (fromHeader) return BigInt(fromHeader as string)
  return BigInt(1)
}

// GET /api/agent/journeys - List published journeys for this installation
router.get('/journeys', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const journeys = await prisma.journeyDefinition.findMany({
      where: { installationId, status: 1, deletedAt: null },
      include: journeyInclude,
      orderBy: { updatedAt: 'desc' },
    })

    res.json(journeys.map(j => dbJourneyToFrontend(j)))
  } catch (err) {
    console.error('Error listing agent journeys:', err)
    res.status(500).json({ error: 'Failed to list journeys' })
  }
})

// POST /api/agent/apply - Apply a journey to a ticket
router.post('/apply', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const { journeyId, ticketId, endUserId } = req.body

    if (!journeyId || !ticketId) {
      res.status(400).json({ error: 'journeyId and ticketId are required' })
      return
    }

    // Check for existing active instance on this ticket
    const existing = await prisma.journeyInstance.findFirst({
      where: {
        installationId,
        ticketId: BigInt(ticketId),
        status: 0,
      },
    })
    if (existing) {
      res.status(409).json({ error: 'Ticket already has an active journey', instanceId: existing.id.toString() })
      return
    }

    // Get journey definition
    const journey = await prisma.journeyDefinition.findUnique({
      where: { id: BigInt(journeyId) },
      include: journeyInclude,
    })

    if (!journey || journey.status !== 1 || journey.installationId !== installationId) {
      res.status(404).json({ error: 'Published journey not found' })
      return
    }

    const firstPhaseId = journey.phases[0]?.id || null

    // Build initial progress with first phase activated
    const activatedPhaseIds = firstPhaseId ? [firstPhaseId.toString()] : []
    const progress = {
      cardStates: {} as Record<string, any>,
      phaseStates: {} as Record<string, any>,
      activatedPhaseIds,
      removedCardIds: [] as string[],
      removedPhaseIds: [] as string[],
      addedCards: {} as Record<string, any[]>,
    }

    // Initialize phase/card states
    journey.phases.forEach((phase, phaseIndex) => {
      progress.phaseStates[phase.id.toString()] = {
        status: phaseIndex === 0 ? 'active' : 'pending',
        progress: 0,
      }
      phase.cards.forEach((card, cardIndex) => {
        progress.cardStates[card.id.toString()] = {
          status: phaseIndex === 0 && cardIndex === 0 ? 'active' : 'pending',
          data: null,
          completedAt: null,
        }
      })
    })

    const instance = await prisma.journeyInstance.create({
      data: {
        installationId,
        journeyDefinitionId: BigInt(journeyId),
        ticketId: BigInt(ticketId),
        endUserId: endUserId || null,
        status: 0,
        currentPhaseId: firstPhaseId,
        progress,
        startedAt: new Date(),
      },
    })

    res.status(201).json(dbInstanceToFrontend(instance))
  } catch (err) {
    console.error('Error applying journey:', err)
    res.status(500).json({ error: 'Failed to apply journey' })
  }
})

// GET /api/agent/ticket/:ticketId - Get active instance for a ticket
router.get('/ticket/:ticketId', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const ticketId = BigInt(req.params.ticketId as string)

    const instance = await prisma.journeyInstance.findFirst({
      where: { installationId, ticketId, status: 0 },
      include: {
        journey: { include: journeyInclude },
      },
    })

    if (!instance) {
      res.json(null)
      return
    }

    res.json({
      ...dbInstanceToFrontend(instance),
      journey: dbJourneyToFrontend(instance.journey),
    })
  } catch (err) {
    console.error('Error getting ticket journey:', err)
    res.status(500).json({ error: 'Failed to get ticket journey' })
  }
})

// POST /api/agent/instance/:id/activate-phase
router.post('/instance/:id/activate-phase', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.id as string)
    const { phaseId } = req.body

    const instance = await prisma.journeyInstance.findUnique({ where: { id: instanceId } })
    if (!instance || instance.status !== 0) {
      res.status(404).json({ error: 'Active instance not found' })
      return
    }

    const progress = instance.progress as any
    const activated = progress.activatedPhaseIds || []
    if (!activated.includes(phaseId)) {
      activated.push(phaseId)
    }
    progress.activatedPhaseIds = activated
    progress.phaseStates[phaseId] = { ...progress.phaseStates[phaseId], status: 'active' }

    const updated = await prisma.journeyInstance.update({
      where: { id: instanceId },
      data: { progress, currentPhaseId: BigInt(phaseId) },
    })

    res.json(dbInstanceToFrontend(updated))
  } catch (err) {
    console.error('Error activating phase:', err)
    res.status(500).json({ error: 'Failed to activate phase' })
  }
})

// POST /api/agent/instance/:id/remove-card
router.post('/instance/:id/remove-card', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.id as string)
    const { cardId } = req.body

    const instance = await prisma.journeyInstance.findUnique({ where: { id: instanceId } })
    if (!instance || instance.status !== 0) {
      res.status(404).json({ error: 'Active instance not found' })
      return
    }

    const progress = instance.progress as any
    const removed = progress.removedCardIds || []
    if (!removed.includes(cardId)) {
      removed.push(cardId)
    }
    progress.removedCardIds = removed

    const updated = await prisma.journeyInstance.update({
      where: { id: instanceId },
      data: { progress },
    })

    res.json(dbInstanceToFrontend(updated))
  } catch (err) {
    console.error('Error removing card:', err)
    res.status(500).json({ error: 'Failed to remove card' })
  }
})

// POST /api/agent/instance/:id/remove-phase
router.post('/instance/:id/remove-phase', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.id as string)
    const { phaseId } = req.body

    const instance = await prisma.journeyInstance.findUnique({ where: { id: instanceId } })
    if (!instance || instance.status !== 0) {
      res.status(404).json({ error: 'Active instance not found' })
      return
    }

    const progress = instance.progress as any
    const removed = progress.removedPhaseIds || []
    if (!removed.includes(phaseId)) {
      removed.push(phaseId)
    }
    progress.removedPhaseIds = removed

    const updated = await prisma.journeyInstance.update({
      where: { id: instanceId },
      data: { progress },
    })

    res.json(dbInstanceToFrontend(updated))
  } catch (err) {
    console.error('Error removing phase:', err)
    res.status(500).json({ error: 'Failed to remove phase' })
  }
})

// POST /api/agent/instance/:id/add-card
router.post('/instance/:id/add-card', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.id as string)
    const { phaseId, card } = req.body

    const instance = await prisma.journeyInstance.findUnique({ where: { id: instanceId } })
    if (!instance || instance.status !== 0) {
      res.status(404).json({ error: 'Active instance not found' })
      return
    }

    const progress = instance.progress as any
    const addedCards = progress.addedCards || {}
    if (!addedCards[phaseId]) {
      addedCards[phaseId] = []
    }
    addedCards[phaseId].push(card)
    progress.addedCards = addedCards

    const updated = await prisma.journeyInstance.update({
      where: { id: instanceId },
      data: { progress },
    })

    res.json(dbInstanceToFrontend(updated))
  } catch (err) {
    console.error('Error adding card:', err)
    res.status(500).json({ error: 'Failed to add card' })
  }
})

// DELETE /api/agent/instance/:id - Clear journey from ticket
router.delete('/instance/:id', async (req: Request, res: Response) => {
  try {
    const instanceId = BigInt(req.params.id as string)

    await prisma.journeyInstance.update({
      where: { id: instanceId },
      data: { status: 2 }, // cancelled
    })

    res.json({ success: true })
  } catch (err) {
    console.error('Error clearing journey:', err)
    res.status(500).json({ error: 'Failed to clear journey' })
  }
})

export default router
