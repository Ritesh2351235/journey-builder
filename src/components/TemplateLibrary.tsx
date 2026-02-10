import { useState } from 'react'
import { Search } from 'lucide-react'
import type { JourneyTemplate } from '@/types/journey'
import { journeyTemplates } from '@/data/sample-journeys'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

interface TemplateLibraryProps {
  open: boolean;
  onClose: () => void;
  onSelectTemplate: (template: JourneyTemplate) => void;
}

const COMPLEXITY_VARIANT: Record<string, 'success' | 'warning' | 'destructive' | 'secondary'> = {
  simple: 'success',
  moderate: 'warning',
  complex: 'destructive',
}

export function TemplateLibrary({ open, onClose, onSelectTemplate }: TemplateLibraryProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = journeyTemplates.filter(t => {
    const matchesSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || t.complexity.toLowerCase() === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <Dialog open={open} onOpenChange={open => { if (!open) { onClose(); setSearch(''); setFilter('all'); } }}>
      <DialogContent className="max-w-[700px]">
        <DialogHeader>
          <div>
            <DialogTitle>Template Library</DialogTitle>
            <DialogDescription>Start from a pre-built journey template</DialogDescription>
          </div>
        </DialogHeader>

        {/* Search & Filter */}
        <div className="px-5 py-3 border-b border-border flex gap-3">
          <div className="flex-1 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="pl-8"
            />
          </div>
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="h-9 px-3 text-[13px] rounded-lg border border-input bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/50 appearance-none cursor-pointer"
          >
            <option value="all">All</option>
            <option value="simple">Simple</option>
            <option value="moderate">Moderate</option>
            <option value="complex">Complex</option>
          </select>
        </div>

        {/* Template List */}
        <ScrollArea className="max-h-[55vh]">
          <div className="p-5 space-y-2.5">
            {filtered.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-[13px] font-semibold">No templates found</p>
                <p className="text-[11px] text-muted-foreground mt-1">Try a different search term or filter</p>
              </div>
            ) : (
              filtered.map(template => {
                const totalCards = template.phases.reduce((sum, p) => sum + p.cards.length, 0);
                return (
                  <button
                    key={template.id}
                    onClick={() => { onSelectTemplate(template); onClose(); }}
                    className="w-full text-left p-4 rounded-lg border border-border hover:border-primary/30 hover:bg-accent hover:shadow-card transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-1.5">
                      <h4 className="text-[13px] font-semibold group-hover:text-foreground transition-colors">{template.name}</h4>
                      <Badge variant={COMPLEXITY_VARIANT[template.complexity.toLowerCase()] || 'secondary'} size="xs" className="flex-shrink-0 ml-2">
                        {template.complexity}
                      </Badge>
                    </div>
                    <p className="text-[12px] text-muted-foreground leading-snug mb-2.5">{template.description}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" size="xs">{template.industry}</Badge>
                      <Badge variant="outline" size="xs">{template.phases.length} phases</Badge>
                      <Badge variant="outline" size="xs">{totalCards} cards</Badge>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
