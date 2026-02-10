import { RotateCcw, Check, Lock, ChevronLeft, ChevronRight, Calendar, Smartphone, Star } from 'lucide-react'
import type { Journey, Card } from '@/types/journey'
import { getPhaseColorInfo } from '@/data/phase-colors'
import { getCardTypeInfo } from '@/data/card-types'
import { getPhaseIconComponent } from '@/data/phase-icons'
import { formatRelativeTime } from '@/lib/utils'
import type { usePortalState } from '@/hooks/usePortalState'

interface PortalPreviewProps {
  journey: Journey;
  portal: ReturnType<typeof usePortalState>;
}

export function PortalPreview({ journey, portal }: PortalPreviewProps) {
  const visiblePhases = portal.getVisiblePhases();

  return (
    <div className="h-full flex flex-col items-center justify-center bg-muted/30 p-6">
      {/* Phone Frame */}
      <div className="relative flex-shrink-0" style={{ width: 320, height: 640 }}>
        <div className="w-full h-full bg-[#111] rounded-[44px] p-[10px] shadow-[0_25px_60px_-12px_rgba(0,0,0,0.35)]">
          <div className="w-full h-full bg-white rounded-[36px] overflow-hidden flex flex-col relative">
            {/* Dynamic Island */}
            <div className="absolute top-[8px] left-1/2 -translate-x-1/2 w-[80px] h-[24px] bg-black rounded-[14px] z-20" />
            {/* Home Indicator */}
            <div className="absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[100px] h-[4px] bg-black/10 rounded-full z-20" />

            {/* Content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden pt-10 pb-6" style={{ scrollbarWidth: 'none' }}>
              {visiblePhases.length === 0 ? (
                <EmptyState />
              ) : portal.journeyCompleted ? (
                <CompletedState journey={journey} onReset={portal.reset} />
              ) : (
                <PortalContent journey={journey} portal={portal} visiblePhases={visiblePhases} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Reset Button */}
      {visiblePhases.length > 0 && !portal.journeyCompleted && (
        <button
          onClick={portal.reset}
          className="mt-5 flex items-center gap-2 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-full hover:bg-muted border border-transparent hover:border-border"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Progress
        </button>
      )}
    </div>
  );
}

/* ─── Empty State ─── */
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 h-full">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center mb-4">
        <Smartphone className="w-6 h-6 text-muted-foreground/40" />
      </div>
      <p className="text-[14px] font-semibold text-foreground">No Journey Yet</p>
      <p className="text-[12px] text-muted-foreground mt-1.5 max-w-[200px] leading-relaxed">
        Add phases and cards to preview the end-user experience
      </p>
    </div>
  );
}

/* ─── Completed State ─── */
function CompletedState({ journey, onReset }: { journey: Journey; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 h-full">
      <div className="relative mb-5">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-200">
          <Check className="w-9 h-9 text-white" strokeWidth={2.5} />
        </div>
        <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-white shadow-md flex items-center justify-center">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
        </div>
      </div>
      <p className="text-[17px] font-bold text-foreground tracking-tight">Journey Complete!</p>
      <p className="text-[12px] text-muted-foreground mt-2 max-w-[220px] leading-relaxed">
        You've completed all phases of <span className="font-medium text-foreground">{journey.name}</span>.
      </p>
      <button
        onClick={onReset}
        className="mt-5 flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground border border-border rounded-full px-4 py-2 transition-all hover:bg-muted"
      >
        <RotateCcw className="w-3 h-3" />
        Start Over
      </button>
    </div>
  );
}

