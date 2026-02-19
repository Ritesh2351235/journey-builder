import type { CardTypeInfo, PhaseColorInfo, PhaseIcon } from '../types';

export const PHASE_COLORS: PhaseColorInfo[] = [
  { id: 'neutral', name: 'Neutral', bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' },
  { id: 'action', name: 'Action', bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' },
  { id: 'decision', name: 'Decision', bg: '#f3e8ff', text: '#7c3aed', border: '#c4b5fd' },
  { id: 'automated', name: 'Automated', bg: '#ccfbf1', text: '#0f766e', border: '#5eead4' },
  { id: 'risk', name: 'Risk', bg: '#fef3c7', text: '#b45309', border: '#fcd34d' },
  { id: 'exception', name: 'Exception', bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
  { id: 'success', name: 'Success', bg: '#dcfce7', text: '#15803d', border: '#86efac' },
  { id: 'warning', name: 'Warning', bg: '#ffedd5', text: '#c2410c', border: '#fdba74' },
  { id: 'info', name: 'Info', bg: '#cffafe', text: '#0e7490', border: '#67e8f9' },
  { id: 'creative', name: 'Creative', bg: '#fce7f3', text: '#be185d', border: '#f9a8d4' },
  { id: 'premium', name: 'Premium', bg: '#e0e7ff', text: '#4338ca', border: '#a5b4fc' },
  { id: 'subtle', name: 'Subtle', bg: '#f3f4f6', text: '#6b7280', border: '#d1d5db' },
];

export const PHASE_ICONS: { id: PhaseIcon; name: string }[] = [
  { id: 'rocket', name: 'Rocket' },
  { id: 'target', name: 'Target' },
  { id: 'check-circle', name: 'Check' },
  { id: 'settings', name: 'Settings' },
  { id: 'users', name: 'Users' },
  { id: 'file-text', name: 'Document' },
  { id: 'shield', name: 'Shield' },
  { id: 'clock', name: 'Clock' },
  { id: 'star', name: 'Star' },
  { id: 'zap', name: 'Zap' },
  { id: 'gift', name: 'Gift' },
  { id: 'flag', name: 'Flag' },
];

export const CARD_TYPES: CardTypeInfo[] = [
  { type: 'information', label: 'Information', description: 'Display important information', bg: '#e0e7ff', text: '#4338ca' },
  { type: 'form', label: 'Form', description: 'Collect data using Zendesk ticket forms', bg: '#fed7aa', text: '#c2410c' },
];

export const MOCK_DROPDOWNS: Record<string, { id: string; name: string; detail: string }[]> = {
  information: [
    { id: 'it-1', name: 'Welcome Message', detail: 'Onboarding' },
    { id: 'it-2', name: 'Policy Information', detail: 'Compliance' },
  ],
  form: [
    { id: 'dc-1', name: 'General Inquiry', detail: '4 fields' },
    { id: 'dc-2', name: 'Employee Onboarding', detail: '5 fields' },
    { id: 'dc-3', name: 'IT Support Request', detail: '4 fields' },
  ],
};

export const AI_PROMPTS = [
  'Create an employee onboarding journey with document collection, IT setup, training modules, and manager approval',
  'Build a customer support escalation process with triage, investigation, manager review, and resolution phases',
  'Design a product return workflow including validation, return shipping label, inspection, and refund processing',
];
