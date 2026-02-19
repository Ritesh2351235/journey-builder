import { useState, useEffect } from 'react'
import { X, Trash2, ChevronDown, Loader2, FileText } from 'lucide-react'
import type { Card, Phase } from '@/types/journey'
import { getCardTypeInfo } from '@/data/card-types'
import { useZendeskForms } from '@/hooks/useZendeskForms'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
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

const FIELD_TYPE_LABELS: Record<string, string> = {
  text: 'Text',
  textarea: 'Multi-line Text',
  tagger: 'Dropdown',
  date: 'Date',
  integer: 'Number',
  decimal: 'Decimal',
  checkbox: 'Checkbox',
  regexp: 'Regex',
  multiselect: 'Multi-select',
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
  const [loadingFields, setLoadingFields] = useState(false)
  const { forms, loadingForms, fetchForms, fetchFormFields, isZendesk } = useZendeskForms()

  // Fetch forms when component mounts and card type is 'form'
  useEffect(() => {
    if (card.type === 'form' && forms.length === 0) {
      fetchForms()
    }
  }, [card.type])

  const handleFormSelect = async (formId: string) => {
    if (!formId) {
      onUpdateCard({ formId: undefined, formName: undefined, formFields: undefined })
      return
    }

    setLoadingFields(true)
    try {
      const { fields, formName } = await fetchFormFields(formId)
      onUpdateCard({ formId, formName, formFields: fields })
    } catch (err) {
      console.error('Failed to fetch form fields:', err)
    } finally {
      setLoadingFields(false)
    }
  }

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

          {/* Form Card: Zendesk Form Selector */}
          {card.type === 'form' && (
            <>
              <Separator />
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[12px] font-bold tracking-tight">Zendesk Form</h4>
                  {isZendesk && (
                    <Badge variant="success" size="xs">Live</Badge>
                  )}
                </div>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Select Ticket Form</Label>
                    {loadingForms ? (
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-muted/50 border border-border/50">
                        <Loader2 className="w-3.5 h-3.5 text-muted-foreground animate-spin" />
                        <span className="text-[11px] text-muted-foreground">Loading forms...</span>
                      </div>
                    ) : (
                      <SelectWrapper
                        value={card.formId || ''}
                        onChange={e => handleFormSelect((e.target as HTMLSelectElement).value)}
                      >
                        <option value="">Choose a Zendesk form...</option>
                        {forms.map(form => (
                          <option key={form.id} value={form.id}>{form.display_name}</option>
                        ))}
                      </SelectWrapper>
                    )}
                    <p className="text-[10px] text-muted-foreground">
                      {isZendesk
                        ? 'Fetching forms from your Zendesk account'
                        : 'Using sample forms (connect to Zendesk for real data)'
                      }
                    </p>
                  </div>

                  {/* Loading state */}
                  {loadingFields && (
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-muted/50 border border-border/50">
                      <Loader2 className="w-3.5 h-3.5 text-muted-foreground animate-spin" />
                      <span className="text-[11px] text-muted-foreground">Fetching form fields...</span>
                    </div>
                  )}

                  {/* Form fields preview */}
                  {card.formId && card.formFields && !loadingFields && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="flex items-center gap-1.5">
                          <FileText className="w-3 h-3" />
                          Form Fields
                        </Label>
                        <Badge variant="secondary" size="xs">{card.formFields.length} fields</Badge>
                      </div>
                      <div className="rounded-lg border border-border overflow-hidden">
                        {card.formFields.map((field, idx) => (
                          <div
                            key={field.id}
                            className={`flex items-center gap-2.5 px-3 py-2 ${
                              idx !== card.formFields!.length - 1 ? 'border-b border-border/50' : ''
                            }`}
                          >
                            <div className="flex-1 min-w-0">
                              <span className="text-[11px] font-semibold block truncate">{field.title}</span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[9px] text-muted-foreground">{FIELD_TYPE_LABELS[field.type] || field.type}</span>
                                {field.options && (
                                  <span className="text-[9px] text-muted-foreground">({field.options.length} options)</span>
                                )}
                              </div>
                            </div>
                            {field.required && (
                              <Badge variant="destructive" size="xs" className="flex-shrink-0">Required</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Assigned To */}
          <Separator />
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
