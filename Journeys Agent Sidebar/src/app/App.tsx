import { useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Eye, Route, Edit3, X } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { ApprovalCard } from '@/app/components/approval-card';
import { TaskListCard } from '@/app/components/task-list-card';
import { SurveyCard } from '@/app/components/survey-card';
import { FormCard } from '@/app/components/form-card';
import { CalendarCard } from '@/app/components/calendar-card';
import { AutomationCard } from '@/app/components/automation-card';
import { NotifyCard } from '@/app/components/notify-card';
import { DocumentSigningCard } from '@/app/components/document-signing-card';
import { AssetDeliveryCard } from '@/app/components/asset-delivery-card';
import { CardWrapper } from '@/app/components/card-wrapper';
import { ConfirmationModal } from '@/app/components/confirmation-modal';
import { FloatingActionButton } from '@/app/components/floating-action-button';
import { DraggableCardWrapper } from '@/app/components/draggable-card-wrapper';
import { CardTypeModal } from '@/app/components/card-type-modal';
import { PhasedTimelineModal } from '@/app/components/phased-timeline-modal';

// Define card item type
interface CardItem {
  id: string;
  component: JSX.Element;
}

// Define Journey types
interface Journey {
  id: string;
  name: string;
  phases: Phase[];
}

interface Phase {
  id: string;
  name: string;
  cards: CardItem[];
}

// Helper function to generate unique IDs
let cardIdCounter = 1000;
const generateCardId = () => `card-${cardIdCounter++}`;

// Helper function to determine if a card can be pushed to timeline
const canCardBePushed = (component: JSX.Element): boolean => {
  const componentType = component.type;
  const componentName = typeof componentType === 'function' ? componentType.name : '';
  
  // Define which card types are agent-only (cannot be pushed)
  const agentOnlyCards = ['AutomationCard'];
  
  return !agentOnlyCards.includes(componentName);
};