/* ─── Main Portal Content ─── */
function PortalContent({ journey, portal, visiblePhases }: {
  journey: Journey;
  portal: ReturnType<typeof usePortalState>;
  visiblePhases: ReturnType<typeof portal.getVisiblePhases>;
}) {
  const activePhase = journey.phases.find(p => p.id === portal.activePhaseId);
  const activeCards = activePhase ? portal.getVisibleCards(activePhase) : [];

  // Calculate overall progress
  const totalCards = visiblePhases.reduce((acc, p) => acc + portal.getVisibleCards(p).length, 0);
  const completedCards = visiblePhases.reduce((acc, p) => {
    return acc + portal.getVisibleCards(p).filter(c => portal.cardStates[c.id]?.status === 'completed').length;
  }, 0);
  const overallProgress = totalCards > 0 ? Math.round((completedCards / totalCards) * 100) : 0;

  const activeColorInfo = activePhase ? getPhaseColorInfo(activePhase.color) : null;

  return (
    <div className="min-h-full flex flex-col">
      {/* Header Section */}
      <div className="px-5 pt-4 pb-3">
        <h2 className="text-[16px] font-bold tracking-tight text-foreground leading-tight">{journey.name}</h2>
        <p className="text-[11px] text-muted-foreground mt-1">{visiblePhases.length} phase{visiblePhases.length !== 1 ? 's' : ''}</p>

        {/* Overall Progress */}
        <div className="mt-3 flex items-center gap-2.5">
          <div className="flex-1 h-[6px] bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${overallProgress}%`,
                backgroundColor: activeColorInfo?.dot || '#3b82f6',
              }}
            />
          </div>
          <span className="text-[11px] font-semibold tabular-nums" style={{ color: activeColorInfo?.dot || '#3b82f6' }}>
            {overallProgress}%
          </span>
        </div>
      </div>

      {/* Phase Stepper */}
      <div className="px-3 py-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        <div className="flex items-center gap-1">
          {visiblePhases.map((phase, i) => {
            const ps = portal.phaseStates[phase.id] || { status: 'pending', progress: 0 };
            const isActive = phase.id === portal.activePhaseId;
            const isCompleted = ps.status === 'completed';
            const isPending = ps.status === 'pending';
            const colorInfo = getPhaseColorInfo(phase.color);

            return (
              <button
                key={phase.id}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                  isActive
                    ? 'shadow-sm'
                    : isCompleted
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-muted-foreground'
                } ${isPending ? 'opacity-40 cursor-default' : 'cursor-pointer hover:opacity-80'}`}
                style={isActive ? {
                  backgroundColor: colorInfo.bg,
                  color: colorInfo.text,
                  boxShadow: `0 1px 3px ${colorInfo.dot}25`,
                } : undefined}
                onClick={() => !isPending && portal.navigateToPhase(phase.id)}
              >
                {isCompleted ? (
                  <Check className="w-3 h-3 text-emerald-500" strokeWidth={3} />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold border"
                    style={isActive ? {
                      borderColor: colorInfo.dot,
                      color: colorInfo.text,
                    } : { borderColor: 'currentColor' }}
                  >
                    {i + 1}
                  </span>
                )}
                {phase.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Divider */}
      <div className="mx-5 h-px bg-border" />

      {/* Active Phase Content */}
      {activePhase && activeColorInfo && (
        <div className="flex-1 flex flex-col">
          {/* Phase Header */}
          <div className="mx-4 mt-4 rounded-xl overflow-hidden" style={{ backgroundColor: activeColorInfo.bg }}>
            <div className="px-4 py-3.5">
              <div className="flex items-center gap-2 mb-1.5">
                {(() => {
                  const PhaseIcon = getPhaseIconComponent(activePhase.icon);
                  return (
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center"
                      style={{ backgroundColor: `${activeColorInfo.dot}20`, color: activeColorInfo.text }}
                    >
                      <PhaseIcon className="w-3.5 h-3.5" />
                    </div>
                  );
                })()}
                <h3 className="text-[13px] font-bold tracking-tight" style={{ color: activeColorInfo.text }}>
                  {activePhase.name}
                </h3>
              </div>
              {activePhase.description && (
                <p className="text-[11px] leading-relaxed opacity-75" style={{ color: activeColorInfo.text }}>
                  {activePhase.description}
                </p>
              )}
              {/* Phase progress */}
              <div className="flex items-center gap-2 mt-2.5">
                <div className="flex-1 h-[4px] rounded-full overflow-hidden" style={{ backgroundColor: `${activeColorInfo.dot}20` }}>
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${portal.getPhaseProgress(activePhase.id)}%`,
                      backgroundColor: activeColorInfo.dot,
                    }}
                  />
                </div>
                <span className="text-[10px] font-semibold tabular-nums" style={{ color: activeColorInfo.text }}>
                  {activeCards.filter(c => portal.cardStates[c.id]?.status === 'completed').length}/{activeCards.length}
                </span>
              </div>
            </div>
          </div>

          {/* Cards */}
          <div className="px-4 py-3 flex flex-col gap-2">
            {activeCards.map(card => (
              <PortalCard key={card.id} card={card} portal={portal} phaseColor={activeColorInfo} />
            ))}
          </div>

          {/* Navigation */}
          <PhaseNav portal={portal} visiblePhases={visiblePhases} />
        </div>
      )}
    </div>
  );
}

