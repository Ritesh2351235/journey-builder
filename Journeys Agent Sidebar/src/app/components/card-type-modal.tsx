import { X, CheckSquare, ThumbsUp, Bell, Radio, FileText, Calendar, Zap, FileSignature, Package, MessageSquare } from 'lucide-react';

interface CardTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCardType: (type: string) => void;
}

export function CardTypeModal({ isOpen, onClose, onSelectCardType }: CardTypeModalProps) {
  if (!isOpen) return null;

  const cardTypes = [
    { id: 'tasks', label: 'Tasks & Sub-Tickets', icon: CheckSquare, color: 'bg-blue-100 text-blue-600' },
    { id: 'approvals', label: 'Approvals', icon: ThumbsUp, color: 'bg-green-100 text-green-600' },
    { id: 'survey', label: 'Survey', icon: MessageSquare, color: 'bg-purple-100 text-purple-600' },
    { id: 'form', label: 'Form', icon: FileText, color: 'bg-orange-100 text-orange-600' },
    { id: 'calendar', label: 'Calendar', icon: Calendar, color: 'bg-pink-100 text-pink-600' },
    { id: 'automation', label: 'Automation', icon: Zap, color: 'bg-yellow-100 text-yellow-600' },
    { id: 'notifications', label: 'Notify', icon: Bell, color: 'bg-indigo-100 text-indigo-600' },
    { id: 'document-signing', label: 'Document Signing', icon: FileSignature, color: 'bg-red-100 text-red-600' },
    { id: 'asset-delivery', label: 'Asset Delivery', icon: Package, color: 'bg-teal-100 text-teal-600' },
    { id: 'broadcast', label: 'Broadcast', icon: Radio, color: 'bg-cyan-100 text-cyan-600' },
  ];

  const handleCardClick = (typeId: string) => {
    onSelectCardType(typeId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-[340px] max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Select Card Type</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Card Grid */}
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="grid grid-cols-2 gap-3">
            {cardTypes.map((cardType) => {
              const Icon = cardType.icon;
              return (
                <button
                  key={cardType.id}
                  onClick={() => handleCardClick(cardType.id)}
                  className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-all group"
                >
                  <div className={`w-12 h-12 rounded-full ${cardType.color} flex items-center justify-center mb-2 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-sm font-medium text-gray-700 text-center leading-tight">
                    {cardType.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
