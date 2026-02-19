import { X, CheckCircle, Circle, Clock } from 'lucide-react';

interface CardItem {
  id: string;
  component: JSX.Element;
}

interface Phase {
  id: string;
  name: string;
  cards: CardItem[];
}

interface Journey {
  id: string;
  name: string;
  phases: Phase[];
}

interface PhasedTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  journey: Journey | null;
  currentPhaseIndex: number;
  phaseCards: Map<string, CardItem[]>;
  removedCardIds: Set<string>;
  removedPhaseIds?: Set<string>;
}

export function PhasedTimelineModal({
  isOpen,
  onClose,
  journey,
  currentPhaseIndex,
  phaseCards,
  removedCardIds,
  removedPhaseIds = new Set(),
}: PhasedTimelineModalProps) {
  if (!isOpen || !journey) return null;

  const getCardTitle = (component: JSX.Element): string => {
    const props = component.props;
    return props.title || 'Untitled Card';
  };

  const getPhaseStatus = (phaseIndex: number) => {
    if (phaseIndex < currentPhaseIndex) return 'completed';
    if (phaseIndex === currentPhaseIndex) return 'current';
    return 'upcoming';
  };
  
  // Filter out removed phases
  const visiblePhases = journey.phases.filter(phase => !removedPhaseIds.has(phase.id));

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-[340px] max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{journey.name}</h2>
            <p className="text-xs text-gray-500 mt-0.5">End-User Journey View</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Timeline Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-6">
            {visiblePhases.map((phase, visibleIndex) => {
              const phaseIndex = journey.phases.findIndex(p => p.id === phase.id);
              const status = getPhaseStatus(phaseIndex);
              const currentCards = phaseCards.get(phase.id) || phase.cards;
              const visibleCards = currentCards.filter(card => !removedCardIds.has(card.id));
              
              return (
                <div key={phase.id} className="relative">
                  {/* Timeline Line */}
                  {visibleIndex < visiblePhases.length - 1 && (
                    <div 
                      className={`absolute left-[15px] top-8 bottom-0 w-0.5 ${
                        status === 'completed' ? 'bg-green-300' : 'bg-gray-300'
                      }`}
                      style={{ height: 'calc(100% + 12px)' }}
                    />
                  )}
                  
                  {/* Phase Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 bg-white ${
                      status === 'completed' 
                        ? 'border-green-500' 
                        : status === 'current'
                        ? 'border-blue-500'
                        : 'border-gray-300'
                    }`}>
                      {status === 'completed' ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : status === 'current' ? (
                        <Clock className="w-5 h-5 text-blue-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                    
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-gray-900">{phase.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          status === 'completed'
                            ? 'bg-green-100 text-green-700'
                            : status === 'current'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {status === 'completed' ? 'Completed' : status === 'current' ? 'Active' : 'Upcoming'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Phase {visibleIndex + 1} of {visiblePhases.length} • {visibleCards.length} {visibleCards.length === 1 ? 'card' : 'cards'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Phase Cards */}
                  {visibleCards.length > 0 && (
                    <div className="ml-11 space-y-2">
                      {visibleCards.map((cardItem, cardIndex) => (
                        <div 
                          key={cardItem.id}
                          className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-gray-700 truncate">
                                {getCardTitle(cardItem.component)}
                              </p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                Card {cardIndex + 1}
                              </p>
                            </div>
                            <div className={`flex-shrink-0 w-2 h-2 rounded-full mt-1 ${
                              status === 'completed' || (status === 'current' && cardIndex === 0)
                                ? 'bg-green-400'
                                : 'bg-gray-300'
                            }`} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-4">
          <button
            onClick={onClose}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}