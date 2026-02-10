export type PhaseColor =
  | 'neutral' | 'action' | 'decision' | 'automated'
  | 'risk' | 'exception' | 'success' | 'warning'
  | 'info' | 'creative' | 'premium' | 'subtle';

export type PhaseIcon =
  | 'rocket' | 'target' | 'check-circle' | 'settings'
  | 'users' | 'file-text' | 'shield' | 'clock'
  | 'star' | 'zap' | 'gift' | 'flag';

export type PhaseType = 'manual' | 'automated' | 'mixed';

export type CardType =
  | 'task' | 'approval' | 'information' | 'reminder'
  | 'calendar' | 'survey' | 'data-collection' | 'field-rules'
  | 'broadcast' | 'action-flow' | 'notify' | 'future-tickets'
  | 'power-actions';

export type Role = 'end-user' | 'agent' | 'admin';

export interface VisibilityScope {
  visibleTo: Role[];
  readOnly: boolean;
}

export interface Card {
  id: string;
  type: CardType;
  title: string;
  description: string;
  assignedTo: Role;
  required: boolean;
  blocking: boolean;
  dueDate: string;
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
  type: 'linear' | 'conditional';
  targetPhaseId?: string;
  description: string;
}

export interface Phase {
  id: string;
  name: string;
  description: string;
  type: PhaseType;
  color: PhaseColor;
  icon: PhaseIcon;
  cards: Card[];
  completionRules: CompletionRule[];
  logicRules: LogicRule[];
  visibility: VisibilityScope;
  order: number;
}

export interface Journey {
  id: string;
  name: string;
  description: string;
  phases: Phase[];
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
}

export interface CardState {
  status: 'pending' | 'active' | 'completed' | 'blocked';
  data: unknown;
  completedAt: string | null;
}

export interface PhaseState {
  status: 'pending' | 'active' | 'completed';
  progress: number;
}

export interface PortalState {
  activePhaseId: string | null;
  activeCardId: string | null;
  cardStates: Record<string, CardState>;
  phaseStates: Record<string, PhaseState>;
  journeyCompleted: boolean;
}

export interface CardTypeInfo {
  type: CardType;
  label: string;
  description: string;
  bg: string;
  text: string;
}

export interface PhaseColorInfo {
  id: PhaseColor;
  name: string;
  bg: string;
  text: string;
  border: string;
}
