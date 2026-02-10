import { useRef, useCallback } from 'react'
import { useDrag, useDrop } from 'react-dnd'
import { Plus, Sparkles, GripVertical, LayoutGrid } from 'lucide-react'
import type { Phase } from '@/types/journey'
import { getPhaseColorInfo } from '@/data/phase-colors'

interface PhaseTimelineProps {
  phases: Phase[];
  selectedPhaseId: string | null;
  onSelectPhase: (id: string) => void;
  onReorderPhases: (phases: Phase[]) => void;
  onAddPhase: () => void;
  onOpenAiJourney: () => void;
}

function DraggablePhase({ phase, index, isSelected, onSelect, onMove }: {
  phase: Phase; index: number; isSelected: boolean;
  onSelect: () => void; onMove: (from: number, to: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const colorInfo = getPhaseColorInfo(phase.color);

  const [{ isDragging }, drag] = useDrag({
    type: 'PHASE',
    item: { index },
    collect: monitor => ({ isDragging: monitor.isDragging() }),
  });

  const [, drop] = useDrop({
    accept: 'PHASE',
    hover(item: { index: number }) {
      if (item.index === index) return;
      onMove(item.index, index);
      item.index = index;
    },
  });

  drag(drop(ref));

  return (
    <div
      ref={ref}
      className={`group cursor-pointer transition-all ${isDragging ? 'opacity-30' : ''}`}
      onClick={onSelect}
    >
      <div
        className={`flex items-start gap-3 px-3 py-2.5 rounded-lg border-l-[3px] transition-all ${
          isSelected
            ? 'bg-accent border-border shadow-sm'
            : 'border-transparent hover:bg-accent/50'
        }`}
        style={{ borderLeftColor: isSelected ? colorInfo.dot : 'transparent' }}
      >
        {/* Drag Handle */}
        <div className="opacity-0 group-hover:opacity-40 transition-opacity flex-shrink-0 mt-1 cursor-grab active:cursor-grabbing">
          <GripVertical className="w-3.5 h-3.5" />
        </div>

        {/* Phase Number */}
        <div
          className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-[12px] font-semibold flex-shrink-0"
          style={{ backgroundColor: colorInfo.bg, color: colorInfo.text }}
        >
          {index + 1}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-medium truncate">{phase.name || 'Untitled Phase'}</span>
            {phase.type === 'automated' && (
              <span className="text-[9px] font-medium bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded-full flex-shrink-0">Auto</span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{phase.description || 'No description'}</p>
          <span className="text-[10px] text-muted-foreground/70">{phase.cards.length} card{phase.cards.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>
  );
}

export function PhaseTimeline({ phases, selectedPhaseId, onSelectPhase, onReorderPhases, onAddPhase, onOpenAiJourney }: PhaseTimelineProps) {
  const movePhase = useCallback((from: number, to: number) => {
    const updated = [...phases];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    onReorderPhases(updated.map((p, i) => ({ ...p, order: i })));
  }, [phases, onReorderPhases]);

  return (
    <div className="h-full flex flex-col border-r border-border bg-card">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-muted-foreground" />
          <span className="text-[13px] font-semibold">Phases</span>
          <span className="text-[11px] text-muted-foreground">{phases.length}</span>
        </div>
      </div>

      {/* Phase List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {phases.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4">
            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-3">
              <LayoutGrid className="w-6 h-6 text-muted-foreground/50" />
            </div>
            <p className="text-[13px] font-medium">No phases yet</p>
            <p className="text-[11px] text-muted-foreground mt-1">Add a phase to start building your journey</p>
          </div>
        ) : (
          phases.map((phase, i) => (
            <DraggablePhase
              key={phase.id}
              phase={phase}
              index={i}
              isSelected={selectedPhaseId === phase.id}
              onSelect={() => onSelectPhase(phase.id)}
              onMove={movePhase}
            />
          ))
        )}
      </div>

      {/* Bottom Actions */}
      <div className="px-3 py-3 border-t border-border space-y-2">
        <button
          onClick={onAddPhase}
          className="w-full flex items-center justify-center gap-1.5 text-[12px] font-medium py-2 rounded-md border border-dashed border-border hover:bg-accent hover:border-primary/30 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Phase
        </button>
        <button
          onClick={onOpenAiJourney}
          className="w-full flex items-center justify-center gap-1.5 text-[12px] font-medium py-2 rounded-md bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200/50 text-purple-700 hover:from-purple-100 hover:to-blue-100 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" /> AI Journey
        </button>
      </div>
    </div>
  );
}
