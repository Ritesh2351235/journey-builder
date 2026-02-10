import { useState, useCallback } from 'react'
import type { Journey, Phase, Card, PortalCardState, PortalPhaseState } from '@/types/journey'

interface PortalState {
  activePhaseId: string | null;
  activeCardId: string | null;
  cardStates: Record<string, PortalCardState>;
  phaseStates: Record<string, PortalPhaseState>;
  journeyCompleted: boolean;
}

function getEndUserVisiblePhases(journey: Journey): Phase[] {
  return journey.phases.filter(phase =>
    !phase.visibility || !phase.visibility.visibleTo || phase.visibility.visibleTo.includes('end-user')
  );
}

function getEndUserVisibleCards(phase: Phase): Card[] {
  return phase.cards.filter(card =>
    !card.visibility || !card.visibility.visibleTo || card.visibility.visibleTo.includes('end-user')
  );
}

function buildInitialState(journey: Journey): PortalState {
  const visiblePhases = getEndUserVisiblePhases(journey);
  if (visiblePhases.length === 0) {
    return { activePhaseId: null, activeCardId: null, cardStates: {}, phaseStates: {}, journeyCompleted: false };
  }

  const phaseStates: Record<string, PortalPhaseState> = {};
  const cardStates: Record<string, PortalCardState> = {};

  visiblePhases.forEach((phase, phaseIndex) => {
    phaseStates[phase.id] = { status: phaseIndex === 0 ? 'active' : 'pending', progress: 0 };
    const visibleCards = getEndUserVisibleCards(phase);
    visibleCards.forEach((card, cardIndex) => {
      cardStates[card.id] = {
        status: phaseIndex === 0 && cardIndex === 0 ? 'active' : 'pending',
        data: null,
        completedAt: null,
      };
    });
  });

  const firstPhaseCards = getEndUserVisibleCards(visiblePhases[0]);
  return {
    activePhaseId: visiblePhases[0].id,
    activeCardId: firstPhaseCards[0]?.id || null,
    cardStates,
    phaseStates,
    journeyCompleted: false,
  };
}

export function usePortalState(journey: Journey) {
  const [state, setState] = useState<PortalState>(() => buildInitialState(journey));

  const reset = useCallback(() => {
    setState(buildInitialState(journey));
  }, [journey]);

  const reinitialize = useCallback((j: Journey) => {
    setState(buildInitialState(j));
  }, []);

  const getVisiblePhases = useCallback(() => getEndUserVisiblePhases(journey), [journey]);
  const getVisibleCards = useCallback((phase: Phase) => getEndUserVisibleCards(phase), []);

  const isCardBlocked = useCallback((cardId: string): boolean => {
    const activePhase = journey.phases.find(p => p.id === state.activePhaseId);
    if (!activePhase) return true;
    const visibleCards = getEndUserVisibleCards(activePhase);
    const cardIndex = visibleCards.findIndex(c => c.id === cardId);
    for (let i = 0; i < cardIndex; i++) {
      const prevCard = visibleCards[i];
      const prevState = state.cardStates[prevCard.id];
      if (prevCard.blocking && (!prevState || prevState.status !== 'completed')) return true;
    }
    return false;
  }, [journey, state]);

  const getPhaseProgress = useCallback((phaseId: string): number => {
    const phase = journey.phases.find(p => p.id === phaseId);
    if (!phase) return 0;
    const visibleCards = getEndUserVisibleCards(phase);
    if (visibleCards.length === 0) return 100;
    const completedCount = visibleCards.filter(c => state.cardStates[c.id]?.status === 'completed').length;
    return Math.round((completedCount / visibleCards.length) * 100);
  }, [journey, state]);

  const completeCard = useCallback((cardId: string, data: unknown = null) => {
    setState(prev => {
      const newCardStates = { ...prev.cardStates };
      if (newCardStates[cardId]?.status === 'completed') return prev;

      newCardStates[cardId] = { status: 'completed', data, completedAt: new Date().toISOString() };

      const activePhase = journey.phases.find(p => p.id === prev.activePhaseId);
      if (!activePhase) return { ...prev, cardStates: newCardStates };

      const visibleCards = getEndUserVisibleCards(activePhase);
      const currentIndex = visibleCards.findIndex(c => c.id === cardId);
      let newActiveCardId = prev.activeCardId;

      // Find next incomplete card
      for (let i = currentIndex + 1; i < visibleCards.length; i++) {
        const nextCard = visibleCards[i];
        if (!newCardStates[nextCard.id] || newCardStates[nextCard.id].status !== 'completed') {
          newActiveCardId = nextCard.id;
          newCardStates[nextCard.id] = { ...newCardStates[nextCard.id], status: 'active' };
          break;
        }
        if (i === visibleCards.length - 1) newActiveCardId = null;
      }
      if (currentIndex === visibleCards.length - 1) newActiveCardId = null;

      // Check phase completion
      const allCompleted = visibleCards.every(c => newCardStates[c.id]?.status === 'completed');
      const newPhaseStates = { ...prev.phaseStates };
      let newActivePhaseId = prev.activePhaseId;
      let journeyCompleted = prev.journeyCompleted;

      if (allCompleted) {
        newPhaseStates[activePhase.id] = { status: 'completed', progress: 100 };
        const visiblePhases = getEndUserVisiblePhases(journey);
        const phaseIndex = visiblePhases.findIndex(p => p.id === activePhase.id);

        if (phaseIndex < visiblePhases.length - 1) {
          const nextPhase = visiblePhases[phaseIndex + 1];
          newActivePhaseId = nextPhase.id;
          newPhaseStates[nextPhase.id] = { status: 'active', progress: 0 };
          const nextCards = getEndUserVisibleCards(nextPhase);
          if (nextCards.length > 0) {
            newActiveCardId = nextCards[0].id;
            newCardStates[nextCards[0].id] = { status: 'active', data: null, completedAt: null };
          }
        } else {
          journeyCompleted = true;
        }
      } else {
        const completedCount = visibleCards.filter(c => newCardStates[c.id]?.status === 'completed').length;
        newPhaseStates[activePhase.id] = {
          status: 'active',
          progress: Math.round((completedCount / visibleCards.length) * 100),
        };
      }

      return {
        activePhaseId: newActivePhaseId,
        activeCardId: newActiveCardId,
        cardStates: newCardStates,
        phaseStates: newPhaseStates,
        journeyCompleted,
      };
    });
  }, [journey]);

  const navigateToPhase = useCallback((phaseId: string) => {
    setState(prev => {
      const phaseState = prev.phaseStates[phaseId];
      if (!phaseState || phaseState.status === 'pending') return prev;

      const phase = journey.phases.find(p => p.id === phaseId);
      if (!phase) return prev;

      const visibleCards = getEndUserVisibleCards(phase);
      let activeCard = visibleCards[visibleCards.length - 1]?.id || null;
      for (const card of visibleCards) {
        const cs = prev.cardStates[card.id];
        if (!cs || cs.status !== 'completed') {
          activeCard = card.id;
          break;
        }
      }

      return { ...prev, activePhaseId: phaseId, activeCardId: activeCard };
    });
  }, [journey]);

  const updateCardData = useCallback((cardId: string, data: unknown) => {
    setState(prev => ({
      ...prev,
      cardStates: {
        ...prev.cardStates,
        [cardId]: { ...prev.cardStates[cardId], data },
      },
    }));
  }, []);

  return {
    ...state,
    reset,
    reinitialize,
    getVisiblePhases,
    getVisibleCards,
    isCardBlocked,
    getPhaseProgress,
    completeCard,
    navigateToPhase,
    updateCardData,
  };
}
