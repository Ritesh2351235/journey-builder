import { Router, Request, Response } from 'express'
import prisma from '../prisma'
import {
  dbJourneyToFrontend,
  frontendToDbJourney,
  frontendToDbPhase,
  frontendToDbCard,
} from '../mappers'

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

/**
 * Get installationId from request.
 * In production, this comes from ZAF JWT middleware (req.installationId).
 * In development, we use a default or query param.
 */
function getInstallationId(req: Request): bigint {
  // ZAF auth middleware sets this
  const fromAuth = (req as any).installationId
  if (fromAuth) return BigInt(fromAuth)

  // Dev fallback: query param or header
  const fromHeader = req.headers['x-installation-id']
  if (fromHeader) return BigInt(fromHeader as string)

  // Default dev installation
  return BigInt(1)
}

// GET /api/journeys - List all journeys for this installation
router.get('/', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const journeys = await prisma.journeyDefinition.findMany({
      where: { installationId, deletedAt: null },
      include: journeyInclude,
      orderBy: { updatedAt: 'desc' },
    })

    const result = journeys.map(j => {
      const mapped = dbJourneyToFrontend(j)
      return {
        ...mapped,
        phaseCount: j.phases.length,
        cardCount: j.phases.reduce((sum, p) => sum + p.cards.length, 0),
      }
    })

    res.json(result)
  } catch (err) {
    console.error('Error listing journeys:', err)
    res.status(500).json({ error: 'Failed to list journeys' })
  }
})

// POST /api/journeys - Create a journey
router.post('/', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const body = req.body
    const dbData = frontendToDbJourney(body, installationId)

    // Deduplicate name within installation
    let name = dbData.name
    const existing = await prisma.journeyDefinition.findFirst({
      where: { installationId, name, deletedAt: null },
    })
    if (existing) {
      const count = await prisma.journeyDefinition.count({
        where: { installationId, name: { startsWith: name }, deletedAt: null },
      })
      name = `${name} (${count})`
    }

    const journey = await prisma.$transaction(async (tx) => {
      const journeyDef = await tx.journeyDefinition.create({
        data: { ...dbData, name },
      })

      await tx.journeySettings.create({
        data: {
          journeyDefinitionId: journeyDef.id,
          branding: { mode: body.mode || 'single' },
        },
      })

      for (const phase of (body.phases || [])) {
        const phaseData = frontendToDbPhase(phase, journeyDef.id)
        const createdPhase = await tx.journeyPhaseDefinition.create({
          data: phaseData,
        })

        for (let i = 0; i < (phase.cards || []).length; i++) {
          const cardData = frontendToDbCard(phase.cards[i], createdPhase.id, i)
          await tx.journeyCardDefinition.create({ data: cardData })
        }
      }

      return tx.journeyDefinition.findUnique({
        where: { id: journeyDef.id },
        include: journeyInclude,
      })
    })

    if (!journey) {
      res.status(500).json({ error: 'Failed to create journey' })
      return
    }

    res.status(201).json(dbJourneyToFrontend(journey))
  } catch (err: any) {
    console.error('Error creating journey:', err)
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'A journey with this name already exists' })
      return
    }
    res.status(500).json({ error: 'Failed to create journey' })
  }
})

// GET /api/journeys/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const id = BigInt(req.params.id as string)
    const journey = await prisma.journeyDefinition.findUnique({
      where: { id },
      include: journeyInclude,
    })

    if (!journey || journey.deletedAt || journey.installationId !== installationId) {
      res.status(404).json({ error: 'Journey not found' })
      return
    }

    res.json(dbJourneyToFrontend(journey))
  } catch (err) {
    console.error('Error getting journey:', err)
    res.status(500).json({ error: 'Failed to get journey' })
  }
})

