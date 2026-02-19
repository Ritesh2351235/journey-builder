import { useState } from 'react';
import { FileText, CheckCircle, User, ChevronDown, ChevronUp } from 'lucide-react';

interface FormCardProps {
  id: string;
  title: string;
  description: string;
  requester: string;
  requesterAvatar?: string;
  timestamp?: string;
  fieldLabel: string;
  fieldPlaceholder?: string;
  details?: {
    label: string;
    value: string;
  }[];
  onFormSubmit?: (id: string, value: string) => void;
}

export function FormCard({
  id,
  title,
  description,
  requester,
  requesterAvatar,
  timestamp = '3h',
  fieldLabel,
  fieldPlaceholder,
  details,
  onFormSubmit,
}: FormCardProps) {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedValue, setSubmittedValue] = useState('');
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      setIsSubmitted(true);
      setSubmittedValue(inputValue);
      setSubmittedAt(new Date().toLocaleString());
      onFormSubmit?.(id, inputValue);
    }
  };

  const getStatusConfig = () => {
    if (isSubmitted) {
      return {
        statusBg: 'bg-green-100',
        statusText: 'text-green-700',
        icon: <CheckCircle className="w-4 h-4" />,
        label: 'Submitted',
      };
    }
    return {
      statusBg: 'bg-orange-100',
      statusText: 'text-orange-700',
      icon: <FileText className="w-4 h-4" />,
      label: 'Form',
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

          {/* Form */}
          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor={`${id}-input`} className="block text-sm font-medium text-gray-900 mb-2">
                  {fieldLabel}
                </label>
                <input
                  id={`${id}-input`}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={fieldPlaceholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                Submit
              </button>
            </form>
          ) : (
            <>
              {/* Submitted value display */}
              <div className="mb-3 p-3 bg-gray-50 rounded-md border border-gray-200">
                <div className="text-sm text-gray-600 mb-1">{fieldLabel}</div>
                <div className="text-base text-gray-900 font-medium">{submittedValue}</div>
              </div>

              {/* Submitted timestamp */}
              {submittedAt && (
                <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>Response submitted on {submittedAt}</span>
                  </div>
                </div>
              )}

              {/* Completion message */}
              <div className="bg-green-50 text-green-700 p-3 rounded-md text-center">
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  <span className="font-semibold">Thank you for your response!</span>
                </div>
                <p className="text-sm opacity-90 mt-1">Your information has been recorded.</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}