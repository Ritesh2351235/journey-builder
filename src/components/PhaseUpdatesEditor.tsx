import { useState } from 'react'
import {
  Zap, Plus, Trash2, ChevronDown, ChevronUp, Tag, MessageSquare,
  TicketCheck, AlertTriangle, PlayCircle, CheckCircle2, XCircle, Info,
} from 'lucide-react'
import type { Phase, TicketUpdateAction, PhaseEventType } from '@/types/journey'
import { generateId } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface PhaseUpdatesEditorProps {
  phase: Phase;
  onUpdatePhase: (updates: Partial<Phase>) => void;
}

const EVENT_OPTIONS: { value: PhaseEventType; label: string; description: string; icon: typeof Zap; color: string }[] = [
  {
    value: 'journey_phase_started',
    label: 'Phase Started',
    description: 'When this phase becomes active',
    icon: PlayCircle,
    color: '#3b82f6',
  },
  {
    value: 'journey_phase_completed',
    label: 'Phase Completed',
    description: 'When all blocking/required cards are done',
    icon: CheckCircle2,
    color: '#22c55e',
  },
  {
    value: 'journey_card_completed',
    label: 'Card Completed',
    description: 'When any card in this phase is completed',
    icon: TicketCheck,
    color: '#8b5cf6',
  },
  {
    value: 'journey_card_blocked',
    label: 'Card Blocked',
    description: 'When a card is blocked (e.g., approval rejected)',
    icon: XCircle,
    color: '#ef4444',
  },
  {
    value: 'journey_started',
    label: 'Journey Started',
    description: 'When the journey instance is first created',
    icon: Zap,
    color: '#f59e0b',
  },
  {
    value: 'journey_completed',
    label: 'Journey Completed',
    description: 'When all phases are complete',
    icon: CheckCircle2,
    color: '#10b981',
  },
]

const LIQUID_PLACEHOLDERS = [
  { category: 'Journey', items: [
    '{{journey.name}}', '{{journey.status}}', '{{journey.progress_percentage}}',
    '{{journey.total_phases}}', '{{journey.completed_phases}}', '{{journey.remaining_phases}}',
    '{{journey.current_phase_name}}', '{{journey.duration_days}}',
  ]},
  { category: 'Phase', items: [
    '{{phase.name}}', '{{phase.position}}', '{{phase.status}}',
    '{{phase.total_cards}}', '{{phase.completed_cards}}', '{{phase.remaining_cards}}',
    '{{phase.progress_percentage}}',
  ]},
  { category: 'Card', items: [
    '{{card.title}}', '{{card.card_type}}', '{{card.status}}',
    '{{card.completed_at}}', '{{card.assigned_to}}',
  ]},
  { category: 'Ticket', items: [
    '{{ticket.id}}', '{{ticket.subject}}', '{{ticket.status}}',
    '{{ticket.requester.name}}', '{{ticket.assignee.name}}',
  ]},
]

