import { useState } from 'react'
import { X, Search } from 'lucide-react'
import type { JourneyTemplate } from '@/types/journey'
import { journeyTemplates } from '@/data/sample-journeys'

interface TemplateLibraryProps {
  open: boolean;
  onClose: () => void;
  onSelectTemplate: (template: JourneyTemplate) => void;
}

export function TemplateLibrary({ open, onClose, onSelectTemplate }: TemplateLibraryProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  if (!open) return null;

  const filtered = journeyTemplates.filter(t => {
    const matchesSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || t.complexity.toLowerCase() === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl shadow-xl w-[700px] max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-[15px] font-semibold">Template Library</h3>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="px-5 py-3 border-b border-border flex gap-3">
          <div className="flex-1 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-8 pr-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="all">All</option>
            <option value="simple">Simple</option>
            <option value="moderate">Moderate</option>
            <option value="complex">Complex</option>
          </select>
        </div>

        {/* Template List */}
        <div className="p-5 space-y-3 overflow-y-auto max-h-[55vh]">
          {filtered.map(template => {
            const totalCards = template.phases.reduce((sum, p) => sum + p.cards.length, 0);
            return (
              <button
                key={template.id}
                onClick={() => { onSelectTemplate(template); onClose(); }}
                className="w-full text-left p-4 rounded-lg border border-border hover:border-primary/30 hover:bg-accent hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between mb-1.5">
                  <h4 className="text-[13px] font-semibold">{template.name}</h4>
                  <span className="text-[10px] font-medium bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                    {template.complexity}
                  </span>
                </div>
                <p className="text-[12px] text-muted-foreground leading-snug mb-2">{template.description}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-medium border border-border px-2 py-0.5 rounded-full">{template.industry}</span>
                  <span className="text-[10px] font-medium border border-border px-2 py-0.5 rounded-full">{template.phases.length} phases</span>
                  <span className="text-[10px] font-medium border border-border px-2 py-0.5 rounded-full">{totalCards} cards</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
