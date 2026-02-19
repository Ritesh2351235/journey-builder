import { useState } from 'react';
import { Star, User, ChevronDown, ChevronUp } from 'lucide-react';

interface SurveyCardProps {
  id: string;
  title: string;
  description: string;
  requester: string;
  requesterAvatar?: string;
  timestamp?: string;
  question: string;
  details?: {
    label: string;
    value: string;
  }[];
  onRatingChange?: (id: string, rating: number) => void;
}

export function SurveyCard({
  id,
  title,
  description,
  requester,
  requesterAvatar,
  timestamp = '3h',
  question,
  details,
  onRatingChange,
}: SurveyCardProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [isMinimized, setIsMinimized] = useState(true);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleRatingClick = (selectedRating: number) => {
    setRating(selectedRating);
    setSubmittedAt(new Date().toLocaleString());
    onRatingChange?.(id, selectedRating);
    setIsSubmitted(true);
  };

  const getStatusConfig = () => {
    if (rating !== null) {
      return {
        statusBg: 'bg-green-100',
        statusText: 'text-green-700',
        icon: <Star className="w-4 h-4 fill-current" />,
        label: `Rated ${rating} Star${rating !== 1 ? 's' : ''}`,
      };
    }
    return {
      statusBg: 'bg-purple-100',
      statusText: 'text-purple-700',
      icon: <Star className="w-4 h-4" />,
      label: 'Survey',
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
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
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

        {/* Requester */}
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
            <span>From {requester}</span>
          </div>
        )}
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4">
          <p className="text-sm text-gray-700 leading-relaxed mb-3">{description}</p>

          {/* Details */}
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

          {/* Survey Question */}
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-900 mb-3">{question}</p>

            {/* Star Rating */}
            <div className="flex items-center justify-center gap-2 py-4">
              {[1, 2, 3, 4, 5].map((star) => {
                const isActive = rating !== null ? star <= rating : star <= (hoveredRating || 0);
                return (
                  <button
                    key={star}
                    onClick={() => handleRatingClick(star)}
                    onMouseEnter={() => rating === null && setHoveredRating(star)}
                    onMouseLeave={() => rating === null && setHoveredRating(null)}
                    className={`transition-all duration-150 ${
                      rating === null ? 'hover:scale-110' : ''
                    }`}
                    disabled={rating !== null}
                  >
                    <Star
                      className={`w-10 h-10 ${
                        isActive
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'fill-none text-gray-300'
                      } transition-colors`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Helper text */}
            {rating === null && (
              <p className="text-xs text-gray-500 text-center">Click a star to rate</p>
            )}
          </div>

          {/* Submitted timestamp */}
          {rating !== null && submittedAt && (
            <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Star className="w-4 h-4 fill-current text-yellow-400" />
                <span>Response submitted on {submittedAt}</span>
              </div>
            </div>
          )}

          {/* Completion message */}
          {rating !== null && (
            <div className="bg-green-50 text-green-700 p-3 rounded-md text-center">
              <div className="flex items-center justify-center gap-2">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-semibold">
                  Thank you for your {rating}-star rating!
                </span>
              </div>
              <p className="text-sm opacity-90 mt-1">
                Your feedback has been recorded.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}