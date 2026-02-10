import type { PhaseIconPreset } from '@/types/journey'
import {
  Rocket, Target, CheckCircle, Settings, Users, FileText,
  Shield, Clock, Star, Zap, Gift, Flag,
} from 'lucide-react'

export interface PhaseIconInfo {
  id: PhaseIconPreset;
  name: string;
  icon: typeof Rocket;
}

export const phaseIconPresets: PhaseIconInfo[] = [
  { id: 'rocket', name: 'Rocket', icon: Rocket },
  { id: 'target', name: 'Target', icon: Target },
  { id: 'check-circle', name: 'Check Circle', icon: CheckCircle },
  { id: 'settings', name: 'Settings', icon: Settings },
  { id: 'users', name: 'Users', icon: Users },
  { id: 'file-text', name: 'Document', icon: FileText },
  { id: 'shield', name: 'Shield', icon: Shield },
  { id: 'clock', name: 'Clock', icon: Clock },
  { id: 'star', name: 'Star', icon: Star },
  { id: 'zap', name: 'Zap', icon: Zap },
  { id: 'gift', name: 'Gift', icon: Gift },
  { id: 'flag', name: 'Flag', icon: Flag },
];

export function getPhaseIconComponent(iconId?: PhaseIconPreset) {
  if (!iconId) return Rocket;
  return phaseIconPresets.find(p => p.id === iconId)?.icon || Rocket;
}
