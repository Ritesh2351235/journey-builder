import { useState, useEffect } from 'react';
import { Zap, Clock, CheckCircle2, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

interface AutomationCardProps {
  id: string;
  title: string;
  description: string;
  automationType: string;
  thirdPartySystem: string;
  thirdPartyLogo?: string;
  timestamp?: string;
  status?: 'success' | 'warning' | 'error';
  eventDetails?: {
    label: string;
    value: string;
  }[];
  viewLink?: string;
  onViewed?: (id: string) => void;
}

export function AutomationCard({
  id,
  title,
  description,
  automationType,
  thirdPartySystem,
  thirdPartyLogo,
  timestamp = '2h',
  status = 'success',
  eventDetails,
  viewLink,
  onViewed,
}: AutomationCardProps) {
  const [isMinimized, setIsMinimized] = useState(true);
  const [isActioned, setIsActioned] = useState(false);
  const [actionedAt, setActionedAt] = useState<string | null>(null);

  useEffect(() => {
    // Mark as viewed when the card is expanded for the first time
    if (!isMinimized && !isActioned) {
      setIsActioned(true);
      setActionedAt(new Date().toLocaleString());
      onViewed?.(id);
    }
  }, [isMinimized, isActioned, id, onViewed]);

  const getStatusConfig = () => {
    if (isActioned) {
      return {
        statusBg: 'bg-gray-100',
        statusText: 'text-gray-700',
        icon: <CheckCircle2 className="w-4 h-4" />,
        label: 'Viewed',
      };
    }

    switch (status) {
      case 'success':
        return {
          statusBg: 'bg-emerald-100',
          statusText: 'text-emerald-700',
          icon: <Zap className="w-4 h-4" />,
          label: 'Automation',
        };
      case 'warning':
        return {
          statusBg: 'bg-amber-100',
          statusText: 'text-amber-700',
          icon: <Zap className="w-4 h-4" />,
          label: 'Automation',
        };
      case 'error':
        return {
          statusBg: 'bg-red-100',
          statusText: 'text-red-700',
          icon: <Zap className="w-4 h-4" />,
          label: 'Automation',
        };
      default:
        return {
          statusBg: 'bg-emerald-100',
          statusText: 'text-emerald-700',
          icon: <Zap className="w-4 h-4" />,
          label: 'Automation',
        };
    }
  };

  const config = getStatusConfig();

  const handleViewInSystem = () => {
    if (viewLink) {
      window.open(viewLink, '_blank');
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg shadow-sm bg-white">
      {/* Header */}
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
            <h3 className="text-lg font-semibold text-gray-900">
              {title}
            </h3>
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

        {/* Automation Type & System */}
        {!isMinimized && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center">
              {thirdPartyLogo ? (
                <img
                  src={thirdPartyLogo}
                  alt={thirdPartySystem}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <Zap className="w-4 h-4 text-purple-600" />
              )}
            </div>
            <span>
              {automationType} • {thirdPartySystem}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4">
          <p className="text-sm text-gray-700 leading-relaxed mb-4">{description}</p>

          {/* Event Details */}
          {eventDetails && eventDetails.length > 0 && (
            <div className="bg-emerald-50 rounded-md p-3 mb-3 space-y-2">
              {eventDetails.map((detail, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{detail.label}:</span>
                  <span className="text-gray-900 font-medium">{detail.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Viewed timestamp */}
          {isActioned && actionedAt && (
            <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Viewed on {actionedAt}</span>
              </div>
            </div>
          )}

          {/* View in System Button */}
          {viewLink && (
            <button
              onClick={handleViewInSystem}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-md flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              View in {thirdPartySystem}
            </button>
          )}
        </div>
      )}
    </div>
  );
}