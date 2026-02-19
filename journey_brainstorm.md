# Journeys nav_bar Architecture Brainstorm

## Current State

```
app/javascript/
├── experiences/journeys/admin/          ◄── navbar location (THIN)
│   ├── JourneysAdmin.tsx                    entry + context + AdminView
│   ├── JourneysHome.tsx                     home/connect page
│   └── JourneysBranding.tsx                 branding settings
│
├── services/api/journeys.ts             ◄── API (3 methods only)
│   └── getStatus | authorize | getBranding
│
└── experiences/journeys/portal/         ◄── portal (SEPARATE, not navbar)
    ├── lib/JourneysPortalApi.ts
    ├── pages/...
    └── components/...
```

**Key finding:** No `JourneyDefinition`, `Phase`, or `Card` models exist yet in the codebase.
These are being introduced by PR #2492. The backend tables/models don't exist yet either.

---

## Your Proposed Architecture — Model-Centric Flat

```
experiences/journeys/admin/
│
├── JourneysAdmin.tsx          root entry (exists, extend with builder nav)
├── JourneysHome.tsx           home page (exists)
├── JourneysBranding.tsx       branding settings (exists)
│
├── journeys_api.ts            ★ ALL api functions + ZAF callbacks
│
├── JourneyDefinition.tsx      ★ journey list + editor (1 file per model)
├── Phase.tsx                  ★ phase component
├── Card.tsx                   ★ card component
│
└── types.ts                   ★ shared TypeScript interfaces
```

### Data Flow (top-down)

```
┌─────────────────────────────────────────────────────────┐
│                    JourneysAdmin.tsx                      │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ JourneysHome │  │  JourneyDef  │  │ JourneyBrand  │  │
│  └─────────────┘  └──────┬───────┘  └───────────────┘  │
│                          │                               │
│              ┌───────────┴───────────┐                   │
│              │     Phase.tsx         │                   │
│              │  (renders N phases)   │                   │
│              └───────────┬───────────┘                   │
│                          │                               │
│              ┌───────────┴───────────┐                   │
│              │     Card.tsx          │                   │
│              │  (renders N cards)    │                   │
│              └───────────────────────┘                   │
│                                                          │
│  journeys_api.ts ◄──── used by all components above     │
└─────────────────────────────────────────────────────────┘
```

### Component Responsibility Map

```
┌─────────────────────────────────────────────────────────────┐
│ JourneyDefinition.tsx                                        │
│                                                              │
│  ┌─ LIST VIEW ──────────┐   ┌─ EDITOR VIEW ──────────────┐ │
│  │ • All journeys table  │   │ ┌──────┐ ┌──────┐ ┌─────┐ │ │
│  │ • Create new journey  │   │ │Phases│ │Cards │ │Card │ │ │
│  │ • Delete/duplicate    │   │ │ side │ │center│ │detail│ │ │
│  │ • Journey type picker │   │ │ bar  │ │ area │ │panel│ │ │
│  └───────────────────────┘   │ └──────┘ └──────┘ └─────┘ │ │
│                               └───────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────┐   ┌───────────────────────────┐
│ Phase.tsx                    │   │ Card.tsx                   │
│                              │   │                            │
│ • Phase accordion/sidebar    │   │ • Card row in phase        │
│ • Add/remove/reorder phases  │   │ • Add card modal           │
│ • Phase settings (customize) │   │ • Card detail editor panel │
│ • Renders Card[] inside it   │   │ • Card type badge/visibility│
└─────────────────────────────┘   └───────────────────────────┘
```

### journeys_api.ts Shape

```
journeys_api.ts
│
├── API Class (extends ApiBase)
│   ├── getStatus()              (existing)
│   ├── authorize()              (existing)
│   ├── getBranding()            (existing)
│   │
│   ├── listJourneyDefinitions()     ★ new
│   ├── getJourneyDefinition(id)     ★ new
│   ├── createJourneyDefinition()    ★ new
│   ├── updateJourneyDefinition()    ★ new
│   ├── deleteJourneyDefinition()    ★ new
│   │
│   ├── createPhase()                ★ new
│   ├── updatePhase()                ★ new
│   ├── deletePhase()                ★ new
│   ├── reorderPhases()              ★ new
│   │
│   ├── createCard()                 ★ new
│   ├── updateCard()                 ★ new
│   ├── deleteCard()                 ★ new
│   ├── reorderCards()               ★ new
│   └── ...
│
├── ZAF Callbacks
│   ├── onAppActivated()
│   ├── onResize()
│   └── ...
│
└── Response Types (or in types.ts?)
```

