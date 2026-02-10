import { X, Trash2 } from 'lucide-react'
import type { Card, Phase } from '@/types/journey'
import { getCardTypeInfo } from '@/data/card-types'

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
};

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
};

interface CardEditorProps {
  card: Card;
  phase: Phase | null;
  onUpdateCard: (updates: Partial<Card>) => void;
  onDeleteCard: () => void;
  onClose: () => void;
}

export function CardEditor({ card, phase, onUpdateCard, onDeleteCard, onClose }: CardEditorProps) {
  const cardType = getCardTypeInfo(card.type);
  const dropdown = MOCK_DROPDOWNS[card.type];
  const dropdownLabel = DROPDOWN_LABELS[card.type];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div
            className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold"
            style={{ backgroundColor: cardType.color, color: cardType.textColor }}
          >
            {card.type[0].toUpperCase()}
          </div>
          <span className="text-[13px] font-semibold">{cardType.label} Card</span>
          {cardType.badge && (
            <span className="text-[9px] font-medium bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">{cardType.badge}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onDeleteCard} className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={onClose} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* Title */}
        <div>
          <label className="text-[11px] font-medium text-muted-foreground block mb-1">Title</label>
          <input
            type="text"
            value={card.title}
            onChange={e => onUpdateCard({ title: e.target.value })}
            className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
            placeholder={`${cardType.label} title...`}
          />
        </div>

        {/* Description */}
        <div>
          <label className="text-[11px] font-medium text-muted-foreground block mb-1">Description</label>
          <textarea
            value={card.description || ''}
            onChange={e => onUpdateCard({ description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring resize-none"
            placeholder="Describe this card..."
          />
        </div>

        {/* Type-specific dropdown */}
        {dropdown && (
          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">{dropdownLabel}</label>
            <select className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20">
              <option value="">Select {dropdownLabel?.toLowerCase()}...</option>
              {dropdown.map(item => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Approval Settings */}
        {card.type === 'approval' && (
          <div className="pt-2 border-t border-border">
            <h4 className="text-[12px] font-semibold mb-3">Approval Settings</h4>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">Approval Rule</label>
                <select
                  value={card.approvalRule || 'single'}
                  onChange={e => onUpdateCard({ approvalRule: e.target.value as Card['approvalRule'] })}
                  className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20"
                >
                  <option value="single">Single - One approver</option>
                  <option value="majority">Majority - More than half</option>
                  <option value="unanimous">Unanimous - All must approve</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">Timeout</label>
                <input
                  type="text"
                  value={card.timeout || ''}
                  onChange={e => onUpdateCard({ timeout: e.target.value })}
                  className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20"
                  placeholder="e.g., 5 days"
                />
              </div>
            </div>
          </div>
        )}

        {/* Assigned To */}
        <div>
          <label className="text-[11px] font-medium text-muted-foreground block mb-1">Assigned To</label>
          <select
            value={card.assignedTo || 'end-user'}
            onChange={e => onUpdateCard({ assignedTo: e.target.value as Card['assignedTo'] })}
            className="w-full px-3 py-2 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="end-user">End User</option>
            <option value="agent">Agent</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {/* Behavior */}
        <div className="pt-2 border-t border-border">
          <h4 className="text-[12px] font-semibold mb-3">Behavior</h4>
          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[12px]">Required</span>
              <button
                onClick={() => onUpdateCard({ required: !card.required })}
                className={`w-9 h-5 rounded-full transition-colors relative ${card.required ? 'bg-primary' : 'bg-muted'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white shadow-sm absolute top-0.5 transition-all ${card.required ? 'left-[18px]' : 'left-0.5'}`} />
              </button>
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[12px]">Blocking</span>
              <button
                onClick={() => onUpdateCard({ blocking: !card.blocking })}
                className={`w-9 h-5 rounded-full transition-colors relative ${card.blocking ? 'bg-primary' : 'bg-muted'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white shadow-sm absolute top-0.5 transition-all ${card.blocking ? 'left-[18px]' : 'left-0.5'}`} />
              </button>
            </label>
          </div>
        </div>

        {/* Visibility */}
        <div className="pt-2 border-t border-border">
          <h4 className="text-[12px] font-semibold mb-3">Visibility</h4>
          <div className="space-y-2">
            {(['end-user', 'agent', 'admin'] as const).map(role => {
              const isVisible = card.visibility?.visibleTo?.includes(role) ?? true;
              return (
                <label key={role} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={() => {
                      const visibleTo = card.visibility?.visibleTo || ['end-user', 'agent', 'admin'];
                      const updated = isVisible ? visibleTo.filter(r => r !== role) : [...visibleTo, role];
                      onUpdateCard({ visibility: { ...card.visibility, visibleTo: updated } });
                    }}
                    className="w-3.5 h-3.5 rounded border-border accent-primary"
                  />
                  <span className="text-[12px] capitalize">{role.replace('-', ' ')}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