/* ─── Portal Card ─── */
function PortalCard({ card, portal, phaseColor }: {
  card: Card;
  portal: ReturnType<typeof usePortalState>;
  phaseColor: ReturnType<typeof getPhaseColorInfo>;
}) {
  const cardState = portal.cardStates[card.id] || { status: 'pending', data: null, completedAt: null };
  const isActive = cardState.status === 'active' || card.id === portal.activeCardId;
  const isCompleted = cardState.status === 'completed';
  const isBlocked = portal.isCardBlocked(card.id) && !isCompleted;
  const cardType = getCardTypeInfo(card.type);

  return (
    <div
      className={`rounded-xl border transition-all duration-200 ${
        isCompleted
          ? 'bg-emerald-50/50 border-emerald-200/60'
          : isActive && !isBlocked
          ? 'bg-white border-border shadow-[0_2px_8px_rgba(0,0,0,0.06)]'
          : isBlocked
          ? 'bg-muted/30 border-border/50 opacity-50'
          : 'bg-muted/20 border-border/40 opacity-55'
      }`}
    >
      <div className="px-3.5 py-3">
        {/* Card Header */}
        <div className="flex items-start gap-2.5">
          {/* Status Icon */}
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-px">
            {isCompleted ? (
              <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                <Check className="w-3 h-3 text-white" strokeWidth={3} />
              </div>
            ) : isBlocked ? (
              <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
                <Lock className="w-3 h-3 text-muted-foreground/60" />
              </div>
            ) : isActive ? (
              <div className="w-5 h-5 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${phaseColor.dot}15` }}
              >
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: phaseColor.dot }} />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-muted/60 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/20" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className={`text-[12px] font-semibold block leading-tight ${
                  isCompleted ? 'text-foreground/70 line-through decoration-emerald-300' : 'text-foreground'
                }`}>
                  {card.title || 'Untitled'}
                </span>
                <span className="text-[10px] text-muted-foreground mt-0.5 block">{cardType.label}</span>
              </div>
              {card.required && !isCompleted && (
                <span className="text-[8px] font-bold text-red-500 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded-md flex-shrink-0 uppercase tracking-wider">
                  Required
                </span>
              )}
            </div>

            {card.description && (
              <p className="text-[11px] text-muted-foreground leading-relaxed mt-1.5">{card.description}</p>
            )}
          </div>
        </div>

        {/* Card Action */}
        {isActive && !isBlocked && (
          <div className="mt-3 pl-7.5" style={{ paddingLeft: 30 }}>
            <CardAction card={card} portal={portal} phaseColor={phaseColor} />
          </div>
        )}

        {/* Completed Badge */}
        {isCompleted && cardState.completedAt && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-600 font-medium" style={{ paddingLeft: 30 }}>
            <Check className="w-3 h-3" />
            Done {formatRelativeTime(cardState.completedAt)}
          </div>
        )}

        {/* Blocked Notice */}
        {isBlocked && !isCompleted && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground" style={{ paddingLeft: 30 }}>
            <Lock className="w-3 h-3" />
            Complete previous steps first
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Card Actions ─── */
function CardAction({ card, portal, phaseColor }: {
  card: Card;
  portal: ReturnType<typeof usePortalState>;
  phaseColor: ReturnType<typeof getPhaseColorInfo>;
}) {
  const cardState = portal.cardStates[card.id];

  const primaryBtnClass = "w-full py-2.5 text-[12px] font-semibold rounded-lg transition-all active:scale-[0.98] text-white shadow-sm";
  const secondaryBtnClass = "w-full py-2.5 text-[12px] font-semibold rounded-lg transition-all active:scale-[0.98] bg-muted hover:bg-muted/80 text-foreground";

  switch (card.type) {
    case 'task':
      return (
        <label className="flex items-center gap-2.5 cursor-pointer select-none group">
          <div className="relative">
            <input
              type="checkbox"
              className="sr-only peer"
              onChange={e => { if (e.target.checked) portal.completeCard(card.id); }}
            />
            <div className="w-[18px] h-[18px] rounded-md border-2 border-border peer-checked:border-emerald-500 peer-checked:bg-emerald-500 transition-all flex items-center justify-center group-hover:border-foreground/30">
              <Check className="w-3 h-3 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3} />
            </div>
          </div>
          <span className="text-[12px] font-medium text-foreground/80 group-hover:text-foreground transition-colors">Mark as complete</span>
        </label>
      );

    case 'data-collection':
      return (
        <div className="space-y-2">
          <input
            type="text"
            placeholder="Enter your response..."
            className="w-full px-3 py-2.5 text-[12px] border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:border-transparent transition-all placeholder:text-muted-foreground/50"
            style={{ '--tw-ring-color': `${phaseColor.dot}30` } as React.CSSProperties}
            onChange={e => portal.updateCardData(card.id, e.target.value)}
          />
          <button
            onClick={() => portal.completeCard(card.id, cardState?.data)}
            className={primaryBtnClass}
            style={{ backgroundColor: phaseColor.dot }}
          >
            Submit
          </button>
        </div>
      );

    case 'survey':
      return (
        <div className="space-y-2.5">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map(r => (
              <button
                key={r}
                onClick={() => portal.updateCardData(card.id, r)}
                className={`flex-1 aspect-square rounded-lg border-2 text-[13px] font-bold transition-all ${
                  cardState?.data === r
                    ? 'text-white border-transparent shadow-sm'
                    : 'border-border bg-white hover:border-foreground/20 text-foreground'
                }`}
                style={cardState?.data === r ? { backgroundColor: phaseColor.dot, borderColor: phaseColor.dot } : undefined}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            onClick={() => portal.completeCard(card.id, cardState?.data)}
            disabled={!cardState?.data}
            className={`${primaryBtnClass} disabled:opacity-40 disabled:cursor-not-allowed`}
            style={{ backgroundColor: phaseColor.dot }}
          >
            Submit Rating
          </button>
        </div>
      );

    case 'approval':
      return (
        <button
          onClick={() => portal.completeCard(card.id, 'submitted')}
          className={primaryBtnClass}
          style={{ backgroundColor: phaseColor.dot }}
        >
          Submit for Approval
        </button>
      );

    case 'information':
      return (
        <button
          onClick={() => portal.completeCard(card.id)}
          className={secondaryBtnClass}
        >
          Got it
        </button>
      );

    case 'calendar':
      return (
        <button
          onClick={() => portal.completeCard(card.id, 'scheduled')}
          className={`${primaryBtnClass} flex items-center justify-center gap-1.5`}
          style={{ backgroundColor: phaseColor.dot }}
        >
          <Calendar className="w-3.5 h-3.5" />
          Schedule
        </button>
      );

    case 'reminder':
      return (
        <div className="space-y-2">
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            A reminder will be sent automatically when the time comes.
          </p>
          <button
            onClick={() => portal.completeCard(card.id)}
            className={secondaryBtnClass}
          >
            Acknowledge
          </button>
        </div>
      );

    default:
      return (
        <button
          onClick={() => portal.completeCard(card.id)}
          className={primaryBtnClass}
          style={{ backgroundColor: phaseColor.dot }}
        >
          Complete
        </button>
      );
  }
}

/* ─── Phase Navigation ─── */
function PhaseNav({ portal, visiblePhases }: {
  portal: ReturnType<typeof usePortalState>;
  visiblePhases: ReturnType<typeof portal.getVisiblePhases>;
}) {
  const currentIndex = visiblePhases.findIndex(p => p.id === portal.activePhaseId);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < visiblePhases.length - 1;
  const currentPhaseState = portal.phaseStates[portal.activePhaseId!];
  const canGoNext = hasNext && currentPhaseState?.status === 'completed';

  return (
    <div className="flex justify-between items-center px-4 py-3 mt-auto border-t border-border/50">
      {hasPrev ? (
        <button
          onClick={() => portal.navigateToPhase(visiblePhases[currentIndex - 1].id)}
          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-muted-foreground rounded-full border border-border/60 hover:bg-muted/50 transition-all hover:text-foreground"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Back
        </button>
      ) : <div />}
      {hasNext ? (
        <button
          onClick={() => canGoNext && portal.navigateToPhase(visiblePhases[currentIndex + 1].id)}
          disabled={!canGoNext}
          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-muted-foreground rounded-full border border-border/60 hover:bg-muted/50 transition-all hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      ) : <div />}
    </div>
  );
}
