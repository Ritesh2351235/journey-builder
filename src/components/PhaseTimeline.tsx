import { useRef, useCallback } from 'react'
import { useDrag, useDrop } from 'react-dnd'
import { Plus, Sparkles, GripVertical, LayoutGrid } from 'lucide-react'
import type { Phase } from '@/types/journey'
import { getPhaseColorInfo } from '@/data/phase-colors'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface PhaseTimelineProps {
  phases: Phase[]
  selectedPhaseId: string | null
  onSelectPhase: (id: string) => void
  onReorderPhases: (phases: Phase[]) => void
  onAddPhase: () => void
  onOpenAiJourney: () => void
}

function DraggablePhase({ phase, index, isSelected, onSelect, onMove }: {
  phase: Phase; index: number; isSelected: boolean
  onSelect: () => void; onMove: (from: number, to: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const handleRef = useRef<HTMLDivElement>(null)
  const colorInfo = getPhaseColorInfo(phase.color)

  const [{ isDragging }, drag, preview] = useDrag({
    type: 'PHASE',
    item: () => ({ index }),
    collect: monitor => ({ isDragging: monitor.isDragging() }),
  })

  const [{ isOver }, drop] = useDrop({
    accept: 'PHASE',
    hover(item: { index: number }) {
      if (item.index === index) return
      onMove(item.index, index)
      item.index = index
    },
    collect: monitor => ({ isOver: monitor.isOver() }),
  })

  preview(drop(ref))
  drag(handleRef)

  return (
    <div
      ref={ref}
      className={`group cursor-pointer transition-all duration-150 overflow-hidden ${isDragging ? 'drag-ghost' : ''}`}
      onClick={onSelect}
    >
      <div
        className={`flex items-start gap-2 px-2.5 py-2.5 rounded-lg border-l-[3px] transition-all duration-150 ${
          isSelected
            ? 'bg-accent shadow-card'
            : isOver
            ? 'bg-accent/40'
            : 'border-transparent hover:bg-accent/50'
        }`}
        style={{ borderLeftColor: isSelected ? colorInfo.dot : 'transparent' }}
      >
        {/* Drag Handle */}
        <div
          ref={handleRef}
          className="opacity-0 group-hover:opacity-50 hover:!opacity-80 transition-opacity flex-shrink-0 mt-1 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3.5 h-3.5 text-muted-foreground" />
        </div>

        {/* Phase Number */}
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 shadow-sm"
          style={{ backgroundColor: colorInfo.bg, color: colorInfo.text, border: `1px solid ${colorInfo.border}` }}
        >
          {index + 1}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 overflow-hidden">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <span className="text-[13px] font-semibold truncate leading-tight">{phase.name || 'Untitled Phase'}</span>
            {phase.type === 'automated' && (
              <Badge variant="teal" size="xs" className="flex-shrink-0">Auto</Badge>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5 leading-tight">{phase.description || 'No description'}</p>
          <span className="text-[10px] text-muted-foreground/60 mt-0.5 block">{phase.cards.length} card{phase.cards.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>
  )
}

export function PhaseTimeline({ phases, selectedPhaseId, onSelectPhase, onReorderPhases, onAddPhase, onOpenAiJourney }: PhaseTimelineProps) {
  const movePhase = useCallback((from: number, to: number) => {
    const updated = [...phases]
    const [moved] = updated.splice(from, 1)
    updated.splice(to, 0, moved)
    onReorderPhases(updated.map((p, i) => ({ ...p, order: i })))
  }, [phases, onReorderPhases])

  return (
    <div className="h-full w-full flex flex-col border-r border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="px-3.5 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center">
            <LayoutGrid className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
          <span className="text-[13px] font-bold tracking-tight">Phases</span>
          <Badge variant="secondary" size="xs">{phases.length}</Badge>
        </div>
      </div>

      {/* Phase List */}
      <ScrollArea className="flex-1">
        <div className="px-1.5 py-2 space-y-0.5">
          {phases.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="w-12 h-12 rounded-xl bg-muted/60 flex items-center justify-center mb-3">
                <LayoutGrid className="w-6 h-6 text-muted-foreground/40" />
              </div>
              <p className="text-[13px] font-semibold">No phases yet</p>
              <p className="text-[11px] text-muted-foreground mt-1 max-w-[180px] leading-relaxed">Add a phase to start building your journey</p>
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
      </ScrollArea>

      {/* Bottom Actions */}
      <div className="px-3 py-3 border-t border-border space-y-2">
        <Button variant="dashed" size="sm" className="w-full" onClick={onAddPhase}>
          <Plus className="w-3.5 h-3.5" /> Add Phase
        </Button>
        <Button variant="gradient" size="sm" className="w-full" onClick={onOpenAiJourney}>
          <Sparkles className="w-3.5 h-3.5" /> AI Journey
        </Button>
      </div>
    </div>
  )
}
