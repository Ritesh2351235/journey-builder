import { X } from 'lucide-react'
import type { CardType } from '@/types/journey'
import { CARD_TYPES } from '@/data/card-types'

interface AddCardModalProps {
  open: boolean;
  onClose: () => void;
  onAddCard: (type: CardType) => void;
}

export function AddCardModal({ open, onClose, onAddCard }: AddCardModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl shadow-xl w-[600px] max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-[15px] font-semibold">Add Card</h3>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grid */}
        <div className="p-5 grid grid-cols-3 gap-3 overflow-y-auto max-h-[60vh]">
          {CARD_TYPES.map(ct => (
            <button
              key={ct.type}
              disabled={ct.disabled}
              onClick={() => { onAddCard(ct.type); onClose(); }}
              className={`text-left p-3 rounded-lg border transition-all ${
                ct.disabled
                  ? 'opacity-40 cursor-not-allowed border-border'
                  : 'border-border hover:border-primary/30 hover:bg-accent hover:shadow-sm cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <div
                  className="w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-bold flex-shrink-0"
                  style={{ backgroundColor: ct.color, color: ct.textColor }}
                >
                  {ct.type[0].toUpperCase()}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] font-medium truncate">{ct.label}</span>
                  {ct.badge && (
                    <span className={`text-[8px] font-medium px-1 py-0.5 rounded-full w-fit ${
                      ct.badge === 'Zendesk' ? 'bg-blue-100 text-blue-700' : 'bg-muted text-muted-foreground'
                    }`}>{ct.badge}</span>
                  )}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground leading-snug">{ct.description}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
