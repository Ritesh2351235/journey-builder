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
    description: 'Standard employee onboarding with HR documentation',
    industry: 'HR',
    complexity: 'Simple',
    phases: [
      {
        id: uid(), name: 'Welcome & Documentation', description: 'Complete required HR forms and paperwork',
        type: 'manual', color: 'action', icon: 'users',
        cards: [
          { id: uid(), type: 'information', title: 'Welcome to the Team!', description: 'We are excited to have you join us. Please complete the following onboarding steps.', visibility: v(['end-user']) },
          { id: uid(), type: 'form', title: 'Personal Information', description: 'Provide emergency contacts, tax forms, and direct deposit details', assignedTo: 'end-user', formId: 'form-2', formName: 'Employee Onboarding', visibility: v(['end-user', 'agent', 'admin']) },
        ],
        completionRules: [{ id: uid(), description: 'Documentation completed', condition: 'cards.allRequired.completed' }],
        logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 0,
      },
      {
        id: uid(), name: 'Training & Setup', description: 'Complete required training and IT setup',
        type: 'manual', color: 'success', icon: 'star',
        cards: [
          { id: uid(), type: 'information', title: 'Complete Training', description: 'Finish all required onboarding training modules', visibility: v(['end-user', 'agent', 'admin']) },
          { id: uid(), type: 'form', title: 'IT Equipment Request', description: 'Request your equipment and software access', assignedTo: 'end-user', formId: 'form-3', formName: 'IT Support Request', visibility: v(['end-user', 'agent']) },
        ],
        completionRules: [{ id: uid(), description: 'Onboarding complete', condition: 'cards.allRequired.completed' }],
        logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 1,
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
          { id: uid(), type: 'information', title: 'Welcome to Partner Program', description: 'Thank you for your interest in becoming a reseller partner', visibility: v(['end-user']) },
          { id: uid(), type: 'form', title: 'Company Information', description: 'Provide your company details and contact information', assignedTo: 'end-user', formId: 'form-4', formName: 'Partner Application', visibility: v(['end-user', 'agent', 'admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 0,
      },
      {
        id: uid(), name: 'Business Review', description: 'Review partner application and qualifications',
        type: 'manual', color: 'decision', icon: 'shield',
        cards: [
          { id: uid(), type: 'information', title: 'Review Application', description: 'Review business license and company information', visibility: v(['agent', 'admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['agent', 'admin']), order: 1,
      },
      {
        id: uid(), name: 'Agreement Execution', description: 'Partner reviews and signs reseller agreement',
        type: 'manual', color: 'action', icon: 'file-text',
        cards: [
          { id: uid(), type: 'information', title: 'Congratulations!', description: 'Your application has been approved. Please review and sign the agreement below.', visibility: v(['end-user']) },
          { id: uid(), type: 'information', title: 'Review Agreement', description: 'Review terms and conditions', visibility: v(['end-user']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 2,
      },
      {
        id: uid(), name: 'Partner Activation', description: 'Account setup and partner portal access',
        type: 'automated', color: 'automated', icon: 'zap',
        cards: [
          { id: uid(), type: 'information', title: 'Account Being Set Up', description: 'We are creating your partner portal account', visibility: v(['end-user']) },
          { id: uid(), type: 'information', title: 'Welcome to Partner Network!', description: 'Your partner portal is ready. Check your email for login credentials.', visibility: v(['end-user']) },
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
          { id: uid(), type: 'form', title: 'Issue Details', description: 'Capture comprehensive issue information', assignedTo: 'agent', formId: 'form-1', formName: 'General Inquiry', visibility: v(['agent', 'admin']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['agent', 'admin']), order: 0,
      },
      {
        id: uid(), name: 'Investigation', description: 'Deep dive into the issue',
        type: 'manual', color: 'action', icon: 'shield',
        cards: [
          { id: uid(), type: 'information', title: 'Investigation in Progress', description: 'Investigating the root cause', visibility: v(['agent', 'admin']) },
          { id: uid(), type: 'information', title: 'Customer Update', description: 'We are investigating your issue and will provide updates.', visibility: v(['end-user']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 1,
      },
      {
        id: uid(), name: 'Resolution', description: 'Implement solution and close ticket',
        type: 'manual', color: 'success', icon: 'check-circle',
        cards: [
          { id: uid(), type: 'information', title: 'Resolution Summary', description: 'Your issue has been resolved.', visibility: v(['end-user']) },
          { id: uid(), type: 'form', title: 'Customer Feedback', description: 'How was your support experience?', assignedTo: 'end-user', formId: 'form-5', formName: 'Feedback & Complaints', visibility: v(['end-user']) },
        ],
        completionRules: [], logicRules: [], visibility: v(['end-user', 'agent', 'admin']), order: 2,
      },
    ],
  },
];
