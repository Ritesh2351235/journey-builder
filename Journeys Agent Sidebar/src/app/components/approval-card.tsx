import { useState } from 'react';
import { Check, X, Clock, User, FileText, ChevronDown, ChevronUp } from 'lucide-react';

export type ApprovalStatus = 'pending' | 'approved' | 'declined';

// Approval template types
export interface ApprovalTemplate {
  id: string;
  title: string;
  description: string;
  details: {
    label: string;
    value: string;
  }[];
}

// Pre-defined approval templates
const APPROVAL_TEMPLATES: ApprovalTemplate[] = [
  {
    id: 'budget-approval',
    title: 'Budget Approval',
    description: 'Request approval for budget allocation or expenses exceeding the authorized limit.',
    details: [
      { label: 'Approver', value: 'Finance Manager' },
      { label: 'Amount', value: '$0.00' },
      { label: 'Category', value: 'General' },
    ],
  },
  {
    id: 'equipment-request',
    title: 'Equipment Request Approval',
    description: 'Request approval for new equipment, hardware, or software purchases.',
    details: [
      { label: 'Approver', value: 'IT Manager' },
      { label: 'Equipment Type', value: 'Hardware' },
      { label: 'Estimated Cost', value: '$0.00' },
    ],
  },
  {
    id: 'time-off-request',
    title: 'Time Off Request',
    description: 'Request approval for vacation days, sick leave, or personal time off.',
    details: [
      { label: 'Approver', value: 'Direct Manager' },
      { label: 'Duration', value: '0 days' },
      { label: 'Type', value: 'Vacation' },
    ],
  },
  {
    id: 'hiring-approval',
    title: 'Hiring Approval',
    description: 'Request approval to begin the hiring process for a new position.',
    details: [
      { label: 'Approver', value: 'Department Head' },
      { label: 'Position', value: 'To be defined' },
      { label: 'Department', value: 'To be defined' },
    ],
  },
  {
    id: 'vendor-approval',
    title: 'Vendor/Contract Approval',
    description: 'Request approval for new vendor relationships or contract agreements.',
    details: [
      { label: 'Approver', value: 'Legal & Finance' },
      { label: 'Vendor Name', value: 'To be defined' },
      { label: 'Contract Value', value: '$0.00' },
    ],
  },
  {
    id: 'project-approval',
    title: 'Project Approval',
    description: 'Request approval to initiate a new project or major initiative.',
    details: [
      { label: 'Approver', value: 'Executive Team' },
      { label: 'Project Name', value: 'To be defined' },
      { label: 'Budget', value: '$0.00' },
    ],
  },
];

interface ApprovalCardProps {
  id: string;
  title: string;
  description: string;
  requester: string;
  requesterAvatar?: string;
  timestamp?: string;
  details?: {
    label: string;
    value: string;
  }[];
  onStatusChange?: (id: string, status: ApprovalStatus) => void;
  isDefinitionOnly?: boolean;
  initialTemplateId?: string;
}

