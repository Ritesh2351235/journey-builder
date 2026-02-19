export type PhaseColorPreset =
  | 'neutral' | 'action' | 'decision' | 'automated'
  | 'risk' | 'exception' | 'success' | 'warning'
  | 'info' | 'creative' | 'premium' | 'subtle';

export type PhaseIconPreset =
  | 'rocket' | 'target' | 'check-circle' | 'settings'
  | 'users' | 'file-text' | 'shield' | 'clock'
  | 'star' | 'zap' | 'gift' | 'flag';

export type PhaseType = 'manual' | 'automated' | 'mixed';

export type CardType = 'information' | 'form';

export type Role = 'end-user' | 'agent' | 'admin' | 'custom';

export interface VisibilityScope {
  visibleTo: Role[];
  hiddenFrom: Role[];
  readOnly: boolean;
}

export interface ZendeskFormField {
  id: string;
  type: string;
  title: string;
  description?: string;
  required?: boolean;
  options?: Array<{ name: string; value: string }>;
}

export interface Card {
  id: string;
  type: CardType;
  title: string;
  description?: string;
  assignedTo?: Role;
  visibility: VisibilityScope;
  // Form card specific
  formId?: string;
  formName?: string;
  formFields?: ZendeskFormField[];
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
