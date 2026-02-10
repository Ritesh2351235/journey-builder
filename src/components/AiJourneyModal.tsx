import { useState } from 'react'
import { Sparkles, Zap } from 'lucide-react'
import type { Journey, Phase } from '@/types/journey'
import { generateId } from '@/lib/utils'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

const EXAMPLES = [
  'Create an employee onboarding journey with document collection, IT setup, training modules, and manager approval',
  'Build a customer support escalation process with triage, investigation, manager review, and resolution phases',
  'Design a product return workflow including validation, return shipping label, inspection, and refund processing',
];

interface AiJourneyModalProps {
  open: boolean;
  onClose: () => void;
  onGenerate: (journey: Partial<Journey>) => void;
}

export function AiJourneyModal({ open, onClose, onGenerate }: AiJourneyModalProps) {
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    setGenerating(true);

    setTimeout(() => {
      const desc = prompt.toLowerCase();
      let phases: Phase[] = [];

      if (desc.includes('onboard')) {
        phases = [
          makePhase('Welcome & Documentation', 'Complete required forms', 'action', 'users', 0, [
            makeCard('information', 'Welcome!', 'We are excited to have you join us'),
            makeCard('data-collection', 'Personal Information', 'Provide your details', true, true),
            makeCard('task', 'Read Employee Handbook', 'Review company policies', true),
          ]),
          makePhase('IT Setup & Training', 'Equipment and training', 'automated', 'settings', 1, [
            makeCard('task', 'Complete Training', 'Finish required modules', true),
            makeCard('calendar', 'IT Setup Meeting', 'Schedule equipment setup', true),
          ]),
          makePhase('Manager Review', 'Final approval', 'decision', 'check-circle', 2, [
            makeCard('approval', 'Manager Sign-off', 'Review and approve', true, true),
          ]),
          makePhase('Onboarding Complete', 'Welcome aboard!', 'success', 'star', 3, [
            makeCard('survey', 'Onboarding Feedback', 'Share your experience'),
            makeCard('information', 'You\'re All Set!', 'Welcome to the team'),
          ]),
        ];
      } else if (desc.includes('support') || desc.includes('escalat')) {
        phases = [
          makePhase('Ticket Submission', 'Capture issue details', 'warning', 'target', 0, [
            makeCard('data-collection', 'Issue Details', 'Describe your issue', true, true),
          ]),
          makePhase('Investigation', 'Analyze the issue', 'action', 'shield', 1, [
            makeCard('task', 'Root Cause Analysis', 'Investigate the cause', true),
            makeCard('information', 'Customer Update', 'We are looking into it'),
          ]),
          makePhase('Resolution', 'Fix and close', 'success', 'check-circle', 2, [
            makeCard('task', 'Implement Fix', 'Apply the solution', true, true),
            makeCard('survey', 'Satisfaction Survey', 'Rate your experience'),
          ]),
        ];
      } else if (desc.includes('return') || desc.includes('refund')) {
        phases = [
          makePhase('Return Request', 'Submit return request', 'neutral', 'file-text', 0, [
            makeCard('data-collection', 'Return Reason', 'Why are you returning?', true, true),
          ]),
          makePhase('Validation', 'Verify eligibility', 'decision', 'shield', 1, [
            makeCard('task', 'Check Return Policy', 'Verify return window', true, true),
            makeCard('approval', 'Approve Return', 'Authorize the return', true, true),
          ]),
          makePhase('Shipping', 'Ship item back', 'action', 'rocket', 2, [
            makeCard('information', 'Shipping Label', 'Use the label provided'),
            makeCard('task', 'Ship Item', 'Send the item back', true, true),
          ]),
          makePhase('Refund', 'Process refund', 'success', 'check-circle', 3, [
            makeCard('information', 'Refund Processed', 'Your refund is on its way'),
          ]),
        ];
      } else {
        phases = [
          makePhase('Initiation', 'Start the process', 'neutral', 'rocket', 0, [
            makeCard('information', 'Welcome', 'Let\'s get started'),
            makeCard('data-collection', 'Initial Details', 'Provide required information', true, true),
          ]),
          makePhase('Processing', 'Work in progress', 'action', 'settings', 1, [
            makeCard('task', 'Complete Tasks', 'Finish required work', true),
          ]),
          makePhase('Review', 'Final review', 'decision', 'check-circle', 2, [
            makeCard('approval', 'Final Approval', 'Review and approve', true, true),
          ]),
          makePhase('Completion', 'All done', 'success', 'star', 3, [
            makeCard('information', 'Complete!', 'Process finished successfully'),
          ]),
        ];
      }

      onGenerate({
        name: prompt.length > 40 ? prompt.substring(0, 40) + '...' : prompt,
        description: prompt,
        phases,
      });
      setGenerating(false);
      setPrompt('');
      onClose();
    }, 1500);
  };

  return (
    <Dialog open={open} onOpenChange={open => { if (!open) { onClose(); setPrompt(''); setGenerating(false); } }}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <DialogTitle>AI Journey Builder</DialogTitle>
              <DialogDescription>Describe your journey and we'll generate it</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label>Describe your journey</Label>
            <Textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              rows={4}
              placeholder="Describe what kind of journey you want to create..."
              className="focus:ring-violet-200 focus:border-violet-400"
            />
          </div>

          <div>
            <p className="text-[11px] font-semibold text-muted-foreground mb-2">Examples</p>
            <div className="space-y-1.5">
              {EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(ex)}
                  className="w-full text-left flex items-start gap-2 p-2.5 rounded-lg text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground transition-all border border-transparent hover:border-border/50"
                >
                  <Zap className="w-3 h-3 flex-shrink-0 mt-0.5 text-violet-500" />
                  <span className="leading-relaxed">{ex}</span>
                </button>
              ))}
            </div>
          </div>

          <Button
            variant="gradient"
            className="w-full"
            onClick={handleGenerate}
            disabled={!prompt.trim() || generating}
          >
            {generating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Journey
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function makePhase(name: string, desc: string, color: string, icon: string, order: number, cards: any[]): Phase {
  return {
    id: generateId(),
    name, description: desc,
    type: 'manual' as const,
    color: color as any,
    icon: icon as any,
    order,
    cards,
    completionRules: [],
    logicRules: [],
    visibility: { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
    createdAt: new Date().toISOString(),
  };
}

function makeCard(type: string, title: string, desc: string, required = false, blocking = false) {
  return {
    id: generateId(),
    type: type as any,
    title, description: desc,
    assignedTo: 'end-user' as const,
    required, blocking,
    visibility: { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
  };
}
