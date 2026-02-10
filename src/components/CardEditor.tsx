import { X, Trash2, ChevronDown } from 'lucide-react'
import type { Card, Phase } from '@/types/journey'
import { getCardTypeInfo } from '@/data/card-types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

const selectClass = "flex h-9 w-full appearance-none rounded-lg border border-input bg-background pl-3 pr-8 py-2 text-[13px] transition-colors focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/50 cursor-pointer"

function SelectWrapper({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }) {
  return (
    <div className="relative">
      <select className={selectClass} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
    </div>
  )
}

const MOCK_DROPDOWNS: Record<string, Array<{ id: string; name: string }>> = {
  task: [
    { id: 'tl-1', name: 'New Employee Onboarding' },
    { id: 'tl-2', name: 'IT Equipment Setup' },
    { id: 'tl-3', name: 'Document Verification' },
    { id: 'tl-4', name: 'Training Completion' },
    { id: 'tl-5', name: 'Compliance Checklist' },
  ],
  approval: [
    { id: 'ap-1', name: 'Manager Approval' },
    { id: 'ap-2', name: 'Finance Approval' },
    { id: 'ap-3', name: 'Executive Approval' },
    { id: 'ap-4', name: 'HR Approval' },
    { id: 'ap-5', name: 'Legal Approval' },
  ],
  'future-tickets': [
    { id: 'ft-1', name: '7-Day Follow-up' },
    { id: 'ft-2', name: '30-Day Review' },
    { id: 'ft-3', name: '90-Day Check-in' },
  ],
  information: [
    { id: 'it-1', name: 'Welcome Message' },
    { id: 'it-2', name: 'Policy Information' },
    { id: 'it-3', name: 'Feature Announcement' },
  ],
  reminder: [
    { id: 'rt-1', name: 'Due Date Reminder' },
    { id: 'rt-2', name: 'Weekly Reminder' },
    { id: 'rt-3', name: 'Escalation Reminder' },
  ],
  calendar: [
    { id: 'ct-1', name: 'Quick Meeting (15 min)' },
    { id: 'ct-2', name: 'Standard Meeting (30 min)' },
    { id: 'ct-3', name: 'Extended Meeting (1 hr)' },
  ],
  survey: [
    { id: 'st-1', name: 'Customer Satisfaction' },
    { id: 'st-2', name: 'Net Promoter Score' },
    { id: 'st-3', name: 'Feedback Form' },
  ],
  'data-collection': [
    { id: 'dc-1', name: 'Personal Information' },
    { id: 'dc-2', name: 'Contact Details' },
    { id: 'dc-3', name: 'Employment History' },
  ],
  'field-rules': [
    { id: 'fr-1', name: 'Required Fields' },
    { id: 'fr-2', name: 'Format Validation' },
    { id: 'fr-3', name: 'Business Rules' },
  ],
  broadcast: [
    { id: 'bt-1', name: 'Email Notification' },
    { id: 'bt-2', name: 'SMS Alert' },
    { id: 'bt-3', name: 'Slack Message' },
  ],
  'action-flow': [
    { id: 'af-1', name: 'Update Ticket Status' },
    { id: 'af-2', name: 'Assign to Group' },
    { id: 'af-3', name: 'Add Tags' },
  ],
  'power-actions': [
    { id: 'pa-1', name: 'Data Transform' },
    { id: 'pa-2', name: 'API Integration' },
    { id: 'pa-3', name: 'Conditional Logic' },
  ],
}

const DROPDOWN_LABELS: Record<string, string> = {
  task: 'Task List',
  approval: 'Approval Definition',
  'future-tickets': 'Future Ticket Definition',
  information: 'Information Template',
  reminder: 'Reminder Template',
  calendar: 'Calendar Event Template',
  survey: 'Survey Template',
  'data-collection': 'Data Collection Form',
  'field-rules': 'Field Rule Set',
  broadcast: 'Broadcast Template',
  'action-flow': 'Action Flow Definition',
  'power-actions': 'Power Action Script',
}

interface CardEditorProps {
  card: Card
  phase: Phase | null
  onUpdateCard: (updates: Partial<Card>) => void
  onDeleteCard: () => void
  onClose: () => void
}

