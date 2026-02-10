import { useState } from 'react'
import { X, Sparkles, Zap } from 'lucide-react'
import type { Journey, Phase } from '@/types/journey'
import { generateId } from '@/lib/utils'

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

  if (!open) return null;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl shadow-xl w-[500px] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <h3 className="text-[15px] font-semibold">AI Journey Builder</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-[12px] font-medium text-muted-foreground block mb-1.5">Describe your journey</label>
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              rows={4}
              className="w-full px-3 py-2.5 text-[13px] border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-400 resize-none"
              placeholder="Describe what kind of journey you want to create..."
            />
          </div>

          <div>
            <p className="text-[11px] font-medium text-muted-foreground mb-2">Examples:</p>
            <div className="space-y-1.5">
              {EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(ex)}
                  className="w-full text-left flex items-start gap-2 p-2 rounded-md text-[11px] text-muted-foreground hover:bg-accent transition-colors"
                >
                  <Zap className="w-3 h-3 flex-shrink-0 mt-0.5 text-purple-500" />
                  <span>{ex}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || generating}
            className="w-full py-2.5 text-[13px] font-medium bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-md hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
          </button>
        </div>
      </div>
    </div>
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