// Helper function to create new cards
const createNewCard = (type: string): CardItem => {
  const id = generateCardId();
  
  switch (type) {
    case 'tasks':
      return {
        id,
        component: (
          <TaskListCard
            key={id}
            id={id}
            title="New Task List"
            description="Add tasks and track progress."
            assignee="You"
            timestamp="Just now"
            details={[
              { label: 'Due Date', value: 'Set a date' },
              { label: 'Priority', value: 'Medium' },
            ]}
            initialTasks={[
              { id: `${id}-task-1`, title: 'New task', completed: false },
            ]}
          />
        ),
      };
    
    case 'approvals':
      return {
        id,
        component: (
          <ApprovalCard
            key={id}
            id={id}
            title="New Approval Request"
            description="Define what requires approval and who should approve it."
            requester="You"
            timestamp="Just now"
            details={[
              { label: 'Approver', value: 'To be assigned' },
              { label: 'Status', value: 'Draft' },
            ]}
            onStatusChange={(id, status) => console.log(`Card ${id}: ${status}`)}
            isDefinitionOnly={true}
          />
        ),
      };
    
    case 'notifications':
      return {
        id,
        component: (
          <NotifyCard
            key={id}
            id={id}
            title="New Notification"
            message="This is a new notification message."
            sender="System"
            timestamp="Just now"
            actionLabel="View Details"
            actionLink="#"
            onViewed={(id) => console.log(`Notification ${id} viewed`)}
          />
        ),
      };
    
    case 'broadcast':
      return {
        id,
        component: (
          <NotifyCard
            key={id}
            id={id}
            title="New Broadcast Message"
            message="This is a broadcast message to all users."
            sender="Admin"
            timestamp="Just now"
            actionLabel="Read More"
            actionLink="#"
            onViewed={(id) => console.log(`Broadcast ${id} viewed`)}
          />
        ),
      };
    
    case 'survey':
      return {
        id,
        component: (
          <SurveyCard
            key={id}
            id={id}
            title="New Survey"
            description="Collect feedback with this survey."
            requester="You"
            timestamp="Just now"
            question="How would you rate this?"
            details={[
              { label: 'Survey Type', value: 'Feedback' },
              { label: 'Estimated Time', value: '1 minute' },
            ]}
            onRatingChange={(id, rating) => console.log(`Survey ${id}: ${rating} stars`)}
          />
        ),
      };
    
    case 'form':
      return {
        id,
        component: (
          <FormCard
            key={id}
            id={id}
            title="New Form"
            description="Collect information with this form."
            requester="You"
            timestamp="Just now"
            fieldLabel="Enter your response"
            fieldPlaceholder="Type here..."
            details={[
              { label: 'Category', value: 'General' },
              { label: 'Required', value: 'No' },
            ]}
            onFormSubmit={(id, value) => console.log(`Form ${id} submitted: ${value}`)}
          />
        ),
      };
    
    case 'calendar':
      return {
        id,
        component: (
          <CalendarCard
            key={id}
            id={id}
            title="New Calendar Event"
            description="Schedule a meeting or event."
            organizer="You"
            timestamp="Just now"
            eventDate="TBD"
            eventTime="TBD"
            location="To be determined"
            attendees={0}
            calendarLink="https://calendar.google.com"
            details={[
              { label: 'Meeting Type', value: 'TBD' },
              { label: 'Duration', value: 'TBD' },
            ]}
            onOpened={(id) => console.log(`Calendar ${id} opened`)}
          />
        ),
      };
    
    case 'automation':
      return {
        id,
        component: (
          <AutomationCard
            key={id}
            id={id}
            title="New Automation Event"
            description="Automated action in third-party system."
            automationType="System Automation"
            thirdPartySystem="External System"
            timestamp="Just now"
            status="success"
            eventDetails={[
              { label: 'Action', value: 'Automated process' },
              { label: 'Status', value: 'Completed' },
            ]}
            viewLink="#"
            onViewed={(id) => console.log(`Automation ${id} viewed`)}
          />
        ),
      };
    
    case 'document-signing':
      return {
        id,
        component: (
          <DocumentSigningCard
            key={id}
            id={id}
            title="New Document Signing Request"
            description="Please review and sign this document."
            documentName="Document.pdf"
            requester="You"
            timestamp="Just now"
            details={[
              { label: 'Document Type', value: 'General' },
              { label: 'Pages', value: 'TBD' },
            ]}
            onSign={(id) => console.log(`Document ${id} signed`)}
          />
        ),
      };
    
    case 'asset-delivery':
      return {
        id,
        component: (
          <AssetDeliveryCard
            key={id}
            id={id}
            title="New Asset Delivery"
            description="Track the delivery of your asset."
            assetName="Asset Name"
            requester="You"
            timestamp="Just now"
            currentStage="ordered"
            trackingNumber="TBD"
            details={[
              { label: 'Order Date', value: 'Just now' },
              { label: 'Est. Delivery', value: 'TBD' },
            ]}
          />
        ),
      };
    
    case 'other':
      return {
        id,
        component: (
          <div key={id} className="border border-gray-200 rounded-lg shadow-sm bg-white p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full flex items-center gap-1.5">
                    Custom Card
                  </span>
                  <span className="text-xs text-gray-500">Just now</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Other Card Type</h3>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              This is a placeholder for a custom card type. You can customize this to fit your specific needs.
            </p>
            <div className="bg-gray-50 rounded-md p-3 space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Type:</span>
                <span className="text-gray-900 font-medium">Custom</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Status:</span>
                <span className="text-gray-900 font-medium">Draft</span>
              </div>
            </div>
          </div>
        ),
      };
    
    default:
      return {
        id,
        component: <div key={id}>Unknown card type</div>,
      };
  }
};

