import { CheckCircle, Circle } from 'lucide-react';

interface PhaseCardProps {
  id: string;
  title: string;
  description?: string;
  completedItems: number;
  totalItems: number;
  timestamp?: string;
}

export function PhaseCard({
  title,
  description,
  completedItems,
  totalItems,
  timestamp = '1d ago',
}: PhaseCardProps) {
  const progress = (completedItems / totalItems) * 100;
  const isComplete = completedItems === totalItems;

  const getStatusConfig = () => {
    if (isComplete) {
      return {
        statusBg: 'bg-green-100',
        statusText: 'text-green-700',
        icon: <CheckCircle className="w-4 h-4" />,
        label: 'Phase Complete',
      };
    }
    return {
      statusBg: 'bg-blue-100',
      statusText: 'text-blue-700',
      icon: <Circle className="w-4 h-4" />,
      label: 'In Progress',
    };
  };

  const config = getStatusConfig();

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-white border-2 border-indigo-200 rounded-lg shadow-sm">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`${config.statusBg} ${config.statusText} text-xs px-2 py-0.5 rounded-full flex items-center gap-1.5 font-medium`}
              >
                {config.icon}
                {config.label}
              </span>
              <span className="text-xs text-gray-500">{timestamp}</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{title}</h2>
            {description && (
              <p className="text-sm text-gray-600">{description}</p>
            )}
          </div>
        </div>

        {/* Progress Section */}
        <div className="space-y-2">
          {/* Progress Stats */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">
              {completedItems} of {totalItems} items complete
            </span>
            <span className="text-sm font-semibold text-indigo-700">
              {Math.round(progress)}%
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-2.5 rounded-full transition-all duration-500 ${
                isComplete ? 'bg-green-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Completion Message */}
        {isComplete && (
          <div className="mt-3 p-2.5 bg-green-50 border border-green-200 rounded-md">
            <div className="flex items-center gap-2 text-sm text-green-700">
              <CheckCircle className="w-4 h-4" />
              <span className="font-medium">All items in this phase have been completed!</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
