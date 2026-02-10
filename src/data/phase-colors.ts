import type { PhaseColorPreset } from '@/types/journey'

export interface PhaseColorInfo {
  id: PhaseColorPreset;
  name: string;
  bg: string;
  text: string;
  border: string;
  /** Saturated swatch color for color picker dots */
  dot: string;
  tw: { bg: string; text: string; border: string };
}

export const phaseColorPresets: PhaseColorInfo[] = [
  { id: 'neutral', name: 'Slate', bg: '#f1f5f9', text: '#475569', border: '#cbd5e1', dot: '#94a3b8', tw: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' } },
  { id: 'action', name: 'Blue', bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd', dot: '#3b82f6', tw: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-300' } },
  { id: 'decision', name: 'Purple', bg: '#f3e8ff', text: '#7c3aed', border: '#c4b5fd', dot: '#a855f7', tw: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300' } },
  { id: 'automated', name: 'Teal', bg: '#ccfbf1', text: '#0f766e', border: '#5eead4', dot: '#14b8a6', tw: { bg: 'bg-teal-100', text: 'text-teal-700', border: 'border-teal-300' } },
  { id: 'risk', name: 'Amber', bg: '#fef3c7', text: '#b45309', border: '#fcd34d', dot: '#f59e0b', tw: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-300' } },
  { id: 'exception', name: 'Red', bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5', dot: '#ef4444', tw: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300' } },
  { id: 'success', name: 'Green', bg: '#dcfce7', text: '#15803d', border: '#86efac', dot: '#22c55e', tw: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300' } },
  { id: 'warning', name: 'Orange', bg: '#ffedd5', text: '#c2410c', border: '#fdba74', dot: '#f97316', tw: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' } },
  { id: 'info', name: 'Cyan', bg: '#cffafe', text: '#0e7490', border: '#67e8f9', dot: '#06b6d4', tw: { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-300' } },
  { id: 'creative', name: 'Pink', bg: '#fce7f3', text: '#be185d', border: '#f9a8d4', dot: '#ec4899', tw: { bg: 'bg-pink-100', text: 'text-pink-700', border: 'border-pink-300' } },
  { id: 'premium', name: 'Indigo', bg: '#e0e7ff', text: '#4338ca', border: '#a5b4fc', dot: '#6366f1', tw: { bg: 'bg-indigo-100', text: 'text-indigo-700', border: 'border-indigo-300' } },
  { id: 'subtle', name: 'Gray', bg: '#f3f4f6', text: '#6b7280', border: '#d1d5db', dot: '#9ca3af', tw: { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-300' } },
];

export function getPhaseColorInfo(colorId: string): PhaseColorInfo {
  return phaseColorPresets.find(p => p.id === colorId) || phaseColorPresets[0];
}
