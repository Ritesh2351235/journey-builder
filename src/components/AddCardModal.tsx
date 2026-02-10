import type { CardType } from '@/types/journey'
import { CARD_TYPES } from '@/data/card-types'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

interface AddCardModalProps {
  open: boolean;
  onClose: () => void;
  onAddCard: (type: CardType) => void;
}

export function AddCardModal({ open, onClose, onAddCard }: AddCardModalProps) {
  return (
    <Dialog open={open} onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className="max-w-[600px]">
        <DialogHeader>
          <div>
            <DialogTitle>Add Card</DialogTitle>
            <DialogDescription>Choose a card type to add to this phase</DialogDescription>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="p-5 grid grid-cols-3 gap-2.5">
            {CARD_TYPES.map(ct => (
              <button
                key={ct.type}
                disabled={ct.disabled}
                onClick={() => { onAddCard(ct.type); onClose(); }}
                className={`text-left p-3 rounded-lg border transition-all group ${
                  ct.disabled
                    ? 'opacity-40 cursor-not-allowed border-border'
                    : 'border-border hover:border-primary/30 hover:bg-accent hover:shadow-card cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-bold flex-shrink-0 shadow-sm"
                    style={{ backgroundColor: ct.color, color: ct.textColor }}
                  >
                    {ct.type[0].toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12px] font-semibold truncate group-hover:text-foreground transition-colors">{ct.label}</span>
                    {ct.badge && (
                      <Badge variant={ct.badge === 'Zendesk' ? 'info' : 'secondary'} size="xs" className="w-fit mt-0.5">
                        {ct.badge}
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug">{ct.description}</p>
              </button>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
