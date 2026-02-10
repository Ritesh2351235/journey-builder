import { useState, useEffect } from 'react'
import { X, Trash2, FolderOpen } from 'lucide-react'
import type { Journey } from '@/types/journey'
import { formatRelativeTime } from '@/lib/utils'

interface SavedJourneysModalProps {
  open: boolean;
  onClose: () => void;
  onLoadJourney: (journey: Journey) => void;
}

export function SavedJourneysModal({ open, onClose, onLoadJourney }: SavedJourneysModalProps) {
  const [journeys, setJourneys] = useState<Journey[]>([]);

  useEffect(() => {
    if (open) {
      const stored = localStorage.getItem('saved-journeys');
      setJourneys(stored ? JSON.parse(stored) : []);
    }
  }, [open]);

  if (!open) return null;

  const handleDelete = (id: string) => {
    const updated = journeys.filter(j => j.id !== id);
    setJourneys(updated);
    localStorage.setItem('saved-journeys', JSON.stringify(updated));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl shadow-xl w-[500px] max-h-[70vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-[15px] font-semibold">Saved Journeys</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto max-h-[55vh]">
          {journeys.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-[13px] font-medium">No saved journeys</p>
              <p className="text-[11px] text-muted-foreground mt-1">Save your current journey to see it here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {journeys.map(j => {
                const cardCount = j.phases.reduce((sum, p) => sum + p.cards.length, 0);
                return (
                  <div
                    key={j.id}
                    className="group relative p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-accent cursor-pointer transition-all"
                    onClick={() => { onLoadJourney(j); onClose(); }}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <h4 className="text-[13px] font-semibold">{j.name}</h4>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${j.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                        {j.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">{j.description || 'No description'}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-[10px] text-muted-foreground">{j.phases.length} phases</span>
                      <span className="text-[10px] text-muted-foreground">{cardCount} cards</span>
                      <span className="text-[10px] text-muted-foreground">{formatRelativeTime(j.updatedAt)}</span>
                    </div>
                    <button
                      className="absolute top-3 right-10 opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                      onClick={e => { e.stopPropagation(); handleDelete(j.id); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