// PUT /api/journeys/:id - Full save
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const id = BigInt(req.params.id as string)
    const body = req.body

    // Verify ownership
    const existing = await prisma.journeyDefinition.findUnique({ where: { id } })
    if (!existing || existing.installationId !== installationId) {
      res.status(404).json({ error: 'Journey not found' })
      return
    }

    const journey = await prisma.$transaction(async (tx) => {
      await tx.journeyDefinition.update({
        where: { id },
        data: {
          name: body.name,
          description: body.description || null,
          status: body.status === 'published' ? 1 : body.status === 'archived' ? 2 : 0,
        },
      })

      await tx.journeySettings.upsert({
        where: { journeyDefinitionId: id },
        update: { branding: { mode: body.mode || 'single' } },
        create: {
          journeyDefinitionId: id,
          branding: { mode: body.mode || 'single' },
        },
      })

      // Get existing phases
      const existingPhases = await tx.journeyPhaseDefinition.findMany({
        where: { journeyDefinitionId: id },
        include: { cards: true },
      })
      const existingPhaseIds = new Set(existingPhases.map(p => p.id.toString()))

      const incomingPhaseIds = new Set<string>()
      for (const phase of (body.phases || [])) {
        if (phase.id && !isNaN(Number(phase.id))) {
          incomingPhaseIds.add(phase.id.toString())
        }
      }

      // Delete removed phases (cascade deletes cards)
      for (const existingId of existingPhaseIds) {
        if (!incomingPhaseIds.has(existingId)) {
          await tx.journeyPhaseDefinition.delete({ where: { id: BigInt(existingId) } })
        }
      }

      // Upsert phases and cards
      for (const phase of (body.phases || [])) {
        const isExistingPhase = phase.id && !isNaN(Number(phase.id)) && existingPhaseIds.has(phase.id.toString())
        let phaseId: bigint

        if (isExistingPhase) {
          const phaseData = frontendToDbPhase(phase, id)
          await tx.journeyPhaseDefinition.update({
            where: { id: BigInt(phase.id) },
            data: {
              name: phaseData.name,
              description: phaseData.description,
              phaseType: phaseData.phaseType,
              colorPreset: phaseData.colorPreset,
              iconPreset: phaseData.iconPreset,
              sequence: phaseData.sequence,
              visibility: phaseData.visibility,
            },
          })
          phaseId = BigInt(phase.id)
        } else {
          const phaseData = frontendToDbPhase(phase, id)
          const created = await tx.journeyPhaseDefinition.create({ data: phaseData })
          phaseId = created.id
        }

        // Handle cards
        const existingCards = isExistingPhase
          ? existingPhases.find(p => p.id.toString() === phase.id.toString())?.cards || []
          : []
        const existingCardIds = new Set(existingCards.map(c => c.id.toString()))
        const incomingCardIds = new Set<string>()

        for (const card of (phase.cards || [])) {
          if (card.id && !isNaN(Number(card.id))) {
            incomingCardIds.add(card.id.toString())
          }
        }

        // Delete removed cards
        for (const existingCardId of existingCardIds) {
          if (!incomingCardIds.has(existingCardId)) {
            await tx.journeyCardDefinition.delete({ where: { id: BigInt(existingCardId) } })
          }
        }

        // Upsert cards
        for (let i = 0; i < (phase.cards || []).length; i++) {
          const card = phase.cards[i]
          const isExistingCard = card.id && !isNaN(Number(card.id)) && existingCardIds.has(card.id.toString())

          if (isExistingCard) {
            const cardData = frontendToDbCard(card, phaseId, i)
            await tx.journeyCardDefinition.update({
              where: { id: BigInt(card.id) },
              data: {
                cardType: cardData.cardType,
                title: cardData.title,
                description: cardData.description,
                sequence: cardData.sequence,
                assignedToRole: cardData.assignedToRole,
                visibility: cardData.visibility,
                formId: cardData.formId,
                formName: cardData.formName,
                formFields: cardData.formFields,
              },
            })
          } else {
            const cardData = frontendToDbCard(card, phaseId, i)
            await tx.journeyCardDefinition.create({ data: cardData })
          }
        }
      }

      return tx.journeyDefinition.findUnique({
        where: { id },
        include: journeyInclude,
      })
    })

    if (!journey) {
      res.status(404).json({ error: 'Journey not found' })
      return
    }

    res.json(dbJourneyToFrontend(journey))
  } catch (err) {
    console.error('Error updating journey:', err)
    res.status(500).json({ error: 'Failed to update journey' })
  }
})

// DELETE /api/journeys/:id - Soft delete
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const id = BigInt(req.params.id as string)

    const existing = await prisma.journeyDefinition.findUnique({ where: { id } })
    if (!existing || existing.installationId !== installationId) {
      res.status(404).json({ error: 'Journey not found' })
      return
    }

    await prisma.journeyDefinition.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    res.json({ success: true })
  } catch (err) {
    console.error('Error deleting journey:', err)
    res.status(500).json({ error: 'Failed to delete journey' })
  }
})

// POST /api/journeys/:id/publish
router.post('/:id/publish', async (req: Request, res: Response) => {
  try {
    const installationId = getInstallationId(req)
    const id = BigInt(req.params.id as string)

    const existing = await prisma.journeyDefinition.findUnique({ where: { id } })
    if (!existing || existing.installationId !== installationId) {
      res.status(404).json({ error: 'Journey not found' })
      return
    }

    const journey = await prisma.journeyDefinition.update({
      where: { id },
      data: { status: 1, publishedAt: new Date() },
      include: journeyInclude,
    })

    res.json({
      ...dbJourneyToFrontend(journey),
      portalLink: `/portal/${journey.id}`,
    })
  } catch (err) {
    console.error('Error publishing journey:', err)
    res.status(500).json({ error: 'Failed to publish journey' })
  }
})

export default router