---

## UI Layout from Screenshots

```
┌─────────────────────────────────────────────────────────────┐
│ SIMPLE JOURNEY                              Cards │ Slate   │
├─────────────────────────────────────────┬───────────────────┤
│                                         │                   │
│  ┌─ Manual Phase ─────────────────────┐ │  No card selected │
│  │  0 cards                           │ │                   │
│  │                                    │ │  (or)             │
│  │  ▼ Customize Phase                 │ │                   │
│  │  ┌──────────────┐                  │ │  Card Detail      │
│  │  │ + Add Card   │                  │ │  ┌─────────────┐  │
│  │  └──────────────┘                  │ │  │ Name:       │  │
│  └────────────────────────────────────┘ │  │ Type: Task  │  │
│                                         │  │ Visible: ✓  │  │
│                                         │  │ Config...   │  │
│                                         │  └─────────────┘  │
└─────────────────────────────────────────┴───────────────────┘

PHASED JOURNEY:
┌──────────┬──────────────────────────────┬───────────────────┐
│ Phases   │  Phase Editor                │  Card Detail      │
│          │                              │                   │
│ Phase 1  │  ┌─ Task Card ─────────────┐ │  Name: ...        │
│ Phase 2  │  │ Task │ Visible │ 1 card  │ │  Type: ...        │
│ Phase 3  │  └─────────────────────────┘ │  Config: ...      │
│          │                              │                   │
│ +Add     │  ┌──────────────┐            │                   │
│ AI       │  │ + Add Card   │            │                   │
│          │  └──────────────┘            │                   │
└──────────┴──────────────────────────────┴───────────────────┘
```

---

## Questions Before Going Further

### Q1: Where do card-type-specific config UIs live?

Each card type (Tasks, Approval, Survey, Calendar, etc.) will need its own configuration form.
That's 13+ card types. Options:

```
Option A: All inside Card.tsx with a switch/map
  Card.tsx → switch(card.type) → <TaskCardConfig /> | <ApprovalCardConfig /> | ...
  (Card.tsx becomes large)

Option B: Separate file per card type config
  card_configs/
    TaskCardConfig.tsx
    ApprovalCardConfig.tsx
    SurveyCardConfig.tsx
    ...
  Card.tsx imports from card_configs/

Option C: Card types are simple enough (just JSON config) that Card.tsx handles them all
  (Maybe card config is just field mapping, not complex UI?)
```

**What does the card configuration look like?** Is each card type just a small set of fields, or do some have complex UIs?

### Q2: JourneyDefinition.tsx — list + editor in one file?

From the screenshots, there are at least 2 distinct views:
- **Journey list** (all journeys for this installation)
- **Journey editor** (the 3-panel builder UI)

Should both live in `JourneyDefinition.tsx`? Or should the list be `JourneyDefinition.tsx` and the builder be a separate file?

```
Option A: Both in JourneyDefinition.tsx (with view state toggle)
Option B: JourneyDefinition.tsx (list) + JourneyBuilder.tsx (editor)
```

### Q3: State management — where does the "selected card" live?

The 3-panel layout has shared state: selecting a card in the center panel shows its detail on the right.

```
Option A: All state in JourneyDefinition.tsx, passed down as props
  JourneyDef → Phase (props) → Card (props)
  JourneyDef holds: selectedCard, journey, phases, cards

Option B: React context in JourneyDefinition.tsx
  <JourneyContext.Provider> wraps Phase + Card
  Phase and Card use useContext() to read/write state

Option C: journeys_api.ts manages state too (api + state in one place)
```

### Q4: Simple vs Phased — same component tree or branching?

```
Simple Journey:  1 phase (always), no phase sidebar
Phased Journey:  N phases, phase sidebar visible

Option A: Same JourneyDefinition.tsx, conditionally show/hide phase sidebar
Option B: Two separate layout components that reuse Phase.tsx and Card.tsx
```

### Q5: Backend models — what are the tables?

Since PR #2492 introduces these, could you share the migration or model schema for:
- `journey_definitions` (columns?)
- `journey_phases` (columns?)
- `journey_cards` (columns? is there a `card_type` + `configuration` JSON pattern?)

This affects the TypeScript interfaces and API shape significantly.

### Q6: The "Slate" view toggle

Screenshot 1 shows "Cards | Slate" toggle. What is the Slate view? Is it a visual builder / drag-drop view vs a table/list view of cards?

---

## Next Steps

Once you answer the questions above, I'll refine the architecture into a final proposal with:
- Exact file tree
- Component props/interfaces sketch
- API method signatures
- Data flow diagram
