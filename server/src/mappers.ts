// Maps between Prisma DB models (BigInt IDs) and frontend types (string IDs, nested)

// --- Status mappings ---
const statusToString: Record<number, string> = { 0: 'draft', 1: 'published', 2: 'archived' }
const statusToInt: Record<string, number> = { draft: 0, published: 1, archived: 2 }

// --- BigInt serialization helper ---
function serialize(obj: any): any {
  if (obj === null || obj === undefined) return obj
  if (typeof obj === 'bigint') return obj.toString()
  if (obj instanceof Date) return obj.toISOString()
  if (Array.isArray(obj)) return obj.map(serialize)
  if (typeof obj === 'object') {
    const result: any = {}
    for (const [key, value] of Object.entries(obj)) {
      result[key] = serialize(value)
    }
    return result
  }
  return obj
}

// --- DB → Frontend ---

interface DbJourneyWithRelations {
  id: bigint
  installationId: bigint
  name: string
  description: string | null
  status: number
  publishedAt: Date | null
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
  settings?: {
    branding: any
  } | null
  phases: Array<{
    id: bigint
    name: string
    description: string | null
    phaseType: string
    colorPreset: string | null
    iconPreset: string | null
    sequence: number
    visibility: any
    createdAt: Date
    cards: Array<{
      id: bigint
      cardType: string
      title: string
      description: string | null
      sequence: number
      assignedToRole: string | null
      visibility: any
      formId: string | null
      formName: string | null
      formFields: any
    }>
  }>
}

export function dbJourneyToFrontend(dbJourney: DbJourneyWithRelations) {
  const branding = (dbJourney.settings?.branding as any) || {}
  const mode = branding.mode || (dbJourney.phases.length <= 1 ? 'single' : 'multi')

  return {
    id: dbJourney.id.toString(),
    name: dbJourney.name,
    description: dbJourney.description || '',
    status: statusToString[dbJourney.status] || 'draft',
    createdAt: dbJourney.createdAt.toISOString(),
    updatedAt: dbJourney.updatedAt.toISOString(),
    publishedAt: dbJourney.publishedAt?.toISOString() || null,
    mode,
    phases: dbJourney.phases
      .sort((a, b) => a.sequence - b.sequence)
      .map(phase => ({
        id: phase.id.toString(),
        name: phase.name,
        description: phase.description || '',
        type: phase.phaseType || 'manual',
        color: phase.colorPreset || 'neutral',
        icon: phase.iconPreset || 'rocket',
        order: phase.sequence,
        visibility: phase.visibility || { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
        completionRules: [],
        logicRules: [],
        createdAt: phase.createdAt.toISOString(),
        cards: phase.cards
          .sort((a, b) => a.sequence - b.sequence)
          .map(card => ({
              id: card.id.toString(),
              type: card.cardType,
              title: card.title,
              description: card.description || '',
              assignedTo: card.assignedToRole || undefined,
              visibility: card.visibility || { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
              formId: card.formId || undefined,
              formName: card.formName || undefined,
              formFields: card.formFields || undefined,
          })),
      })),
  }
}

// --- Frontend → DB write data ---

interface FrontendJourney {
  id?: string
  name: string
  description: string
  status?: string
  mode?: string
  phases: Array<{
    id?: string
    name: string
    description: string
    type: string
    color: string
    icon?: string
    order: number
    visibility: any
    cards: Array<{
      id?: string
      type: string
      title: string
      description?: string
      assignedTo?: string
      visibility: any
      formId?: string
      formName?: string
      formFields?: any
    }>
  }>
}

export function frontendToDbJourney(journey: FrontendJourney, installationId: bigint) {
  return {
    installationId,
    name: journey.name,
    description: journey.description || null,
    status: statusToInt[journey.status || 'draft'] ?? 0,
  }
}

export function frontendToDbPhase(phase: FrontendJourney['phases'][0], journeyDefId: bigint) {
  return {
    journeyDefinitionId: journeyDefId,
    name: phase.name,
    description: phase.description || null,
    phaseType: phase.type || 'manual',
    colorPreset: phase.color || 'neutral',
    iconPreset: phase.icon || 'rocket',
    sequence: phase.order,
    visibility: phase.visibility || {},
  }
}

export function frontendToDbCard(card: FrontendJourney['phases'][0]['cards'][0], phaseDefId: bigint, sequence: number) {
  return {
    journeyPhaseDefinitionId: phaseDefId,
    cardType: card.type,
    title: card.title || 'Untitled',
    description: card.description || null,
    sequence,
    assignedToRole: card.assignedTo || null,
    visibility: card.visibility || {},
    formId: card.formId || null,
    formName: card.formName || null,
    formFields: card.formFields || null,
  }
}

// --- Instance helpers ---

export function dbInstanceToFrontend(instance: any) {
  return serialize({
    id: instance.id,
    installationId: instance.installationId,
    journeyDefinitionId: instance.journeyDefinitionId,
    ticketId: instance.ticketId,
    endUserId: instance.endUserId,
    status: instance.status === 0 ? 'active' : instance.status === 1 ? 'completed' : 'cancelled',
    currentPhaseId: instance.currentPhaseId,
    progress: instance.progress,
    startedAt: instance.startedAt,
    completedAt: instance.completedAt,
    createdAt: instance.createdAt,
    updatedAt: instance.updatedAt,
  })
}

export { serialize }
