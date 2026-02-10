import { useState } from 'react'
import { X, Check } from 'lucide-react'
import type { PhaseColorPreset, PhaseIconPreset, PhaseType } from '@/types/journey'
import { phaseColorPresets, getPhaseColorInfo } from '@/data/phase-colors'
import { phaseIconPresets } from '@/data/phase-icons'

interface AddPhaseModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (data: { name: string; description: string; type: PhaseType; color: PhaseColorPreset; icon: PhaseIconPreset }) => void;
}

export function AddPhaseModal({ open, onClose, onAdd }: AddPhaseModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<PhaseType>('manual');
  const [color, setColor] = useState<PhaseColorPreset>('neutral');
  const [icon, setIcon] = useState<PhaseIconPreset>('rocket');

  if (!open) return null;

  const handleSubmit = () => {
    onAdd({ name: name || 'New Phase', description, type, color, icon });
    setName(''); setDescription(''); setType('manual'); setColor('neutral'); setIcon('rocket');
    onClose();
  };

  const colorInfo = getPhaseColorInfo(color);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl shadow-xl w-[440px] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-[15px] font-semibold">Add Phase</h3>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
              placeholder="Phase name..."
              autoFocus
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring resize-none"
              placeholder="What happens in this phase..."
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Type</label>
            <div className="flex gap-2">
              {(['manual', 'automated', 'mixed'] as PhaseType[]).map(t => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`flex-1 py-2 text-[12px] font-medium rounded-md border transition-all capitalize ${
                    type === t ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider block mb-2">Color</label>
            <div className="flex gap-2 flex-wrap">
              {phaseColorPresets.map(c => {
                const isSelected = color === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setColor(c.id)}
                    className={`w-7 h-7 rounded-full transition-all relative flex items-center justify-center ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-foreground/30 scale-110'
                        : 'hover:scale-110 hover:ring-1 hover:ring-offset-1 hover:ring-foreground/10'
                    }`}
                    style={{ backgroundColor: c.dot }}
                    title={c.name}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white drop-shadow-sm" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider block mb-2">Icon</label>
            <div className="flex gap-1 flex-wrap">
              {phaseIconPresets.map(ic => {
                const Icon = ic.icon;
                const isSelected = icon === ic.id;
                return (
                  <button
                    key={ic.id}
                    onClick={() => setIcon(ic.id)}
                    className={`w-8 h-8 flex items-center justify-center rounded-md transition-all ${
                      isSelected
                        ? 'shadow-sm'
                        : 'hover:bg-accent/60'
                    }`}
                    style={isSelected ? { backgroundColor: colorInfo.bg, color: colorInfo.text } : undefined}
                    title={ic.name}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            className="w-full py-2.5 text-[13px] font-medium bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity"
          >
            Add Phase
          </button>
        </div>
      </div>
    </div>
  );
}