export function ApprovalCard({
  id,
  title,
  description,
  requester,
  requesterAvatar,
  timestamp = '3h',
  details,
  onStatusChange,
  isDefinitionOnly = false,
  initialTemplateId,
}: ApprovalCardProps) {
  const [status, setStatus] = useState<ApprovalStatus>('pending');
  const [decidedAt, setDecidedAt] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(true);
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false);
  
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    initialTemplateId || APPROVAL_TEMPLATES[0].id
  );
  
  const getCurrentTemplate = () => {
    if (isDefinitionOnly) {
      return APPROVAL_TEMPLATES.find((t) => t.id === selectedTemplateId) || APPROVAL_TEMPLATES[0];
    }
    return null;
  };
  
  const currentTemplate = getCurrentTemplate();
  
  const displayTitle = isDefinitionOnly && currentTemplate ? currentTemplate.title : title;
  const displayDescription = isDefinitionOnly && currentTemplate ? currentTemplate.description : description;
  const displayDetails = isDefinitionOnly && currentTemplate ? currentTemplate.details : details;
  
  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    setIsTemplateDropdownOpen(false);
  };

  const handleApprove = () => {
    setStatus('approved');
    setDecidedAt(new Date().toLocaleString());
    onStatusChange?.(id, 'approved');
  };

  const handleDecline = () => {
    setStatus('declined');
    setDecidedAt(new Date().toLocaleString());
    onStatusChange?.(id, 'declined');
  };

  const getStatusConfig = () => {
    switch (status) {
      case 'approved':
        return {
          bgColor: 'bg-white',
          borderColor: 'border-gray-200',
          statusBg: 'bg-green-100',
          statusText: 'text-green-700',
          icon: <Check className="w-4 h-4" />,
          label: 'Approved',
        };
      case 'declined':
        return {
          bgColor: 'bg-white',
          borderColor: 'border-gray-200',
          statusBg: 'bg-red-100',
          statusText: 'text-red-700',
          icon: <X className="w-4 h-4" />,
          label: 'Declined',
        };
      default:
        return {
          bgColor: 'bg-white',
          borderColor: 'border-gray-200',
          statusBg: isDefinitionOnly ? 'bg-blue-100' : 'bg-amber-100',
          statusText: isDefinitionOnly ? 'text-blue-700' : 'text-amber-700',
          icon: <Clock className="w-4 h-4" />,
          label: isDefinitionOnly ? 'Draft' : 'Pending Approval',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className="border border-gray-200 rounded-lg shadow-sm bg-white">
      <div
        className={`p-4 border-b border-gray-200 ${isMinimized ? 'cursor-pointer hover:bg-gray-50' : ''}`}
        onClick={() => isMinimized && setIsMinimized(false)}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`${config.statusBg} ${config.statusText} text-xs px-2 py-0.5 rounded-full flex items-center gap-1.5`}
              >
                {config.icon}
                {config.label}
              </span>
              <span className="text-xs text-gray-500">{timestamp}</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">{displayTitle}</h3>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(!isMinimized);
            }}
            className="ml-2 p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            aria-label={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            )}
          </button>
        </div>

        {!isMinimized && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
              {requesterAvatar ? (
                <img
                  src={requesterAvatar}
                  alt={requester}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-blue-600" />
              )}
            </div>
            <span>Requested by {requester}</span>
          </div>
        )}
      </div>

      {!isMinimized && (
        <div className="p-4">
          {isDefinitionOnly && (
            <div className="mb-3">
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Approval Template
              </label>
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsTemplateDropdownOpen(!isTemplateDropdownOpen);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-sm hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                >
                  <span className="text-gray-900 truncate">{displayTitle}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0 ml-2" />
                </button>

                {isTemplateDropdownOpen && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                    {APPROVAL_TEMPLATES.map((template) => (
                      <button
                        key={template.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTemplateChange(template.id);
                        }}
                        className={`w-full text-left px-3 py-2 text-sm hover:bg-blue-50 focus:bg-blue-50 focus:outline-none transition-colors ${
                          template.id === selectedTemplateId ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-900'
                        }`}
                      >
                        {template.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 mb-3">
            <FileText className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700 leading-relaxed">{displayDescription}</p>
          </div>

          {displayDetails && displayDetails.length > 0 && (
            <div className="bg-gray-50 rounded-md p-3 mb-3 space-y-1.5">
              {displayDetails.map((detail, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{detail.label}:</span>
                  <span className="text-gray-900 font-medium">{detail.value}</span>
                </div>
              ))}
            </div>
          )}

          {status !== 'pending' && decidedAt && (
            <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Check className="w-4 h-4" />
                <span>
                  Decision made on {decidedAt}
                </span>
              </div>
            </div>
          )}

          {status === 'pending' && !isDefinitionOnly && (
            <div className="flex gap-3">
              <button
                onClick={handleApprove}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4" />
                Approve
              </button>
              <button
                onClick={handleDecline}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                <X className="w-4 h-4" />
                Decline
              </button>
            </div>
          )}

          {status !== 'pending' && (
            <div
              className={`${config.statusBg} ${config.statusText} p-3 rounded-md text-center`}
            >
              <div className="flex items-center justify-center gap-2">
                {config.icon}
                <span className="font-semibold">
                  {status === 'approved' ? 'This request has been approved' : 'This request has been declined'}
                </span>
              </div>
              <p className="text-sm opacity-90 mt-1">
                {status === 'declined' && 'The requester has been notified of this decision.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