export function CardEditor({ card, phase, onUpdateCard, onDeleteCard, onClose }: CardEditorProps) {
  const cardType = getCardTypeInfo(card.type)
  const dropdown = MOCK_DROPDOWNS[card.type]
  const dropdownLabel = DROPDOWN_LABELS[card.type]

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shadow-sm flex-shrink-0"
            style={{ backgroundColor: cardType.color, color: cardType.textColor }}
          >
            {card.type[0].toUpperCase()}
          </div>
          <span className="text-[13px] font-bold tracking-tight truncate">{cardType.label} Card</span>
          {cardType.badge && (
            <Badge variant="info" size="xs" className="flex-shrink-0">{cardType.badge}</Badge>
          )}
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-xs" onClick={onDeleteCard} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete card</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-xs" onClick={onClose} className="text-muted-foreground">
                <X className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Close</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Form */}
      <ScrollArea className="flex-1">
        <div className="px-4 py-4 space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={card.title}
              onChange={e => onUpdateCard({ title: e.target.value })}
              placeholder={`${cardType.label} title...`}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              value={card.description || ''}
              onChange={e => onUpdateCard({ description: e.target.value })}
              rows={3}
              placeholder="Describe this card..."
            />
          </div>

          {/* Type-specific dropdown */}
          {dropdown && (
            <div className="space-y-1.5">
              <Label>{dropdownLabel}</Label>
              <SelectWrapper>
                <option value="">Select {dropdownLabel?.toLowerCase()}...</option>
                {dropdown.map(item => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </SelectWrapper>
            </div>
          )}

          {/* Approval Settings */}
          {card.type === 'approval' && (
            <>
              <Separator />
              <div>
                <h4 className="text-[12px] font-bold mb-3 tracking-tight">Approval Settings</h4>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Approval Rule</Label>
                    <SelectWrapper
                      value={card.approvalRule || 'single'}
                      onChange={e => onUpdateCard({ approvalRule: (e.target as HTMLSelectElement).value as Card['approvalRule'] })}
                    >
                      <option value="single">Single - One approver</option>
                      <option value="majority">Majority - More than half</option>
                      <option value="unanimous">Unanimous - All must approve</option>
                    </SelectWrapper>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Timeout</Label>
                    <Input
                      value={card.timeout || ''}
                      onChange={e => onUpdateCard({ timeout: e.target.value })}
                      placeholder="e.g., 5 days"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Assigned To */}
          <div className="space-y-1.5">
            <Label>Assigned To</Label>
            <SelectWrapper
              value={card.assignedTo || 'end-user'}
              onChange={e => onUpdateCard({ assignedTo: (e.target as HTMLSelectElement).value as Card['assignedTo'] })}
            >
              <option value="end-user">End User</option>
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
            </SelectWrapper>
          </div>

          {/* Behavior */}
          <Separator />
          <div>
            <h4 className="text-[12px] font-bold mb-3 tracking-tight">Behavior</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-[12px] text-foreground">Required</Label>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Must be completed to proceed</p>
                </div>
                <Switch
                  checked={card.required || false}
                  onCheckedChange={(checked) => onUpdateCard({ required: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-[12px] text-foreground">Blocking</Label>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Blocks subsequent cards</p>
                </div>
                <Switch
                  checked={card.blocking || false}
                  onCheckedChange={(checked) => onUpdateCard({ blocking: checked })}
                />
              </div>
            </div>
          </div>

          {/* Visibility */}
          <Separator />
          <div>
            <h4 className="text-[12px] font-bold mb-3 tracking-tight">Visibility</h4>
            <div className="space-y-2.5">
              {(['end-user', 'agent', 'admin'] as const).map(role => {
                const isVisible = card.visibility?.visibleTo?.includes(role) ?? true
                return (
                  <label key={role} className="flex items-center gap-2.5 cursor-pointer group">
                    <Checkbox
                      checked={isVisible}
                      onCheckedChange={() => {
                        const visibleTo = card.visibility?.visibleTo || ['end-user', 'agent', 'admin']
                        const updated = isVisible ? visibleTo.filter(r => r !== role) : [...visibleTo, role]
                        onUpdateCard({ visibility: { ...card.visibility, visibleTo: updated } })
                      }}
                    />
                    <span className="text-[12px] capitalize group-hover:text-foreground transition-colors">{role.replace('-', ' ')}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
