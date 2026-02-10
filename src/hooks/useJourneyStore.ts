import { useReducer, useCallback } from 'react'
import type { Journey, Phase, Card, CardType, PhaseColorPreset, PhaseIconPreset, PhaseType } from '@/types/journey'
import { journeyTemplates } from '@/data/sample-journeys'
import { generateId } from '@/lib/utils'

interface JourneyState {
  journey: Journey;
  selectedPhaseId: string | null;
  selectedCardId: string | null;
  savedJourneys: { id: string; name: string; savedAt: string }[];
}

type Action =
  | { type: 'SET_JOURNEY'; journey: Journey }
  | { type: 'SELECT_PHASE'; phaseId: string | null }
  | { type: 'SELECT_CARD'; cardId: string | null }
  | { type: 'UPDATE_JOURNEY_META'; updates: Partial<Pick<Journey, 'name' | 'description' | 'status'>> }
  | { type: 'ADD_PHASE'; phase: Phase }
  | { type: 'UPDATE_PHASE'; phaseId: string; updates: Partial<Phase> }
  | { type: 'DELETE_PHASE'; phaseId: string }
  | { type: 'REORDER_PHASES'; phases: Phase[] }
  | { type: 'ADD_CARD'; phaseId: string; card: Card }
  | { type: 'UPDATE_CARD'; phaseId: string; cardId: string; updates: Partial<Card> }
  | { type: 'DELETE_CARD'; phaseId: string; cardId: string }
  | { type: 'REORDER_CARDS'; phaseId: string; cards: Card[] }
  | { type: 'LOAD_TEMPLATE'; templateId: string }
  | { type: 'SET_SAVED_JOURNEYS'; saved: JourneyState['savedJourneys'] };

