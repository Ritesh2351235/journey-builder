import { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Users, User, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

interface CalendarCardProps {
  id: string;
  title: string;
  description: string;
  organizer: string;
  organizerAvatar?: string;
  timestamp?: string;
  eventDate: string;
  eventTime: string;
  location?: string;
  attendees?: number;
  calendarLink?: string;
  details?: {
    label: string;
    value: string;
  }[];
  onOpened?: (id: string) => void;
}

export function CalendarCard({
  id,
  title,
  description,
  organizer,
  organizerAvatar,
  timestamp = '3h',
  eventDate,
  eventTime,
  location,
  attendees,
  calendarLink,
  details,
  onOpened,
}: CalendarCardProps) {
  const [isMinimized, setIsMinimized] = useState(true);
  const [isActioned, setIsActioned] = useState(false);
  const [actionedAt, setActionedAt] = useState<string | null>(null);

  useEffect(() => {
    // Mark as actioned when the card is expanded for the first time
    if (!isMinimized && !isActioned) {
      setIsActioned(true);
      setActionedAt(new Date().toLocaleString());
      onOpened?.(id);
    }
  }, [isMinimized, isActioned, id, onOpened]);

  const handleAddToCalendar = () => {
    if (calendarLink) {
      window.open(calendarLink, '_blank');
    }
  };

  const getStatusConfig = () => {
    if (isActioned) {
      return {
        statusBg: 'bg-gray-100',
        statusText: 'text-gray-700',
        icon: <Calendar className="w-4 h-4" />,
        label: 'Viewed',
      };
    }
    return {
      statusBg: 'bg-cyan-100',
      statusText: 'text-cyan-700',
      icon: <Calendar className="w-4 h-4" />,
      label: 'Calendar',
    };
  };

  const config = getStatusConfig();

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

        {/* Organizer */}
        {!isMinimized && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
              {organizerAvatar ? (
                <img
                  src={organizerAvatar}
                  alt={organizer}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-blue-600" />
              )}
            </div>
            <span>Organized by {organizer}</span>
          </div>
        )}
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4">
          <p className="text-sm text-gray-700 leading-relaxed mb-4">{description}</p>

          {/* Event Details */}
          <div className="bg-cyan-50 rounded-md p-3 mb-3 space-y-2.5">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-cyan-700 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <div className="font-medium text-gray-900">{eventDate}</div>
                <div className="text-gray-600">{eventTime}</div>
              </div>
            </div>

            {location && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-cyan-700 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-gray-900">{location}</div>
              </div>
            )}

            {attendees !== undefined && (
              <div className="flex items-start gap-2">
                <Users className="w-4 h-4 text-cyan-700 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-gray-900">
                  {attendees} {attendees === 1 ? 'attendee' : 'attendees'}
                </div>
              </div>
            )}
          </div>

          {/* Additional Details */}
          {details && details.length > 0 && (
            <div className="bg-gray-50 rounded-md p-3 mb-3 space-y-1.5">
              {details.map((detail, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{detail.label}:</span>
                  <span className="text-gray-900 font-medium">{detail.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Actioned timestamp */}
          {isActioned && actionedAt && (
            <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Viewed on {actionedAt}</span>
              </div>
            </div>
          )}

          {/* Add to Calendar Button */}
          <button
            onClick={handleAddToCalendar}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2.5 rounded-md flex items-center justify-center gap-2 transition-colors"
          >
            <Calendar className="w-4 h-4" />
            Add to Calendar
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}