function UpdateActionEditor({
  action,
  onUpdate,
  onDelete,
}: {
  action: TicketUpdateAction;
  onUpdate: (updates: Partial<TicketUpdateAction>) => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(true)
  const [showPlaceholders, setShowPlaceholders] = useState(false)
  const eventInfo = EVENT_OPTIONS.find(e => e.value === action.event)
  const EventIcon = eventInfo?.icon || Zap

  return (
    <div className={`border rounded-lg overflow-hidden transition-all ${
      action.enabled ? 'border-border' : 'border-border/50 opacity-60'
    }`}>
      {/* Header */}
      <div
        className="flex items-center gap-2.5 px-3 py-2.5 bg-card cursor-pointer hover:bg-accent/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div
          className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${eventInfo?.color}18`, color: eventInfo?.color }}
        >
          <EventIcon className="w-3.5 h-3.5" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-[12px] font-semibold block truncate">{eventInfo?.label || action.event}</span>
          <span className="text-[10px] text-muted-foreground truncate block">{eventInfo?.description}</span>
        </div>

        <Switch
          checked={action.enabled}
          onCheckedChange={checked => { onUpdate({ enabled: checked }); }}
          onClick={e => e.stopPropagation()}
        />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={e => { e.stopPropagation(); onDelete(); }}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Delete action</TooltipContent>
        </Tooltip>

        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
      </div>

      {/* Body */}
      {expanded && action.enabled && (
        <div className="px-3 py-3 space-y-3 border-t border-border bg-background">
          {/* Tags */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="flex items-center gap-1">
                <Tag className="w-3 h-3" /> Add Tags
              </Label>
              <Input
                value={action.addTags || ''}
                onChange={e => onUpdate({ addTags: e.target.value })}
                placeholder="tag1 tag2 {{phase.position}}"
                className="h-8 text-[11px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="flex items-center gap-1">
                <Tag className="w-3 h-3" /> Remove Tags
              </Label>
              <Input
                value={action.removeTags || ''}
                onChange={e => onUpdate({ removeTags: e.target.value })}
                placeholder="old_tag {{journey.status}}"
                className="h-8 text-[11px]"
              />
            </div>
          </div>

          {/* Comment */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> Comment
              </Label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowPlaceholders(!showPlaceholders)}
                  className="text-[9px] font-semibold text-primary hover:text-primary/80 transition-colors"
                >
                  {showPlaceholders ? 'Hide' : 'Show'} placeholders
                </button>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={action.commentPublic ?? true}
                    onCheckedChange={checked => onUpdate({ commentPublic: !!checked })}
                  />
                  <span className="text-[10px] text-muted-foreground">Public</span>
                </label>
              </div>
            </div>
            <Textarea
              value={action.commentBody || ''}
              onChange={e => onUpdate({ commentBody: e.target.value })}
              rows={3}
              className="text-[11px] font-mono"
              placeholder="Phase {{phase.name}} has started. Progress: {{journey.progress_percentage}}%"
            />
          </div>

          {/* Liquid Placeholders Reference */}
          {showPlaceholders && (
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-1 mb-1">
                <Info className="w-3 h-3 text-muted-foreground" />
                <span className="text-[10px] font-semibold text-muted-foreground">Available Liquid Placeholders</span>
              </div>
              {LIQUID_PLACEHOLDERS.map(group => (
                <div key={group.category}>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">{group.category}</span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {group.items.map(p => (
                      <button
                        key={p}
                        onClick={() => {
                          onUpdate({ commentBody: (action.commentBody || '') + ' ' + p })
                        }}
                        className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-card border border-border hover:border-primary/30 hover:bg-accent transition-colors cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Status */}
          <div className="space-y-1">
            <Label className="flex items-center gap-1">
              <TicketCheck className="w-3 h-3" /> Set Ticket Status
            </Label>
            <select
              value={action.setStatus || ''}
              onChange={e => onUpdate({ setStatus: e.target.value || undefined })}
              className="flex h-8 w-full rounded-lg border border-input bg-background px-3 py-1 text-[11px] transition-colors focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/50 appearance-none cursor-pointer"
            >
              <option value="">No change</option>
              <option value="new">New</option>
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="hold">On-hold</option>
              <option value="solved">Solved</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}

export function PhaseUpdatesEditor({ phase, onUpdatePhase }: PhaseUpdatesEditorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const updates = phase.ticketUpdateDefinitions || []

  const handleAddAction = (event: PhaseEventType) => {
    const newAction: TicketUpdateAction = {
      id: generateId(),
      event,
      enabled: true,
      addTags: '',
      removeTags: '',
      commentBody: '',
      commentPublic: true,
    }
    onUpdatePhase({
      ticketUpdateDefinitions: [...updates, newAction],
    })
  }

  const handleUpdateAction = (actionId: string, actionUpdates: Partial<TicketUpdateAction>) => {
    onUpdatePhase({
      ticketUpdateDefinitions: updates.map(a =>
        a.id === actionId ? { ...a, ...actionUpdates } : a
      ),
    })
  }

  const handleDeleteAction = (actionId: string) => {
    onUpdatePhase({
      ticketUpdateDefinitions: updates.filter(a => a.id !== actionId),
    })
  }

  const usedEvents = new Set(updates.map(a => a.event))
  const availableEvents = EVENT_OPTIONS.filter(e => !usedEvents.has(e.value))

  const enabledCount = updates.filter(a => a.enabled).length

  return (
    <div className="border-t border-border">
      {/* Section Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-2.5 px-4 py-3 hover:bg-accent/30 transition-colors"
      >
        <div className="w-6 h-6 rounded-md bg-amber-50 flex items-center justify-center flex-shrink-0">
          <Zap className="w-3.5 h-3.5 text-amber-600" />
        </div>
        <div className="flex-1 text-left">
          <span className="text-[12px] font-semibold block">Phase Updates</span>
          <span className="text-[10px] text-muted-foreground">
            Zendesk ticket updates when phase events occur
          </span>
        </div>
        {enabledCount > 0 && (
          <Badge variant="info" size="xs">{enabledCount} active</Badge>
        )}
        {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>

      {/* Section Body */}
      {isOpen && (
        <div className="px-3 pb-3 space-y-2">
          {/* Info banner */}
          {updates.length === 0 && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-muted/50 border border-border/50">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-[11px] font-semibold">No phase updates configured</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">
                  Add update actions to automatically modify the Zendesk ticket when phase events occur.
                  Use Liquid placeholders like {'{{phase.name}}'} for dynamic values.
                </p>
              </div>
            </div>
          )}

          {/* Existing actions */}
          {updates.map(action => (
            <UpdateActionEditor
              key={action.id}
              action={action}
              onUpdate={u => handleUpdateAction(action.id, u)}
              onDelete={() => handleDeleteAction(action.id)}
            />
          ))}

          {/* Add new action */}
          {availableEvents.length > 0 && (
            <div className="relative group">
              <Button variant="dashed" size="sm" className="w-full peer">
                <Plus className="w-3.5 h-3.5" /> Add Update Action
              </Button>

              {/* Dropdown */}
              <div className="hidden peer-focus:block hover:block absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-elevated z-50 overflow-hidden">
                {availableEvents.map(event => {
                  const Icon = event.icon
                  return (
                    <button
                      key={event.value}
                      onClick={() => handleAddAction(event.value)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-accent transition-colors text-left"
                    >
                      <div
                        className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${event.color}18`, color: event.color }}
                      >
                        <Icon className="w-3 h-3" />
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold block">{event.label}</span>
                        <span className="text-[9px] text-muted-foreground">{event.description}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