// Mock journey data with CardItem structure
const initialJourneys: Journey[] = [
  {
    id: 'journey-1',
    name: 'Employee Onboarding',
    phases: [
      {
        id: 'phase-1',
        name: 'Welcome & Setup',
        cards: [
          {
            id: 'notify-1',
            component: (
              <NotifyCard
                key="notify-1"
                id="notify-1"
                title="Welcome to the Team!"
                message="We're excited to have you join us! Join our Slack channel to connect with your teammates."
                sender="People Operations"
                timestamp="30m"
                actionLabel="Join Slack Channel"
                actionLink="https://slack.com"
                onViewed={(id) => console.log(`Notification ${id} viewed`)}
              />
            ),
          },
          {
            id: 'form-1',
            component: (
              <FormCard
                key="form-1"
                id="form-1"
                title="Confirm Personal Information"
                description="Please verify the spelling of your last name for our records."
                requester="HR Department"
                timestamp="2h"
                fieldLabel="Confirm the spelling of your last name"
                fieldPlaceholder="Enter your last name"
                details={[
                  { label: 'Category', value: 'Personal Information' },
                  { label: 'Required', value: 'Yes' },
                ]}
                onFormSubmit={(id, value) => console.log(`Form ${id} submitted: ${value}`)}
              />
            ),
          },
        ],
      },
      {
        id: 'phase-2',
        name: 'Documentation',
        cards: [
          {
            id: 'document-1',
            component: (
              <DocumentSigningCard
                key="document-1"
                id="document-1"
                title="Employee Confidentiality Agreement"
                description="Please review and sign the confidentiality agreement."
                documentName="NDA_Agreement_2026.pdf"
                requester="Legal Department"
                timestamp="4h"
                details={[
                  { label: 'Document Type', value: 'NDA' },
                  { label: 'Pages', value: '5' },
                  { label: 'Valid Until', value: 'January 22, 2027' },
                ]}
                onSign={(id) => console.log(`Document ${id} signed`)}
              />
            ),
          },
          {
            id: 'approval-1',
            component: (
              <ApprovalCard
                key="approval-1"
                id="approval-1"
                title="Equipment Request"
                description="Request for MacBook Pro and accessories for your workstation."
                requester="IT Department"
                timestamp="3h"
                details={[
                  { label: 'Department', value: 'Engineering' },
                  { label: 'Total Cost', value: '$3,200' },
                ]}
                onStatusChange={(id, status) => console.log(`Card ${id}: ${status}`)}
              />
            ),
          },
        ],
      },
      {
        id: 'phase-3',
        name: 'Training & Tasks',
        cards: [
          {
            id: 'task-1',
            component: (
              <TaskListCard
                key="task-1"
                id="task-1"
                title="Onboarding Checklist"
                description="Complete all necessary tasks to get started."
                assignee="You"
                timestamp="5h"
                details={[
                  { label: 'Due Date', value: 'February 5, 2026' },
                  { label: 'Priority', value: 'High' },
                ]}
                initialTasks={[
                  { id: 'task-1-1', title: 'Complete security training', completed: true },
                  { id: 'task-1-2', title: 'Set up development environment', completed: false },
                  { id: 'task-1-3', title: 'Meet with team lead', completed: false },
                ]}
              />
            ),
          },
          {
            id: 'calendar-1',
            component: (
              <CalendarCard
                key="calendar-1"
                id="calendar-1"
                title="New Hire Orientation"
                description="Join us for an overview of company culture and processes."
                organizer="Jessica Martinez"
                timestamp="6h"
                eventDate="Monday, February 3, 2026"
                eventTime="10:00 AM - 11:30 AM EST"
                location="Conference Room A / Virtual"
                attendees={8}
                calendarLink="https://calendar.google.com"
                details={[
                  { label: 'Meeting Type', value: 'Hybrid' },
                  { label: 'Duration', value: '90 minutes' },
                ]}
                onOpened={(id) => console.log(`Calendar ${id} opened`)}
              />
            ),
          },
        ],
      },
      {
        id: 'phase-4',
        name: 'Equipment & Feedback',
        cards: [
          {
            id: 'asset-1',
            component: (
              <AssetDeliveryCard
                key="asset-1"
                id="asset-1"
                title="MacBook Pro Delivery"
                description="Your requested MacBook Pro has been ordered and is on its way."
                assetName="MacBook Pro 16-inch M3 Max"
                requester="IT Department"
                timestamp="3d"
                currentStage="in-transit"
                trackingNumber="1Z999AA10123456784"
                details={[
                  { label: 'Order Date', value: 'January 19, 2026' },
                  { label: 'Est. Delivery', value: 'January 24, 2026' },
                ]}
              />
            ),
          },
          {
            id: 'survey-1',
            component: (
              <SurveyCard
                key="survey-1"
                id="survey-1"
                title="Onboarding Experience Feedback"
                description="We'd love to hear about your onboarding experience."
                requester="People Operations"
                timestamp="1d"
                question="How would you rate your onboarding experience?"
                details={[
                  { label: 'Survey Type', value: 'Onboarding Feedback' },
                  { label: 'Estimated Time', value: '1 minute' },
                ]}
                onRatingChange={(id, rating) => console.log(`Survey ${id}: ${rating} stars`)}
              />
            ),
          },
        ],
      },
    ],
  },
  {
    id: 'journey-2',
    name: 'Product Launch',
    phases: [
      {
        id: 'phase-1',
        name: 'Planning',
        cards: [
          {
            id: 'approval-2',
            component: (
              <ApprovalCard
                key="approval-2"
                id="approval-2"
                title="Budget Increase Request"
                description="Request to increase Q1 marketing budget by $50,000 to support new product launch campaign."
                requester="Sarah Johnson"
                timestamp="3h"
                details={[
                  { label: 'Department', value: 'Marketing' },
                  { label: 'Amount', value: '$50,000' },
                  { label: 'Priority', value: 'High' },
                ]}
                onStatusChange={(id, status) => console.log(`Card ${id}: ${status}`)}
              />
            ),
          },
          {
            id: 'task-2',
            component: (
              <TaskListCard
                key="task-2"
                id="task-2"
                title="Launch Planning Tasks"
                description="Complete all necessary planning tasks."
                assignee="Michael Chen"
                timestamp="5h"
                details={[
                  { label: 'Due Date', value: 'February 15, 2026' },
                  { label: 'Project', value: 'Product Launch' },
                ]}
                initialTasks={[
                  { id: 'task-2-1', title: 'Define target audience', completed: true },
                  { id: 'task-2-2', title: 'Create marketing strategy', completed: false },
                  { id: 'task-2-3', title: 'Set launch date', completed: false },
                ]}
              />
            ),
          },
        ],
      },
      {
        id: 'phase-2',
        name: 'Execution',
        cards: [
          {
            id: 'automation-1',
            component: (
              <AutomationCard
                key="automation-1"
                id="automation-1"
                title="Campaign Created in HubSpot"
                description="Marketing campaign has been automatically created in HubSpot."
                automationType="Marketing Automation"
                thirdPartySystem="HubSpot"
                timestamp="1h"
                status="success"
                eventDetails={[
                  { label: 'Campaign Name', value: 'Q1 Product Launch' },
                  { label: 'Target Audience', value: '50,000 contacts' },
                ]}
                viewLink="https://hubspot.com"
                onViewed={(id) => console.log(`Automation ${id} viewed`)}
              />
            ),
          },
          {
            id: 'calendar-2',
            component: (
              <CalendarCard
                key="calendar-2"
                id="calendar-2"
                title="Product Launch Event"
                description="Join us for the official product launch event."
                organizer="Marketing Team"
                timestamp="2d"
                eventDate="Friday, February 28, 2026"
                eventTime="2:00 PM - 4:00 PM EST"
                location="Main Auditorium / Livestream"
                attendees={150}
                calendarLink="https://calendar.google.com"
                details={[
                  { label: 'Meeting Type', value: 'Hybrid' },
                  { label: 'Duration', value: '2 hours' },
                ]}
                onOpened={(id) => console.log(`Calendar ${id} opened`)}
              />
            ),
          },
        ],
      },
    ],
  },
  {
    id: 'journey-3',
    name: 'IT Support Request',
    phases: [
      {
        id: 'phase-1',
        name: 'Request Submitted',
        cards: [
          {
            id: 'notify-2',
            component: (
              <NotifyCard
                key="notify-2"
                id="notify-2"
                title="Support Ticket Created"
                message="Your IT support request has been received. A technician will be assigned shortly."
                sender="IT Support"
                timestamp="15m"
                actionLabel="View Ticket"
                actionLink="https://support.company.com"
                onViewed={(id) => console.log(`Notification ${id} viewed`)}
              />
            ),
          },
        ],
      },
      {
        id: 'phase-2',
        name: 'In Progress',
        cards: [
          {
            id: 'automation-2',
            component: (
              <AutomationCard
                key="automation-2"
                id="automation-2"
                title="Software Provisioned Successfully"
                description="Your requested software access has been automatically provisioned."
                automationType="Provisioning"
                thirdPartySystem="Okta"
                timestamp="1h"
                status="success"
                eventDetails={[
                  { label: 'Application', value: 'Adobe Creative Cloud' },
                  { label: 'Access Level', value: 'Full Access' },
                ]}
                viewLink="https://okta.com"
                onViewed={(id) => console.log(`Automation ${id} viewed`)}
              />
            ),
          },
        ],
      },
      {
        id: 'phase-3',
        name: 'Resolved',
        cards: [
          {
            id: 'survey-2',
            component: (
              <SurveyCard
                key="survey-2"
                id="survey-2"
                title="IT Support Feedback"
                description="How was your support experience?"
                requester="IT Support"
                timestamp="1d"
                question="How would you rate the support you received?"
                details={[
                  { label: 'Ticket', value: '#12345' },
                  { label: 'Estimated Time', value: '30 seconds' },
                ]}
                onRatingChange={(id, rating) => console.log(`Survey ${id}: ${rating} stars`)}
              />
            ),
          },
        ],
      },
    ],
  },
];

