import type { Phase } from '../types';

function uid() {
  return 'id-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

export interface JourneyTemplate {
  id: string;
  name: string;
  description: string;
  industry: string;
  complexity: 'Simple' | 'Moderate' | 'Complex';
  phases: Phase[];
}

const v = (roles: ('end-user' | 'agent' | 'admin')[]) => ({
  visibleTo: roles,
  readOnly: false,
});

export const TEMPLATES: JourneyTemplate[] = [
  {
    id: 'employee-onboarding',
    name: 'Employee Onboarding',
    description: 'Standard employee onboarding with HR documentation and manager approval',
    industry: 'HR',
    complexity: 'Simple',
    phases: [
      {
        id: uid(), name: 'Welcome & Documentation', description: 'Complete required HR forms and paperwork',
        type: 'manual', color: 'action', icon: 'users',
        cards: [
          { id: uid(), type: 'information', title: 'Welcome to the Team!', description: 'We are excited to have you join us. Please complete the following onboarding tasks.', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
          { id: uid(), type: 'data-collection', title: 'Personal Information', description: 'Provide emergency contacts, tax forms, and direct deposit details', assignedTo: 'end-user', required: true, blocking: true, dueDate: '', visibility: v(['end-user', 'agent', 'admin']) },
          { id: uid(), type: 'task', title: 'Read Employee Handbook', description: 'Review company policies and procedures', assignedTo: 'end-user', required: true, blocking: false, dueDate: '', visibility: v(['end-user']) },
        ],
        completionRules: [{ id: uid(), description: 'Documentation completed', condition: 'cards.allRequired.completed' }],
        logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 0,
      },
      {
        id: uid(), name: 'Manager Approval', description: 'Manager reviews and approves new hire documentation',
        type: 'manual', color: 'decision', icon: 'check-circle',
        cards: [
          { id: uid(), type: 'approval', title: 'Manager Sign-off', description: 'Review and approve employee documentation', assignedTo: 'admin', required: true, blocking: true, dueDate: '', approvalRule: 'single', visibility: v(['agent', 'admin']) },
        ],
        completionRules: [{ id: uid(), description: 'Manager approved', condition: 'cards.approval.completed' }],
        logicRules: [], visibility: v(['agent', 'admin']), order: 1,
      },
      {
        id: uid(), name: 'Training & Setup', description: 'Complete required training and IT setup',
        type: 'manual', color: 'success', icon: 'star',
        cards: [
          { id: uid(), type: 'task', title: 'Complete Training Modules', description: 'Finish all required onboarding training', assignedTo: 'end-user', required: true, blocking: false, dueDate: '5 days', visibility: v(['end-user', 'agent', 'admin']) },
          { id: uid(), type: 'calendar', title: 'IT Setup Meeting', description: 'Schedule meeting with IT for equipment setup', assignedTo: 'end-user', required: true, blocking: false, dueDate: '', visibility: v(['end-user', 'agent']) },
          { id: uid(), type: 'survey', title: 'Onboarding Feedback', description: 'Share your onboarding experience', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
        ],
        completionRules: [{ id: uid(), description: 'Onboarding complete', condition: 'cards.allRequired.completed' }],
        logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 2,
      },
    ],
  },
  {
    id: 'resell-agreement',
    name: 'Resell Agreement Journey',
    description: 'Complete reseller partner agreement and approval workflow',
    industry: 'Channel Sales',
    complexity: 'Moderate',
    phases: [
      {
        id: uid(), name: 'Application Submission', description: 'Partner submits initial reseller application',
        type: 'manual', color: 'neutral', icon: 'file-text',
        cards: [
          { id: uid(), type: 'information', title: 'Welcome to Partner Program', description: 'Thank you for your interest in becoming a reseller partner', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
          { id: uid(), type: 'data-collection', title: 'Company Information', description: 'Provide your company details and contact information', assignedTo: 'end-user', required: true, blocking: true, dueDate: '', visibility: v(['end-user', 'agent', 'admin']) },
          { id: uid(), type: 'task', title: 'Upload Business License', description: 'Upload a copy of your current business license', assignedTo: 'end-user', required: true, blocking: true, dueDate: '', visibility: v(['end-user', 'agent', 'admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 0,
      },
      {
        id: uid(), name: 'Business Review', description: 'Review partner application and qualifications',
        type: 'manual', color: 'decision', icon: 'shield',
        cards: [
          { id: uid(), type: 'task', title: 'Verify Partner Credentials', description: 'Review business license and company information', assignedTo: 'agent', required: true, blocking: true, dueDate: '3 days', visibility: v(['agent', 'admin']) },
          { id: uid(), type: 'approval', title: 'Partner Manager Approval', description: 'Approve or reject partner application', assignedTo: 'admin', required: true, blocking: true, dueDate: '5 days', approvalRule: 'single', visibility: v(['admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['agent', 'admin']), order: 1,
      },
      {
        id: uid(), name: 'Agreement Execution', description: 'Partner reviews and signs reseller agreement',
        type: 'manual', color: 'action', icon: 'file-text',
        cards: [
          { id: uid(), type: 'information', title: 'Congratulations!', description: 'Your application has been approved. Please review and sign the agreement below.', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
          { id: uid(), type: 'task', title: 'Review Reseller Agreement', description: 'Review terms and conditions', assignedTo: 'end-user', required: true, blocking: false, dueDate: '', visibility: v(['end-user']) },
          { id: uid(), type: 'task', title: 'Sign Agreement', description: 'Digitally sign the reseller agreement', assignedTo: 'end-user', required: true, blocking: true, dueDate: '14 days', visibility: v(['end-user', 'agent', 'admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 2,
      },
      {
        id: uid(), name: 'Partner Activation', description: 'Account setup and partner portal access',
        type: 'automated', color: 'automated', icon: 'zap',
        cards: [
          { id: uid(), type: 'information', title: 'Account Being Set Up', description: 'We are creating your partner portal account', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
          { id: uid(), type: 'action-flow', title: 'Create Partner Portal Account', description: 'Automated account creation', assignedTo: 'admin', required: false, blocking: false, dueDate: '', visibility: v(['admin']) },
          { id: uid(), type: 'information', title: 'Welcome to Partner Network!', description: 'Your partner portal is ready. Check your email for login credentials.', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 3,
      },
    ],
  },
  {
    id: 'support-escalation',
    name: 'Support Escalation',
    description: 'Customer support ticket escalation and resolution workflow',
    industry: 'Customer Support',
    complexity: 'Moderate',
    phases: [
      {
        id: uid(), name: 'Initial Triage', description: 'Assess and categorize the escalated issue',
        type: 'manual', color: 'warning', icon: 'target',
        cards: [
          { id: uid(), type: 'data-collection', title: 'Issue Details', description: 'Capture comprehensive issue information', assignedTo: 'agent', required: true, blocking: true, dueDate: '', visibility: v(['agent', 'admin']) },
          { id: uid(), type: 'task', title: 'Assign Priority Level', description: 'Determine urgency and impact', assignedTo: 'agent', required: true, blocking: false, dueDate: '', visibility: v(['agent', 'admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['agent', 'admin']), order: 0,
      },
      {
        id: uid(), name: 'Investigation', description: 'Deep dive into the issue',
        type: 'manual', color: 'action', icon: 'shield',
        cards: [
          { id: uid(), type: 'task', title: 'Root Cause Analysis', description: 'Investigate underlying cause', assignedTo: 'agent', required: true, blocking: false, dueDate: '2 days', visibility: v(['agent', 'admin']) },
          { id: uid(), type: 'information', title: 'Customer Update', description: 'We are investigating your issue and will provide updates.', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 1,
      },
      {
        id: uid(), name: 'Resolution', description: 'Implement solution and close ticket',
        type: 'manual', color: 'success', icon: 'check-circle',
        cards: [
          { id: uid(), type: 'task', title: 'Implement Fix', description: 'Apply the resolution', assignedTo: 'agent', required: true, blocking: true, dueDate: '', visibility: v(['agent', 'admin']) },
          { id: uid(), type: 'information', title: 'Resolution Summary', description: 'Your issue has been resolved.', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
          { id: uid(), type: 'survey', title: 'Customer Satisfaction', description: 'How was your support experience?', assignedTo: 'end-user', required: false, blocking: false, dueDate: '', visibility: v(['end-user']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 2,
      },
    ],
  },
];
