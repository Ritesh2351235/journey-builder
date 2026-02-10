import type { CardTypeInfo, CardType } from '@/types/journey'

export const CARD_TYPES: CardTypeInfo[] = [
  { type: 'task', label: 'Tasks', description: 'Actionable items to complete', color: '#dbeafe', textColor: '#1d4ed8' },
  { type: 'approval', label: 'Approval', description: 'Requires sign-off to proceed', color: '#f3e8ff', textColor: '#7c3aed' },
  { type: 'information', label: 'Information', description: 'Display important information', color: '#e0e7ff', textColor: '#4338ca' },
  { type: 'reminder', label: 'Reminder', description: 'Send notifications at set times', color: '#fef3c7', textColor: '#b45309' },
  { type: 'calendar', label: 'Calendar Event', description: 'Schedule meetings or events', color: '#fce7f3', textColor: '#be185d' },
  { type: 'survey', label: 'Survey', description: 'Collect feedback via surveys', color: '#ccfbf1', textColor: '#0f766e' },
  { type: 'data-collection', label: 'Data Collection', description: 'Gather structured data via forms', color: '#fed7aa', textColor: '#c2410c' },
  { type: 'field-rules', label: 'Field Rules', description: 'Apply validation and business rules', color: '#e5e7eb', textColor: '#374151' },
  { type: 'broadcast', label: 'Broadcast', description: 'Send multi-channel messages', color: '#dbeafe', textColor: '#1e40af' },
  { type: 'action-flow', label: 'Action Flow', description: 'Trigger Zendesk automations', color: '#cffafe', textColor: '#0e7490', badge: 'Zendesk' },
  { type: 'notify', label: 'Notify', description: 'Send notifications', color: '#e0e7ff', textColor: '#4338ca', disabled: true, badge: 'Not Installed' },
  { type: 'future-tickets', label: 'Future Tickets', description: 'Create tickets with delay', color: '#fef3c7', textColor: '#92400e' },
  { type: 'power-actions', label: 'Power Actions', description: 'Advanced automation scripts', color: '#fae8ff', textColor: '#a21caf' },
];

export function getCardTypeInfo(type: CardType): CardTypeInfo {
  return CARD_TYPES.find(ct => ct.type === type) || CARD_TYPES[0];
}

export function getCardTypeLabel(type: CardType): string {
  return getCardTypeInfo(type).label;
}
