import type { CardTypeInfo, CardType } from '@/types/journey'

export const CARD_TYPES: CardTypeInfo[] = [
  { type: 'information', label: 'Information', description: 'Display important information to the user', color: '#e0e7ff', textColor: '#4338ca' },
  { type: 'form', label: 'Form', description: 'Collect data using Zendesk ticket forms', color: '#fed7aa', textColor: '#c2410c' },
];

export function getCardTypeInfo(type: CardType): CardTypeInfo {
  return CARD_TYPES.find(ct => ct.type === type) || CARD_TYPES[0];
}

export function getCardTypeLabel(type: CardType): string {
  return getCardTypeInfo(type).label;
}
