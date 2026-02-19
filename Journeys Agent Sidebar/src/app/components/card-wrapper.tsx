import { X } from 'lucide-react';
import { ReactNode } from 'react';

interface CardWrapperProps {
  children: ReactNode;
  canPush?: boolean;
  onRemove?: () => void;
}

export function CardWrapper({ children, canPush = true, onRemove }: CardWrapperProps) {
  return (
    <div className="space-y-2">
      <div>
        {children}
      </div>
      
      {/* Agent-only indicator */}
      {!canPush && (
        <div className="bg-orange-50 border border-orange-200 rounded-md px-3 py-2 text-xs text-orange-700 text-center">
          🔒 Agent-Only Card • Not visible to end-users
        </div>
      )}
      
      {/* Card Controls */}
      <div className="flex gap-2">
        <button
          onClick={onRemove}
          className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 px-3 py-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
        >
          <X className="w-3.5 h-3.5" />
          Remove Card
        </button>
      </div>
    </div>
  );
}