import { useRef, useCallback, useState } from 'react'
import { useDrag, useDrop } from 'react-dnd'
import { Plus, Trash2, GripVertical, LayoutGrid, Check, Palette, Smile } from 'lucide-react'
import type { Phase, Card, CardType } from '@/types/journey'
import { getPhaseColorInfo, phaseColorPresets } from '@/data/phase-colors'
import { phaseIconPresets, getPhaseIconComponent } from '@/data/phase-icons'
import { getCardTypeInfo } from '@/data/card-types'
import { AddCardModal } from './AddCardModal'
import { PhaseUpdatesEditor } from './PhaseUpdatesEditor'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'

interface PhaseEditorProps {
  phase: Phase | null
  selectedCardId: string | null
  singleMode?: boolean
  onSelectCard: (id: string) => void
  onAddCard: (type: CardType) => void
  onReorderCards: (cards: Card[]) => void
  onUpdatePhase: (updates: Partial<Phase>) => void
  onDeletePhase: () => void
}

function DraggableCard({ card, index, isSelected, onSelect, onMove }: {
  card: Card; index: number; isSelected: boolean
  onSelect: () => void; onMove: (from: number, to: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const handleRef = useRef<HTMLDivElement>(null)
  const cardType = getCardTypeInfo(card.type)

  const [{ isDragging }, drag, preview] = useDrag({
    type: 'CARD',
    item: () => ({ index }),
    collect: monitor => ({ isDragging: monitor.isDragging() }),
  })

  const [{ isOver }, drop] = useDrop({
    accept: 'CARD',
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
      className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-all duration-150 overflow-hidden ${
        isDragging ? 'drag-ghost' : ''
      } ${
        isSelected
          ? 'bg-accent border-border shadow-card'
          : isOver
          ? 'bg-accent/40 border-border/60'
          : 'border-transparent hover:bg-accent/50 hover:border-border/30'
      }`}
      onClick={onSelect}
    >
      {/* Drag Handle */}
      <div
        ref={handleRef}
        className="opacity-0 group-hover:opacity-50 hover:!opacity-80 transition-opacity flex-shrink-0 cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="w-3.5 h-3.5 text-muted-foreground" />
      </div>

      {/* Icon */}
      <div
        className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-[11px] font-bold shadow-sm"
        style={{ backgroundColor: cardType.color, color: cardType.textColor }}
      >
        {card.type[0].toUpperCase()}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 overflow-hidden">
        <span className="text-[12px] font-semibold truncate block leading-tight">{card.title || 'Untitled Card'}</span>
        <div className="flex items-center gap-1.5 mt-0.5 min-w-0 flex-wrap">
          <span className="text-[10px] text-muted-foreground flex-shrink-0">{cardType.label}</span>
          {card.required && <Badge variant="destructive" size="xs" className="flex-shrink-0">Required</Badge>}
          {card.blocking && <Badge variant="warning" size="xs" className="flex-shrink-0">Blocking</Badge>}
        </div>
      </div>
    </div>
  )
}

/* ── Color Picker Popover ──────────────────────────────── */
function ColorPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const current = phaseColorPresets.find(c => c.id === value) || phaseColorPresets[0]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 h-8 px-3 rounded-lg border border-input bg-background hover:bg-accent transition-colors cursor-pointer">
          <div className="w-4 h-4 rounded-full shadow-sm flex-shrink-0" style={{ backgroundColor: current.dot }} />
          <span className="text-[12px] font-medium">{current.name}</span>
          <Palette className="w-3 h-3 text-muted-foreground ml-auto" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-3">
        <p className="text-[11px] font-semibold text-muted-foreground mb-2">Choose a color</p>
        <div className="grid grid-cols-6 gap-1.5">
          {phaseColorPresets.map(c => {
            const isSelected = value === c.id
            return (
              <Tooltip key={c.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { onChange(c.id); setOpen(false) }}
                    className={`w-7 h-7 rounded-full transition-all relative flex items-center justify-center ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-foreground/30 scale-110'
                        : 'hover:scale-110 hover:ring-1 hover:ring-offset-1 hover:ring-foreground/10'
                    }`}
                    style={{ backgroundColor: c.dot }}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white drop-shadow-sm" strokeWidth={3} />}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{c.name}</TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ── Icon Picker Popover ───────────────────────────────── */
function IconPicker({ value, onChange, colorInfo }: { value: string; onChange: (id: string) => void; colorInfo: { bg: string; text: string } }) {
  const [open, setOpen] = useState(false)
  const current = phaseIconPresets.find(ic => ic.id === value) || phaseIconPresets[0]
  const CurrentIcon = current.icon

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 h-8 px-3 rounded-lg border border-input bg-background hover:bg-accent transition-colors cursor-pointer">
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: colorInfo.bg, color: colorInfo.text }}
          >
            <CurrentIcon className="w-3 h-3" />
          </div>
          <span className="text-[12px] font-medium">{current.name}</span>
          <Smile className="w-3 h-3 text-muted-foreground ml-auto" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[240px] p-3">
        <p className="text-[11px] font-semibold text-muted-foreground mb-2">Choose an icon</p>
        <div className="grid grid-cols-6 gap-1">
          {phaseIconPresets.map(ic => {
            const Icon = ic.icon
            const isSelected = value === ic.id
            return (
              <Tooltip key={ic.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { onChange(ic.id); setOpen(false) }}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                      isSelected ? 'shadow-sm ring-1 ring-foreground/10' : 'hover:bg-accent'
                    }`}
                    style={isSelected ? { backgroundColor: colorInfo.bg, color: colorInfo.text } : undefined}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{ic.name}</TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function PhaseEditor({ phase, selectedCardId, singleMode, onSelectCard, onAddCard, onReorderCards, onUpdatePhase, onDeletePhase }: PhaseEditorProps) {
  const [addCardOpen, setAddCardOpen] = useState(false)

  const moveCard = useCallback((from: number, to: number) => {
    if (!phase) return
    const updated = [...phase.cards]
    const [moved] = updated.splice(from, 1)
    updated.splice(to, 0, moved)
    onReorderCards(updated)
  }, [phase, onReorderCards])

  if (!phase) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center px-8">
          <div className="w-14 h-14 rounded-xl bg-muted/60 flex items-center justify-center mb-4 mx-auto">
            <LayoutGrid className="w-7 h-7 text-muted-foreground/40" />
          </div>
          <p className="text-[14px] font-semibold">No phase selected</p>
          <p className="text-[12px] text-muted-foreground mt-1.5 max-w-[220px] leading-relaxed">Select a phase from the sidebar to view and edit its cards</p>
        </div>
      </div>
    )
  }

  const colorInfo = getPhaseColorInfo(phase.color)
  const phaseIndex = phase.order

  return (
    <div className={`h-full flex flex-col bg-background overflow-hidden ${singleMode ? '' : 'border-r border-border'}`}>
      {/* Phase Header */}
      {singleMode ? (
        <div className="px-4 py-3 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-bold tracking-tight">Cards</span>
            <Badge variant="secondary" size="xs">{phase.cards.length}</Badge>
          </div>
        </div>
      ) : (
        <div className="px-4 py-3.5 border-b border-border flex-shrink-0 overflow-hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold border flex-shrink-0 shadow-sm"
              style={{ backgroundColor: colorInfo.bg, color: colorInfo.text, borderColor: colorInfo.border }}
            >
              {phaseIndex + 1}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <input
                type="text"
                value={phase.name}
                onChange={e => onUpdatePhase({ name: e.target.value })}
                className="text-[14px] font-bold w-full px-2.5 py-1 rounded-lg border border-transparent bg-transparent hover:border-border hover:bg-muted/30 focus:border-ring/50 focus:bg-background focus:ring-2 focus:ring-ring/20 outline-none transition-all tracking-tight placeholder:text-muted-foreground/40 truncate"
                placeholder="Phase name..."
              />
              <input
                type="text"
                value={phase.description || ''}
                onChange={e => onUpdatePhase({ description: e.target.value })}
                className="text-[11px] text-muted-foreground w-full px-2.5 py-1 rounded-lg border border-transparent bg-transparent hover:border-border hover:bg-muted/30 focus:border-ring/50 focus:bg-background focus:ring-2 focus:ring-ring/20 outline-none transition-all placeholder:text-muted-foreground/30 truncate"
                placeholder="Phase description..."
              />
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-xs" onClick={onDeletePhase} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex-shrink-0">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete phase</TooltipContent>
            </Tooltip>
          </div>

          {/* Color & Icon Popover Pickers */}
          <div className="mt-3 flex items-center gap-2">
            <ColorPicker value={phase.color} onChange={(color) => onUpdatePhase({ color: color as Phase['color'] })} />
            <IconPicker value={phase.icon || 'clipboard'} onChange={(icon) => onUpdatePhase({ icon: icon as Phase['icon'] })} colorInfo={colorInfo} />
          </div>
        </div>
      )}

      {/* Cards List */}
      <ScrollArea className="flex-1">
        <div className="px-3 py-2">
          {!singleMode && (
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[11px] font-semibold text-muted-foreground">{phase.cards.length} card{phase.cards.length !== 1 ? 's' : ''}</span>
            </div>
          )}

          {phase.cards.length === 0 ? (
            <div className="text-center py-10 px-4">
              <p className="text-[12px] font-semibold">No cards yet</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">Add cards to define actions for this phase</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {phase.cards.map((card, i) => (
                <DraggableCard
                  key={card.id}
                  card={card}
                  index={i}
                  isSelected={selectedCardId === card.id}
                  onSelect={() => onSelectCard(card.id)}
                  onMove={moveCard}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Phase Updates Editor (hidden in single mode) */}
      {!singleMode && <PhaseUpdatesEditor phase={phase} onUpdatePhase={onUpdatePhase} />}

      {/* Add Card Button */}
      <div className="px-3 py-3 border-t border-border flex-shrink-0">
        <Button variant="dashed" size="sm" className="w-full" onClick={() => setAddCardOpen(true)}>
          <Plus className="w-3.5 h-3.5" /> Add Card
        </Button>
      </div>

      <AddCardModal open={addCardOpen} onClose={() => setAddCardOpen(false)} onAddCard={onAddCard} />
    </div>
  )
}
