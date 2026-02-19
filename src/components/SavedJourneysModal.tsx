import { useState, useEffect } from 'react'
import { Trash2, FolderOpen, Loader2 } from 'lucide-react'
import type { Journey } from '@/types/journey'
import { formatRelativeTime } from '@/lib/utils'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface SavedJourneysModalProps {
  open: boolean;
  onClose: () => void;
  onLoadJourney: (journey: Journey) => void;
}

export function SavedJourneysModal({ open, onClose, onLoadJourney }: SavedJourneysModalProps) {
  const [journeys, setJourneys] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      api.listJourneys()
        .then(data => setJourneys(data))
        .catch(err => {
          console.error('Failed to load journeys:', err);
          // Fallback to localStorage
          const stored = localStorage.getItem('saved-journeys');
          setJourneys(stored ? JSON.parse(stored) : []);
        })
        .finally(() => setLoading(false));
    }
  }, [open]);

  const handleDelete = async (id: string) => {
    try {
      await api.deleteJourney(id);
      setJourneys(prev => prev.filter(j => j.id !== id));
    } catch (err) {
      console.error('Failed to delete journey:', err);
    }
  };

  const handleLoad = async (j: any) => {
    try {
      const full = await api.getJourney(j.id);
      onLoadJourney(full);
      onClose();
    } catch (err) {
      console.error('Failed to load journey:', err);
      // Fallback: use the list item directly
      onLoadJourney(j);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center">
              <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <div>
              <DialogTitle>Saved Journeys</DialogTitle>
              <DialogDescription>Load a previously saved journey</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[55vh]">
          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : journeys.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-xl bg-muted/60 flex items-center justify-center mx-auto mb-4">
                  <FolderOpen className="w-7 h-7 text-muted-foreground/40" />
                </div>
                <p className="text-[13px] font-semibold">No saved journeys</p>
                <p className="text-[11px] text-muted-foreground mt-1.5 max-w-[220px] mx-auto leading-relaxed">Save your current journey to see it here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {journeys.map(j => {
                  const cardCount = j.phases.reduce((sum: number, p: { cards: unknown[] }) => sum + p.cards.length, 0);
                  return (
                    <div
                      key={j.id}
                      className="group relative p-3.5 rounded-lg border border-border hover:border-primary/30 hover:bg-accent hover:shadow-card cursor-pointer transition-all"
                      onClick={() => handleLoad(j)}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <h4 className="text-[13px] font-semibold">{j.name}</h4>
                        <Badge variant={j.status === 'published' ? 'success' : 'warning'} size="xs">
                          {j.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">{j.description || 'No description'}</p>
                      <div className="flex items-center gap-2.5 mt-2.5">
                        <Badge variant="outline" size="xs">{j.phases.length} phases</Badge>
                        <Badge variant="outline" size="xs">{cardCount} cards</Badge>
                        <span className="text-[10px] text-muted-foreground/60">{formatRelativeTime(j.updatedAt)}</span>
                      </div>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={e => { e.stopPropagation(); handleDelete(j.id); }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete journey</TooltipContent>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
