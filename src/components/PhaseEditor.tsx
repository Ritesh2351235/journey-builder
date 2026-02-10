import { useRef, useCallback, useState } from 'react'
import { useDrag, useDrop } from 'react-dnd'
import { Plus, Trash2, GripVertical, LayoutGrid, Check } from 'lucide-react'
import type { Phase, Card, CardType } from '@/types/journey'
import { getPhaseColorInfo } from '@/data/phase-colors'
import { phaseColorPresets } from '@/data/phase-colors'
import { phaseIconPresets, getPhaseIconComponent } from '@/data/phase-icons'
import { getCardTypeInfo } from '@/data/card-types'
import { AddCardModal } from './AddCardModal'
import { PhaseUpdatesEditor } from './PhaseUpdatesEditor'

interface PhaseEditorProps {
  phase: Phase | null;
  selectedCardId: string | null;
  onSelectCard: (id: string) => void;
  onAddCard: (type: CardType) => void;
  onReorderCards: (cards: Card[]) => void;
  onUpdatePhase: (updates: Partial<Phase>) => void;
  onDeletePhase: () => void;
}

function DraggableCard({ card, index, isSelected, onSelect, onMove }: {
  card: Card; index: number; isSelected: boolean;
  onSelect: () => void; onMove: (from: number, to: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cardType = getCardTypeInfo(card.type);

  const [{ isDragging }, drag] = useDrag({
    type: 'CARD',
    item: { index },
    collect: monitor => ({ isDragging: monitor.isDragging() }),
  });

  const [, drop] = useDrop({
    accept: 'CARD',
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
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer transition-all ${
        isDragging ? 'opacity-30' : ''
      } ${isSelected ? 'bg-accent border-border shadow-sm' : 'border-transparent hover:bg-accent/50'}`}
      onClick={onSelect}
    >
      {/* Drag Handle */}
      <div className="opacity-0 group-hover:opacity-40 transition-opacity flex-shrink-0 cursor-grab active:cursor-grabbing">
        <GripVertical className="w-3.5 h-3.5" />
      </div>

      {/* Icon */}
      <div
        className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-[11px] font-bold"
        style={{ backgroundColor: cardType.color, color: cardType.textColor }}
      >
        {card.type[0].toUpperCase()}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <span className="text-[12px] font-medium truncate block">{card.title || 'Untitled Card'}</span>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[10px] text-muted-foreground">{cardType.label}</span>
          {card.required && <span className="text-[9px] font-semibold text-red-500">Required</span>}
          {card.blocking && <span className="text-[9px] font-semibold text-amber-600">Blocking</span>}
        </div>
      </div>
    </div>
  );
}

export function PhaseEditor({ phase, selectedCardId, onSelectCard, onAddCard, onReorderCards, onUpdatePhase, onDeletePhase }: PhaseEditorProps) {
  const [addCardOpen, setAddCardOpen] = useState(false);

  const moveCard = useCallback((from: number, to: number) => {
    if (!phase) return;
    const updated = [...phase.cards];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    onReorderCards(updated);
  }, [phase, onReorderCards]);

  if (!phase) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center px-8">
          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-3 mx-auto">
            <LayoutGrid className="w-6 h-6 text-muted-foreground/50" />
          </div>
          <p className="text-[13px] font-medium">No phase selected</p>
          <p className="text-[11px] text-muted-foreground mt-1">Select a phase to view and edit its cards</p>
        </div>
      </div>
    );
  }

  const colorInfo = getPhaseColorInfo(phase.color);
  const phaseIndex = phase.order;
  const PhaseIcon = getPhaseIconComponent(phase.icon);

  return (
    <div className="h-full flex flex-col bg-background border-r border-border">
      {/* Phase Header */}
      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-semibold border flex-shrink-0"
            style={{ backgroundColor: colorInfo.bg, color: colorInfo.text, borderColor: colorInfo.border }}
          >
            {phaseIndex + 1}
          </div>
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={phase.name}
              onChange={e => onUpdatePhase({ name: e.target.value })}
              className="text-[14px] font-semibold bg-transparent border-none outline-none w-full p-0 focus:ring-0"
              placeholder="Phase name..."
            />
            <input
              type="text"
              value={phase.description || ''}
              onChange={e => onUpdatePhase({ description: e.target.value })}
              className="text-[11px] text-muted-foreground bg-transparent border-none outline-none w-full p-0 mt-0.5 focus:ring-0"
              placeholder="Phase description..."
            />
          </div>
          <button onClick={onDeletePhase} className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-md hover:bg-destructive/10">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Color & Icon Pickers */}
        <div className="mt-3 space-y-3">
          {/* Color picker */}
          <div>
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider block mb-1.5">Color</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {phaseColorPresets.map(c => {
                const isSelected = phase.color === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => onUpdatePhase({ color: c.id })}
                    className={`w-6 h-6 rounded-full transition-all relative flex items-center justify-center ${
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

          {/* Icon picker */}
          <div>
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider block mb-1.5">Icon</span>
            <div className="flex items-center gap-1 flex-wrap">
              {phaseIconPresets.map(ic => {
                const Icon = ic.icon;
                const isSelected = phase.icon === ic.id;
                return (
                  <button
                    key={ic.id}
                    onClick={() => onUpdatePhase({ icon: ic.id })}
                    className={`w-7 h-7 flex items-center justify-center rounded-md transition-all ${
                      isSelected
                        ? 'shadow-sm'
                        : 'hover:bg-accent/60'
                    }`}
                    style={isSelected ? { backgroundColor: colorInfo.bg, color: colorInfo.text } : undefined}
                    title={ic.name}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Cards List */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="text-[11px] font-medium text-muted-foreground">{phase.cards.length} card{phase.cards.length !== 1 ? 's' : ''}</span>
        </div>

        {phase.cards.length === 0 ? (
          <div className="text-center py-8 px-4">
            <p className="text-[12px] font-medium">No cards yet</p>
            <p className="text-[11px] text-muted-foreground mt-1">Add cards to define actions for this phase</p>
          </div>
        ) : (
          phase.cards.map((card, i) => (
            <DraggableCard
              key={card.id}
              card={card}
              index={i}
              isSelected={selectedCardId === card.id}
              onSelect={() => onSelectCard(card.id)}
              onMove={moveCard}
            />
          ))
        )}
      </div>

      {/* Phase Updates Editor */}
      <PhaseUpdatesEditor phase={phase} onUpdatePhase={onUpdatePhase} />

      {/* Add Card Button */}
      <div className="px-3 py-3 border-t border-border">
        <button
          onClick={() => setAddCardOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 text-[12px] font-medium py-2 rounded-md border border-dashed border-border hover:bg-accent hover:border-primary/30 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Card
        </button>
      </div>

      <AddCardModal open={addCardOpen} onClose={() => setAddCardOpen(false)} onAddCard={onAddCard} />
    </div>
  );
}
