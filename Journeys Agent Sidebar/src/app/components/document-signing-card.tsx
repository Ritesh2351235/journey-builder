import { useState } from 'react';
import { FileText, User, ChevronDown, ChevronUp, Clock, Check } from 'lucide-react';

interface DocumentSigningCardProps {
  id: string;
  title: string;
  description: string;
  documentName: string;
  requester?: string;
  requesterAvatar?: string;
  timestamp?: string;
  details?: {
    label: string;
    value: string;
  }[];
  onSign?: (id: string) => void;
}

export function DocumentSigningCard({
  id,
  title,
  description,
  documentName,
  requester,
  requesterAvatar,
  timestamp = '2h',
  details,
  onSign,
}: DocumentSigningCardProps) {
  const [isMinimized, setIsMinimized] = useState(true);
  const [isSigned, setIsSigned] = useState(false);
  const [signedAt, setSignedAt] = useState<string | null>(null);

  const handleSign = () => {
    if (!isSigned) {
      setIsSigned(true);
      setSignedAt(new Date().toLocaleString());
      onSign?.(id);
    }
  };

  const getStatusConfig = () => {
    if (isSigned) {
      return {
        statusBg: 'bg-gray-100',
        statusText: 'text-gray-700',
        icon: <Check className="w-4 h-4" />,
        label: 'Signed',
      };
    }
    return {
      statusBg: 'bg-orange-100',
      statusText: 'text-orange-700',
      icon: <FileText className="w-4 h-4" />,
      label: 'Signature Required',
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
        {!isMinimized && requester && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center">
              {requesterAvatar ? (
                <img
                  src={requesterAvatar}
                  alt={requester}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-orange-600" />
              )}
            </div>
            <span>Requested by {requester}</span>
          </div>
        )}
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4">
          <p className="text-sm text-gray-700 leading-relaxed mb-4">{description}</p>

          {/* Document Info */}
          <div className="bg-orange-50 rounded-md p-3 mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-orange-700 flex-shrink-0" />
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900">{documentName}</div>
              </div>
            </div>
          </div>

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

          {/* Signed timestamp */}
          {isSigned && signedAt && (
            <div className="mb-3 p-2.5 bg-white rounded border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Signed on {signedAt}</span>
              </div>
            </div>
          )}

          {/* Sign Button */}
          {!isSigned && (
            <button
              onClick={handleSign}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 rounded-md flex items-center justify-center gap-2 transition-colors"
            >
              <FileText className="w-4 h-4" />
              Sign Document
            </button>
          )}

          {/* Signed confirmation */}
          {isSigned && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md flex items-center gap-2 text-sm text-green-800">
              <Check className="w-4 h-4" />
              <span className="font-medium">Document successfully signed</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}