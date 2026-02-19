import { useState } from 'react';
import { Package, User, ChevronDown, ChevronUp, Check } from 'lucide-react';

interface AssetDeliveryCardProps {
  id: string;
  title: string;
  description: string;
  assetName: string;
  requester?: string;
  requesterAvatar?: string;
  timestamp?: string;
  currentStage: 'ordered' | 'in-transit' | 'delivered' | 'provisioned';
  details?: {
    label: string;
    value: string;
  }[];
  trackingNumber?: string;
}

export function AssetDeliveryCard({
  id,
  title,
  description,
  assetName,
  requester,
  requesterAvatar,
  timestamp = '1d',
  currentStage,
  details,
  trackingNumber,
}: AssetDeliveryCardProps) {
  const [isMinimized, setIsMinimized] = useState(true);

  const stages = [
    { id: 'ordered', label: 'Ordered' },
    { id: 'in-transit', label: 'In Transit' },
    { id: 'delivered', label: 'Delivered' },
    { id: 'provisioned', label: 'Provisioned' },
  ];

  const stageIndex = stages.findIndex((stage) => stage.id === currentStage);
  const isComplete = currentStage === 'provisioned';

  const getStatusConfig = () => {
    if (isComplete) {
      return {
        statusBg: 'bg-gray-100',
        statusText: 'text-gray-700',
        icon: <Check className="w-4 h-4" />,
        label: 'Provisioned',
      };
    }
    
    // Show the current stage name
    const currentStageLabel = stages[stageIndex]?.label || 'In Progress';
    
    return {
      statusBg: 'bg-indigo-100',
      statusText: 'text-indigo-700',
      icon: <Package className="w-4 h-4" />,
      label: currentStageLabel,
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
            <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center">
              {requesterAvatar ? (
                <img
                  src={requesterAvatar}
                  alt={requester}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-indigo-600" />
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

          {/* Asset Info */}
          <div className="bg-indigo-50 rounded-md p-3 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Package className="w-4 h-4 text-indigo-700 flex-shrink-0" />
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900">{assetName}</div>
              </div>
            </div>
            {trackingNumber && (
              <div className="text-xs text-gray-600 mt-1">
                Tracking: <span className="font-mono">{trackingNumber}</span>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="mb-4">
            <div className="relative px-5">
              {/* Progress Line */}
              <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-200">
                <div
                  className="h-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${(stageIndex / (stages.length - 1)) * 100}%` }}
                />
              </div>

              {/* Stages */}
              <div className="relative flex justify-between">
                {stages.map((stage, index) => {
                  const isCompleted = index <= stageIndex;
                  const isCurrent = index === stageIndex;

                  return (
                    <div key={stage.id} className="flex flex-col items-center">
                      {/* Circle */}
                      <div
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-indigo-600 border-indigo-600'
                            : 'bg-white border-gray-300'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="w-5 h-5 text-white" />
                        ) : (
                          <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                        )}
                      </div>

                      {/* Label */}
                      <div
                        className={`mt-2 text-xs text-center ${
                          isCurrent ? 'font-semibold text-indigo-700' : 'text-gray-600'
                        }`}
                      >
                        {stage.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Details */}
          {details && details.length > 0 && (
            <div className="bg-gray-50 rounded-md p-3 space-y-1.5">
              {details.map((detail, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{detail.label}:</span>
                  <span className="text-gray-900 font-medium">{detail.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}