import { useState, useEffect } from 'react';
import { Bell, User, ChevronDown, ChevronUp, Clock, ExternalLink } from 'lucide-react';

interface NotifyCardProps {
  id: string;
  title: string;
  message: string;
  sender?: string;
  senderAvatar?: string;
  timestamp?: string;
  actionLabel?: string;
  actionLink?: string;
  onViewed?: (id: string) => void;
}

export function NotifyCard({
  id,
  title,
  message,
  sender,
  senderAvatar,
  timestamp = '1h',
  actionLabel,
  actionLink,
  onViewed,
}: NotifyCardProps) {
  const [isMinimized, setIsMinimized] = useState(true);
  const [isActioned, setIsActioned] = useState(false);
  const [actionedAt, setActionedAt] = useState<string | null>(null);
  const [isViewed, setIsViewed] = useState(false);

  useEffect(() => {
    // Mark as viewed when the card is expanded for the first time
    if (!isMinimized && !isActioned) {
      setIsActioned(true);
      setActionedAt(new Date().toLocaleString());
      onViewed?.(id);
      setIsViewed(true);
    }
  }, [isMinimized, isActioned, id, onViewed]);

  const getStatusConfig = () => {
    if (isActioned) {
      return {
        statusBg: 'bg-gray-100',
        statusText: 'text-gray-700',
        icon: <Bell className="w-4 h-4" />,
        label: 'Viewed',
      };
    }
    return {
      statusBg: 'bg-blue-100',
      statusText: 'text-blue-700',
      icon: <Bell className="w-4 h-4" />,
      label: 'Notification',
    };
  };

  const config = getStatusConfig();

  const handleAction = () => {
    if (actionLink) {
      window.open(actionLink, '_blank');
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

        {/* Sender */}
        {!isMinimized && sender && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
              {senderAvatar ? (
                <img
                  src={senderAvatar}
                  alt={sender}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-blue-600" />
              )}
            </div>
            <span>From {sender}</span>
          </div>
        )}
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4">
          <p className="text-sm text-gray-700 leading-relaxed mb-4">{message}</p>

          {/* Viewed timestamp */}
          {isActioned && actionedAt && (
            <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Viewed on {actionedAt}</span>
              </div>
            </div>
          )}

          {/* Action Button */}
          {actionLabel && actionLink && (
            <button
              onClick={handleAction}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-md flex items-center justify-center gap-2 transition-colors"
            >
              {actionLabel}
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}