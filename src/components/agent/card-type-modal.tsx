import { X, Info, FileText } from 'lucide-react';

interface CardTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCardType: (type: string) => void;
}

export function CardTypeModal({ isOpen, onClose, onSelectCardType }: CardTypeModalProps) {
  if (!isOpen) return null;

  const cardTypes = [
    { id: 'information', label: 'Information', icon: Info, color: 'bg-blue-100 text-blue-600' },
    { id: 'form', label: 'Form', icon: FileText, color: 'bg-orange-100 text-orange-600' },
  ];

  const handleCardClick = (typeId: string) => {
    onSelectCardType(typeId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-lg shadow-xl w-[340px] max-h-[90vh] overflow-hidden">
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
