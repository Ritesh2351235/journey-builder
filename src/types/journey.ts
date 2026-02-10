export type PhaseColorPreset =
  | 'neutral' | 'action' | 'decision' | 'automated'
  | 'risk' | 'exception' | 'success' | 'warning'
  | 'info' | 'creative' | 'premium' | 'subtle';

export type PhaseIconPreset =
  | 'rocket' | 'target' | 'check-circle' | 'settings'
  | 'users' | 'file-text' | 'shield' | 'clock'
  | 'star' | 'zap' | 'gift' | 'flag';

export type PhaseType = 'manual' | 'automated' | 'mixed';

export type CardType =
  | 'task' | 'approval' | 'information' | 'reminder'
  | 'calendar' | 'survey' | 'data-collection' | 'field-rules'
  | 'broadcast' | 'action-flow' | 'notify' | 'future-tickets'
  | 'power-actions';

export type Role = 'end-user' | 'agent' | 'admin' | 'custom';

export interface VisibilityScope {
  visibleTo: Role[];
  hiddenFrom: Role[];
  readOnly: boolean;
}

export interface Card {
  id: string;
  type: CardType;
  title: string;
  description?: string;
  assignedTo?: Role;
  required?: boolean;
  dueDate?: string;
  blocking?: boolean;
  approvalRule?: 'single' | 'majority' | 'unanimous';
  timeout?: string;
  visibility: VisibilityScope;
}

export interface CompletionRule {
  id: string;
  description: string;
  condition: string;
}

export interface LogicRule {
  id: string;
  type: 'linear' | 'conditional' | 'loop';
  condition?: string;
  targetPhaseId?: string;
  description: string;
}

export type PhaseEventType =
  | 'journey_phase_started'
  | 'journey_phase_completed'
  | 'journey_card_completed'
  | 'journey_card_blocked'
  | 'journey_started'
  | 'journey_completed';

export interface TicketUpdateAction {
  id: string;
  event: PhaseEventType;
  enabled: boolean;
  addTags?: string;
  removeTags?: string;
  commentBody?: string;
  commentPublic?: boolean;
  setStatus?: string;
  customFieldUpdates?: Array<{ fieldId: string; value: string }>;
}

export interface Phase {
  id: string;
  name: string;
  description: string;
  type: PhaseType;
  color: PhaseColorPreset;
  icon?: PhaseIconPreset;
  cards: Card[];
  completionRules: CompletionRule[];
  logicRules: LogicRule[];
  visibility: VisibilityScope;
  order: number;
  createdAt?: string;
  ticketUpdateDefinitions?: TicketUpdateAction[];
}

export interface Journey {
  id: string;
  name: string;
  description: string;
  phases: Phase[];
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
  templateId?: string;
  mode?: 'single' | 'multi';
}

export interface JourneyTemplate {
  id: string;
  name: string;
  description: string;
  useCase: string;
  industry: string;
  complexity: string;
  phases: Phase[];
  mode?: 'single' | 'multi';
}

export interface ValidationWarning {
  id: string;
  type: 'error' | 'warning' | 'info';
  message: string;
  phaseId?: string;
  cardId?: string;
  severity: 'high' | 'medium' | 'low';
}

export interface CardTypeInfo {
  type: CardType;
  label: string;
  description: string;
  color: string;
  textColor: string;
  badge?: string;
  disabled?: boolean;
}

export interface PortalCardState {
  status: 'pending' | 'active' | 'completed' | 'blocked';
  data: unknown;
  completedAt: string | null;
}

export interface PortalPhaseState {
  status: 'pending' | 'active' | 'completed';
  progress: number;
}
