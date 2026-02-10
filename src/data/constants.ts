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
  { type: 'task', label: 'Task', description: 'Actionable items to complete', bg: '#dbeafe', text: '#1d4ed8' },
  { type: 'approval', label: 'Approval', description: 'Requires sign-off to proceed', bg: '#f3e8ff', text: '#7c3aed' },
  { type: 'information', label: 'Information', description: 'Display important information', bg: '#e0e7ff', text: '#4338ca' },
  { type: 'reminder', label: 'Reminder', description: 'Send notifications at set times', bg: '#fef3c7', text: '#b45309' },
  { type: 'calendar', label: 'Calendar', description: 'Schedule meetings or events', bg: '#fce7f3', text: '#be185d' },
  { type: 'survey', label: 'Survey', description: 'Collect feedback via surveys', bg: '#ccfbf1', text: '#0f766e' },
  { type: 'data-collection', label: 'Data Collection', description: 'Gather structured data via forms', bg: '#fed7aa', text: '#c2410c' },
  { type: 'field-rules', label: 'Field Rules', description: 'Apply validation and business rules', bg: '#e5e7eb', text: '#374151' },
  { type: 'broadcast', label: 'Broadcast', description: 'Send multi-channel messages', bg: '#dbeafe', text: '#1e40af' },
  { type: 'action-flow', label: 'Action Flow', description: 'Trigger Zendesk automations', bg: '#cffafe', text: '#0e7490' },
  { type: 'notify', label: 'Notify', description: 'Send notifications', bg: '#e0e7ff', text: '#4338ca' },
  { type: 'future-tickets', label: 'Future Tickets', description: 'Create tickets with delay', bg: '#fef3c7', text: '#92400e' },
  { type: 'power-actions', label: 'Power Actions', description: 'Advanced automation scripts', bg: '#fae8ff', text: '#a21caf' },
];

export const MOCK_DROPDOWNS: Record<string, { id: string; name: string; detail: string }[]> = {
  task: [
    { id: 'tl-1', name: 'New Employee Onboarding', detail: '12 tasks' },
    { id: 'tl-2', name: 'IT Equipment Setup', detail: '8 tasks' },
    { id: 'tl-3', name: 'Document Verification', detail: '6 tasks' },
  ],
  approval: [
    { id: 'ap-1', name: 'Manager Approval', detail: 'Single approver' },
    { id: 'ap-2', name: 'Finance Approval', detail: 'Finance team' },
    { id: 'ap-3', name: 'Executive Approval', detail: 'C-Level' },
  ],
  survey: [
    { id: 'st-1', name: 'Customer Satisfaction', detail: '5 questions' },
    { id: 'st-2', name: 'Net Promoter Score', detail: '3 questions' },
  ],
  calendar: [
    { id: 'ct-1', name: 'Quick Meeting', detail: '15 min' },
    { id: 'ct-2', name: 'Standard Meeting', detail: '30 min' },
  ],
  'data-collection': [
    { id: 'dc-1', name: 'Personal Information', detail: '12 fields' },
    { id: 'dc-2', name: 'Contact Details', detail: '6 fields' },
  ],
  information: [
    { id: 'it-1', name: 'Welcome Message', detail: 'Onboarding' },
    { id: 'it-2', name: 'Policy Information', detail: 'Compliance' },
  ],
  reminder: [
    { id: 'rt-1', name: 'Due Date Reminder', detail: '1 day before' },
    { id: 'rt-2', name: 'Weekly Reminder', detail: 'Every week' },
  ],
  'field-rules': [
    { id: 'fr-1', name: 'Required Fields', detail: '10 rules' },
  ],
  broadcast: [
    { id: 'bt-1', name: 'Email Notification', detail: 'Email' },
    { id: 'bt-2', name: 'Multi-Channel', detail: 'Email, SMS, Slack' },
  ],
  'action-flow': [
    { id: 'af-1', name: 'Update Ticket Status', detail: '3 actions' },
  ],
  notify: [
    { id: 'nt-1', name: 'Task Assigned', detail: 'Assignment' },
  ],
  'future-tickets': [
    { id: 'ft-1', name: '7-Day Follow-up', detail: '7 days' },
    { id: 'ft-2', name: '30-Day Review', detail: '30 days' },
  ],
  'power-actions': [
    { id: 'pa-1', name: 'Data Transform', detail: 'Medium' },
  ],
};

export const AI_PROMPTS = [
  'Create an employee onboarding journey with document collection, IT setup, training modules, and manager approval',
  'Build a customer support escalation process with triage, investigation, manager review, and resolution phases',
  'Design a product return workflow including validation, return shipping label, inspection, and refund processing',
];