function App() {
  const [selectedJourney, setSelectedJourney] = useState<Journey | null>(null);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [isJourneyApplied, setIsJourneyApplied] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [removedCardIds, setRemovedCardIds] = useState<Set<string>>(new Set());
  const [removedPhaseIds, setRemovedPhaseIds] = useState<Set<string>>(new Set());
  const [activatedPhaseIds, setActivatedPhaseIds] = useState<Set<string>>(new Set());
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const [isCardTypeModalOpen, setIsCardTypeModalOpen] = useState(false);
  const [isTimelinePreviewOpen, setIsTimelinePreviewOpen] = useState(false);
  const [phaseCards, setPhaseCards] = useState<Map<string, CardItem[]>>(new Map());

  const handleJourneySelect = (journey: Journey) => {
    setSelectedJourney(journey);
    setCurrentPhaseIndex(0);
    setIsJourneyApplied(false);
    setIsDropdownOpen(false);
  };

  const handleApplyJourney = () => {
    if (selectedJourney) {
      // Initialize phase cards from the journey
      const newPhaseCards = new Map<string, CardItem[]>();
      selectedJourney.phases.forEach((phase) => {
        newPhaseCards.set(phase.id, [...phase.cards]);
      });
      setPhaseCards(newPhaseCards);
      
      // Automatically activate the first phase
      if (selectedJourney.phases.length > 0) {
        const firstPhase = selectedJourney.phases[0];
        setActivatedPhaseIds(new Set([firstPhase.id]));
        console.log(`Phase ${firstPhase.name} activated and pushed to timeline`);
      }
    }
    setIsJourneyApplied(true);
    toast.success('Journey applied successfully!');
  };

  const handleChangeJourney = () => {
    setIsConfirmationModalOpen(true);
  };

  const handleConfirmChangeJourney = () => {
    setIsJourneyApplied(false);
    setPhaseCards(new Map());
    setRemovedCardIds(new Set());
    setRemovedPhaseIds(new Set());
    toast.success('Journey removed. You can now select a new journey.');
    setIsConfirmationModalOpen(false);
  };

  const handlePreviousPhase = () => {
    if (currentPhaseIndex > 0) {
      setCurrentPhaseIndex(currentPhaseIndex - 1);
    }
  };

  const handleNextPhase = () => {
    if (selectedJourney && currentPhaseIndex < selectedJourney.phases.length - 1) {
      setCurrentPhaseIndex(currentPhaseIndex + 1);
    }
  };

  const handleRemovePhase = () => {
    if (!selectedJourney || !currentPhase) return;
    
    const newRemovedPhaseIds = new Set([...removedPhaseIds, currentPhase.id]);
    setRemovedPhaseIds(newRemovedPhaseIds);
    
    // Find the next non-removed phase
    const activePhases = selectedJourney.phases.filter(
      (phase) => !newRemovedPhaseIds.has(phase.id)
    );
    
    if (activePhases.length > 0) {
      // Try to navigate to the next phase, or previous, or first available
      let nextIndex = currentPhaseIndex;
      
      // Try next phases
      for (let i = currentPhaseIndex + 1; i < selectedJourney.phases.length; i++) {
        if (!newRemovedPhaseIds.has(selectedJourney.phases[i].id)) {
          nextIndex = i;
          break;
        }
      }
      
      // If no next phase found, try previous phases
      if (nextIndex === currentPhaseIndex) {
        for (let i = currentPhaseIndex - 1; i >= 0; i--) {
          if (!newRemovedPhaseIds.has(selectedJourney.phases[i].id)) {
            nextIndex = i;
            break;
          }
        }
      }
      
      setCurrentPhaseIndex(nextIndex);
      toast.success('Phase removed!');
    } else {
      toast.error('Cannot remove the last phase!');
      setRemovedPhaseIds(removedPhaseIds); // Revert
    }
  };

  const handleMenuItemClick = (itemId: string) => {
    if (!selectedJourney) return;
    
    // If "other" is clicked, open the modal instead of creating a card
    if (itemId === 'other') {
      setIsCardTypeModalOpen(true);
      return;
    }
    
    const currentPhase = selectedJourney.phases[currentPhaseIndex];
    const newCard = createNewCard(itemId);
    
    // Add the new card to the current phase
    setPhaseCards((prev) => {
      const newMap = new Map(prev);
      const currentCards = newMap.get(currentPhase.id) || [];
      newMap.set(currentPhase.id, [...currentCards, newCard]);
      return newMap;
    });
    
    toast.success(`New ${itemId} card added!`);
  };

  const handleSelectCardType = (cardType: string) => {
    if (!selectedJourney) return;
    
    const currentPhase = selectedJourney.phases[currentPhaseIndex];
    const newCard = createNewCard(cardType);
    
    // Add the new card to the current phase
    setPhaseCards((prev) => {
      const newMap = new Map(prev);
      const currentCards = newMap.get(currentPhase.id) || [];
      newMap.set(currentPhase.id, [...currentCards, newCard]);
      return newMap;
    });
    
    toast.success(`New ${cardType} card added!`);
  };

  const moveCard = useCallback((dragIndex: number, hoverIndex: number) => {
    if (!selectedJourney) return;
    
    const currentPhase = selectedJourney.phases[currentPhaseIndex];
    setPhaseCards((prev) => {
      const newMap = new Map(prev);
      const currentCards = [...(newMap.get(currentPhase.id) || [])];
      
      const [removed] = currentCards.splice(dragIndex, 1);
      currentCards.splice(hoverIndex, 0, removed);
      
      newMap.set(currentPhase.id, currentCards);
      return newMap;
    });
  }, [selectedJourney, currentPhaseIndex]);

  // Get active (non-removed) phases
  const activePhases = selectedJourney?.phases.filter(
    (phase) => !removedPhaseIds.has(phase.id)
  ) || [];
  
  // Get the active phase index (position among non-removed phases)
  const activePhaseIndex = selectedJourney
    ? selectedJourney.phases
        .slice(0, currentPhaseIndex + 1)
        .filter((phase) => !removedPhaseIds.has(phase.id)).length - 1
    : 0;

  const currentPhase = selectedJourney?.phases[currentPhaseIndex];
  const currentCards = currentPhase ? phaseCards.get(currentPhase.id) || [] : [];

  const handleActivatePhase = () => {
    if (currentPhase) {
      setActivatedPhaseIds((prev) => {
        const newSet = new Set(prev);
        newSet.add(currentPhase.id);
        return newSet;
      });
      toast.success(`Phase "${currentPhase.name}" activated and cards pushed to timeline!`);
      console.log(`Phase ${currentPhase.name} activated and pushed to timeline`);
    }
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen w-[375px] bg-gray-50 flex flex-col mx-auto relative">
        <Toaster position="bottom-center" toastOptions={{ className: 'w-[343px]' }} />
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow-md flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">Journeys Agent</h1>
            <p className="text-xs text-blue-100 mt-0.5">Apply and Manage Journeys</p>
          </div>
          <button
            onClick={() => console.log('Edit Journeys clicked')}
            className="px-3 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Journeys
          </button>
        </div>

        {/* Journey Selection */}
        <div className="p-4 bg-white border-b border-gray-200">
          {/* Applied Badge with Journey Name */}
          {isJourneyApplied && selectedJourney && (
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-green-50 border border-green-200 rounded-md px-3 py-2 flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-xs font-medium text-green-700">{selectedJourney.name} Active</span>
              </div>
              <button
                onClick={() => setIsTimelinePreviewOpen(true)}
                className="px-3 py-2 text-xs font-medium text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                End-User View
              </button>
              <button
                onClick={handleChangeJourney}
                className="px-3 py-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors border border-blue-200"
              >
                Change
              </button>
            </div>
          )}

          {/* Journey Dropdown (shown when not applied) */}
          {!isJourneyApplied && (
            <>
              <label className="block text-xs font-medium text-gray-700 mb-2">
                Select Journey
              </label>
              <div className="relative">
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-sm hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <span className={selectedJourney ? 'text-gray-900' : 'text-gray-500'}>
                    {selectedJourney ? selectedJourney.name : 'Choose a journey...'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {/* Dropdown Menu */}
                {isDropdownOpen && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                    {initialJourneys.map((journey) => (
                      <button
                        key={journey.id}
                        onClick={() => handleJourneySelect(journey)}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                      >
                        {journey.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Apply Button */}
              {selectedJourney && (
                <button
                  onClick={handleApplyJourney}
                  className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Apply Journey
                </button>
              )}
            </>
          )}
        </div>

        {/* Phase Navigation */}
        {selectedJourney && isJourneyApplied && (
          <>
            <div className="bg-white border-b border-gray-200 px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={handlePreviousPhase}
                  disabled={currentPhaseIndex === 0}
                  className="p-1.5 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-gray-600" />
                </button>

                <div className="flex-1 text-center">
                  <div className="text-xs text-gray-500 mb-0.5">
                    Phase {activePhaseIndex + 1} of {activePhases.length}
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {currentPhase?.name}
                  </div>
                </div>

                <button
                  onClick={handleNextPhase}
                  disabled={currentPhaseIndex === selectedJourney.phases.length - 1}
                  className="p-1.5 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {/* Phase Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${((activePhaseIndex + 1) / activePhases.length) * 100}%`,
                  }}
                ></div>
              </div>
            </div>

            {/* Phase Status */}
            <div className="bg-white border-b border-gray-200 px-4 py-3">
              <div className="flex items-center justify-between">
                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
                  currentPhase && activatedPhaseIds.has(currentPhase.id)
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${
                    currentPhase && activatedPhaseIds.has(currentPhase.id) ? 'bg-green-500' : 'bg-gray-400'
                  }`}></div>
                  {currentPhase && activatedPhaseIds.has(currentPhase.id) ? 'Phase Activated • Cards Pushed to Timeline' : 'Phase Not Activated'}
                </div>
                {currentPhase && !activatedPhaseIds.has(currentPhase.id) ? (
                  <button
                    onClick={handleActivatePhase}
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5"
                    title="Activate this phase and push cards to timeline"
                  >
                    Activate Phase
                  </button>
                ) : (
                  <button
                    onClick={handleRemovePhase}
                    className="bg-red-50 hover:bg-red-100 text-red-600 px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5"
                    title="Remove this phase"
                  >
                    <X className="w-3.5 h-3.5" />
                    Remove Phase
                  </button>
                )}
              </div>
            </div>

            {/* Cards Container */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-4">
                {currentCards
                  .filter((cardItem) => !removedCardIds.has(cardItem.id))
                  .map((cardItem, index) => {
                    const canPush = canCardBePushed(cardItem.component);
                    
                    return (
                      <DraggableCardWrapper
                        key={cardItem.id}
                        id={cardItem.id}
                        index={index}
                        moveCard={moveCard}
                      >
                        <CardWrapper
                          canPush={canPush}
                          onRemove={() => {
                            toast.success('Card removed!');
                            console.log(`Removed card ${cardItem.id}`);
                            setRemovedCardIds((prev) => new Set([...prev, cardItem.id]));
                          }}
                        >
                          {cardItem.component}
                        </CardWrapper>
                      </DraggableCardWrapper>
                    );
                  })}
              </div>
            </div>
          </>
        )}

        {/* Empty State */}
        {(!selectedJourney || !isJourneyApplied) && (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Route className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">
                {!selectedJourney ? 'Select a Journey' : 'Apply Journey'}
              </h3>
              <p className="text-xs text-gray-500 max-w-xs">
                {!selectedJourney
                  ? 'Choose a journey from the dropdown above to get started.'
                  : 'Click "Apply Journey" to begin working through the phases.'}
              </p>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        <ConfirmationModal
          isOpen={isConfirmationModalOpen}
          title="Change Journey"
          message="Are you sure you want to change the journey? This will remove the previously started journey and all progress will be lost."
          confirmText="Change Journey"
          cancelText="Cancel"
          onConfirm={handleConfirmChangeJourney}
          onCancel={() => setIsConfirmationModalOpen(false)}
        />

        {/* Card Type Modal */}
        <CardTypeModal
          isOpen={isCardTypeModalOpen}
          onClose={() => setIsCardTypeModalOpen(false)}
          onSelectCardType={handleSelectCardType}
        />

        {/* Phased Timeline Preview Modal */}
        <PhasedTimelineModal
          isOpen={isTimelinePreviewOpen}
          onClose={() => setIsTimelinePreviewOpen(false)}
          journey={selectedJourney}
          currentPhaseIndex={currentPhaseIndex}
          phaseCards={phaseCards}
          removedCardIds={removedCardIds}
          removedPhaseIds={removedPhaseIds}
        />

        {/* Floating Action Button - Only show when journey is applied */}
        {isJourneyApplied && <FloatingActionButton onMenuItemClick={handleMenuItemClick} />}
      </div>
    </DndProvider>
  );
}

export default App;