function createDefaultCard(cardType: CardType): Card {
  return {
    id: generateId(),
    type: cardType,
    title: '',
    description: '',
    assignedTo: 'end-user',
    required: false,
    blocking: false,
    visibility: { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
  };
}

function createDefaultPhase(order: number): Phase {
  return {
    id: generateId(),
    name: '',
    description: '',
    type: 'manual',
    color: 'neutral',
    icon: 'rocket',
    cards: [],
    completionRules: [],
    logicRules: [],
    visibility: { visibleTo: ['end-user', 'agent', 'admin'], hiddenFrom: [], readOnly: false },
    order,
  };
}

function loadTemplateAsJourney(templateId: string): Journey {
  const template = journeyTemplates.find(t => t.id === templateId);
  if (!template || template.phases.length === 0) {
    return {
      id: generateId(),
      name: template?.name || 'New Journey',
      description: template?.description || '',
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      phases: [],
    };
  }

  // Deep clone phases with new IDs
  const phases = template.phases.map((p, i) => ({
    ...p,
    id: generateId(),
    order: i,
    cards: p.cards.map(c => ({ ...c, id: generateId() })),
    completionRules: p.completionRules.map(cr => ({ ...cr, id: generateId() })),
    logicRules: p.logicRules.map(lr => ({ ...lr, id: generateId() })),
  }));

  return {
    id: generateId(),
    name: template.name,
    description: template.description,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    templateId: template.id,
    phases,
  };
}

function reducer(state: JourneyState, action: Action): JourneyState {
  switch (action.type) {
    case 'SET_JOURNEY':
      return { ...state, journey: action.journey, selectedPhaseId: action.journey.phases[0]?.id || null, selectedCardId: null };

    case 'SELECT_PHASE':
      return { ...state, selectedPhaseId: action.phaseId, selectedCardId: null };

    case 'SELECT_CARD':
      return { ...state, selectedCardId: action.cardId };

    case 'UPDATE_JOURNEY_META':
      return { ...state, journey: { ...state.journey, ...action.updates, updatedAt: new Date().toISOString() } };

    case 'ADD_PHASE': {
      const phases = [...state.journey.phases, action.phase];
      return {
        ...state,
        journey: { ...state.journey, phases, updatedAt: new Date().toISOString() },
        selectedPhaseId: action.phase.id,
        selectedCardId: null,
      };
    }

    case 'UPDATE_PHASE': {
      const phases = state.journey.phases.map(p =>
        p.id === action.phaseId ? { ...p, ...action.updates } : p
      );
      return { ...state, journey: { ...state.journey, phases, updatedAt: new Date().toISOString() } };
    }

    case 'DELETE_PHASE': {
      const phases = state.journey.phases.filter(p => p.id !== action.phaseId).map((p, i) => ({ ...p, order: i }));
      const newSelectedPhaseId = state.selectedPhaseId === action.phaseId
        ? (phases[0]?.id || null)
        : state.selectedPhaseId;
      return {
        ...state,
        journey: { ...state.journey, phases, updatedAt: new Date().toISOString() },
        selectedPhaseId: newSelectedPhaseId,
        selectedCardId: state.selectedPhaseId === action.phaseId ? null : state.selectedCardId,
      };
    }

    case 'REORDER_PHASES':
      return { ...state, journey: { ...state.journey, phases: action.phases, updatedAt: new Date().toISOString() } };

    case 'ADD_CARD': {
      const phases = state.journey.phases.map(p =>
        p.id === action.phaseId ? { ...p, cards: [...p.cards, action.card] } : p
      );
      return {
        ...state,
        journey: { ...state.journey, phases, updatedAt: new Date().toISOString() },
        selectedCardId: action.card.id,
      };
    }

    case 'UPDATE_CARD': {
      const phases = state.journey.phases.map(p =>
        p.id === action.phaseId
          ? { ...p, cards: p.cards.map(c => c.id === action.cardId ? { ...c, ...action.updates } : c) }
          : p
      );
      return { ...state, journey: { ...state.journey, phases, updatedAt: new Date().toISOString() } };
    }

    case 'DELETE_CARD': {
      const phases = state.journey.phases.map(p =>
        p.id === action.phaseId ? { ...p, cards: p.cards.filter(c => c.id !== action.cardId) } : p
      );
      return {
        ...state,
        journey: { ...state.journey, phases, updatedAt: new Date().toISOString() },
        selectedCardId: state.selectedCardId === action.cardId ? null : state.selectedCardId,
      };
    }

    case 'REORDER_CARDS': {
      const phases = state.journey.phases.map(p =>
        p.id === action.phaseId ? { ...p, cards: action.cards } : p
      );
      return { ...state, journey: { ...state.journey, phases, updatedAt: new Date().toISOString() } };
    }

    case 'LOAD_TEMPLATE': {
      const journey = loadTemplateAsJourney(action.templateId);
      return { ...state, journey, selectedPhaseId: journey.phases[0]?.id || null, selectedCardId: null };
    }

    case 'SET_SAVED_JOURNEYS':
      return { ...state, savedJourneys: action.saved };

    default:
      return state;
  }
}

function getInitialState(): JourneyState {
  const journey = loadTemplateAsJourney('employee-onboarding');
  return {
    journey,
    selectedPhaseId: journey.phases[0]?.id || null,
    selectedCardId: null,
    savedJourneys: loadSavedJourneysList(),
  };
}

function loadSavedJourneysList(): JourneyState['savedJourneys'] {
  try {
    const raw = localStorage.getItem('journeys-saved-list');
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function useJourneyStore() {
  const [state, dispatch] = useReducer(reducer, undefined, getInitialState);

  const selectedPhase = state.journey.phases.find(p => p.id === state.selectedPhaseId) || null;
  const selectedCard = selectedPhase?.cards.find(c => c.id === state.selectedCardId) || null;

  const selectPhase = useCallback((id: string) => dispatch({ type: 'SELECT_PHASE', phaseId: id }), []);
  const selectCard = useCallback((id: string) => dispatch({ type: 'SELECT_CARD', cardId: id }), []);

  const updateJourneyMeta = useCallback((updates: Partial<Pick<Journey, 'name' | 'description' | 'status'>>) => {
    dispatch({ type: 'UPDATE_JOURNEY_META', updates });
  }, []);

  const addPhase = useCallback((overrides?: Partial<Phase>) => {
    const phase = { ...createDefaultPhase(state.journey.phases.length), ...overrides };
    dispatch({ type: 'ADD_PHASE', phase });
  }, [state.journey.phases.length]);

  const updatePhase = useCallback((updates: Partial<Phase>) => {
    if (!state.selectedPhaseId) return;
    dispatch({ type: 'UPDATE_PHASE', phaseId: state.selectedPhaseId, updates });
  }, [state.selectedPhaseId]);

  const deletePhase = useCallback(() => {
    if (!state.selectedPhaseId) return;
    dispatch({ type: 'DELETE_PHASE', phaseId: state.selectedPhaseId });
  }, [state.selectedPhaseId]);

  const reorderPhases = useCallback((phases: Phase[]) => {
    dispatch({ type: 'REORDER_PHASES', phases });
  }, []);

  const addCard = useCallback((cardType: CardType) => {
    if (!state.selectedPhaseId) return;
    const card = createDefaultCard(cardType);
    dispatch({ type: 'ADD_CARD', phaseId: state.selectedPhaseId, card });
  }, [state.selectedPhaseId]);

  const updateCard = useCallback((updates: Partial<Card>) => {
    if (!state.selectedPhaseId || !state.selectedCardId) return;
    dispatch({ type: 'UPDATE_CARD', phaseId: state.selectedPhaseId, cardId: state.selectedCardId, updates });
  }, [state.selectedPhaseId, state.selectedCardId]);

  const deleteCard = useCallback(() => {
    if (!state.selectedPhaseId || !state.selectedCardId) return;
    dispatch({ type: 'DELETE_CARD', phaseId: state.selectedPhaseId, cardId: state.selectedCardId });
  }, [state.selectedPhaseId, state.selectedCardId]);

  const reorderCards = useCallback((cards: Card[]) => {
    if (!state.selectedPhaseId) return;
    dispatch({ type: 'REORDER_CARDS', phaseId: state.selectedPhaseId, cards });
  }, [state.selectedPhaseId]);

  const loadTemplate = useCallback((templateId: string) => {
    dispatch({ type: 'LOAD_TEMPLATE', templateId });
  }, []);

  const setJourney = useCallback((journey: Journey) => {
    dispatch({ type: 'SET_JOURNEY', journey });
  }, []);

  const saveJourney = useCallback(() => {
    const key = `journey-${state.journey.id}`;
    localStorage.setItem(key, JSON.stringify(state.journey));
    const list = loadSavedJourneysList();
    const exists = list.findIndex(s => s.id === state.journey.id);
    const entry = { id: state.journey.id, name: state.journey.name || 'Untitled', savedAt: new Date().toISOString() };
    if (exists >= 0) list[exists] = entry; else list.push(entry);
    localStorage.setItem('journeys-saved-list', JSON.stringify(list));
    dispatch({ type: 'SET_SAVED_JOURNEYS', saved: list });
  }, [state.journey]);

  const loadJourney = useCallback((id: string) => {
    try {
      const raw = localStorage.getItem(`journey-${id}`);
      if (raw) {
        const journey = JSON.parse(raw) as Journey;
        dispatch({ type: 'SET_JOURNEY', journey });
      }
    } catch { /* ignore */ }
  }, []);

  const deleteSavedJourney = useCallback((id: string) => {
    localStorage.removeItem(`journey-${id}`);
    const list = loadSavedJourneysList().filter(s => s.id !== id);
    localStorage.setItem('journeys-saved-list', JSON.stringify(list));
    dispatch({ type: 'SET_SAVED_JOURNEYS', saved: list });
  }, []);

  const exportJourney = useCallback(() => {
    const blob = new Blob([JSON.stringify(state.journey, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(state.journey.name || 'journey').replace(/\s+/g, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state.journey]);

  return {
    journey: state.journey,
    selectedPhaseId: state.selectedPhaseId,
    selectedCardId: state.selectedCardId,
    selectedPhase,
    selectedCard,
    savedJourneys: state.savedJourneys,
    selectPhase,
    selectCard,
    updateJourneyMeta,
    addPhase,
    updatePhase,
    deletePhase,
    reorderPhases,
    addCard,
    updateCard,
    deleteCard,
    reorderCards,
    loadTemplate,
    setJourney,
    saveJourney,
    loadJourney,
    deleteSavedJourney,
    exportJourney,
  };
}
