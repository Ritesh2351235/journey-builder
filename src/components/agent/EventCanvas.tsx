import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Zap, Cpu, FileCode, FileEdit, Layers, Send, Bell, MessageSquare,
  X, ChevronDown, ChevronUp, Activity, ZoomIn, ZoomOut, Maximize2, RotateCcw,
} from 'lucide-react'
import { TransformWrapper, TransformComponent, useControls } from 'react-zoom-pan-pinch'
import { useJourneyContext } from '@/context/JourneyContext'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CanvasNode {
  id: string
  type: string
  label: string
  subtitle?: string
  x: number
  y: number
  color: string
  bgLight: string
  iconName: string
}

interface CanvasEdge {
  id: string
  from: string
  to: string
}

interface CanvasEvent {
  id: string
  timestamp: Date
  eventType: string
  triggerLabel: string
  liquidTemplate?: string
  renderedOutput?: string
  payload?: Record<string, unknown>
  activeNodeIds: string[]
  activeEdgeIds: string[]
}

type EventFlowType =
  | 'phase_activated'
  | 'card_completed'
  | 'phase_completed'
  | 'card_removed'
  | 'journey_applied'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const NODE_W = 220
const NODE_H = 96
const H_GAP = 80
const V_GAP = 80

const STEP = NODE_W + H_GAP

const ICON_MAP: Record<string, typeof Zap> = {
  Zap, Cpu, FileCode, FileEdit, Layers, Send, Bell, MessageSquare,
}

// Pre-computed node definitions
function buildNodes(triggerLabel: string, triggerSubtitle?: string): CanvasNode[] {
  const sx = 40
  const my = 60

  return [
    { id: 'trigger', type: 'trigger', label: triggerLabel, subtitle: triggerSubtitle, x: sx, y: my, color: '#ea580c', bgLight: '#fff7ed', iconName: 'Zap' },
    { id: 'processor', type: 'processor', label: 'Event Processor', subtitle: 'JourneysEventProcessor', x: sx + STEP, y: my, color: '#2563eb', bgLight: '#eff6ff', iconName: 'Cpu' },
    { id: 'renderer', type: 'renderer', label: 'Liquid Renderer', subtitle: 'Template → Output', x: sx + STEP * 2, y: my, color: '#7c3aed', bgLight: '#f5f3ff', iconName: 'FileCode' },
    { id: 'updater', type: 'updater', label: 'Ticket Update', subtitle: 'Normalize & Route', x: sx + STEP * 3, y: my, color: '#0d9488', bgLight: '#f0fdfa', iconName: 'FileEdit' },
    { id: 'pipeline', type: 'pipeline', label: 'V2 Pipeline', subtitle: 'Request → Group → Batch', x: sx + STEP * 4, y: my, color: '#4f46e5', bgLight: '#eef2ff', iconName: 'Layers' },
    { id: 'zendesk', type: 'zendesk', label: 'Zendesk API', subtitle: 'Ticket Updated', x: sx + STEP * 5, y: my, color: '#16a34a', bgLight: '#f0fdf4', iconName: 'Send' },
    // Branch row
    { id: 'end-user-notify', type: 'end-user-notify', label: 'End-User Notify', subtitle: 'Portal Push Notification', x: sx + STEP * 4 - 20, y: my + NODE_H + V_GAP, color: '#db2777', bgLight: '#fdf2f8', iconName: 'Bell' },
    { id: 'agent-notify', type: 'agent-notify', label: 'Agent Notify', subtitle: 'Sidebar Toast', x: sx + STEP * 5 + 60, y: my + NODE_H + V_GAP, color: '#d97706', bgLight: '#fffbeb', iconName: 'MessageSquare' },
  ]
}

function buildEdges(): CanvasEdge[] {
  return [
    { id: 'e-trigger-processor', from: 'trigger', to: 'processor' },
    { id: 'e-processor-renderer', from: 'processor', to: 'renderer' },
    { id: 'e-renderer-updater', from: 'renderer', to: 'updater' },
    { id: 'e-updater-pipeline', from: 'updater', to: 'pipeline' },
    { id: 'e-pipeline-zendesk', from: 'pipeline', to: 'zendesk' },
    { id: 'e-zendesk-enduser', from: 'zendesk', to: 'end-user-notify' },
    { id: 'e-zendesk-agent', from: 'zendesk', to: 'agent-notify' },
  ]
}

function getFlowPath(flowType: EventFlowType): { nodeIds: string[]; edgeIds: string[] } {
  const mainPath = ['trigger', 'processor', 'renderer', 'updater', 'pipeline', 'zendesk']
  const mainEdges = ['e-trigger-processor', 'e-processor-renderer', 'e-renderer-updater', 'e-updater-pipeline', 'e-pipeline-zendesk']

  switch (flowType) {
    case 'phase_activated':
      return { nodeIds: [...mainPath, 'end-user-notify'], edgeIds: [...mainEdges, 'e-zendesk-enduser'] }
    case 'card_completed':
      return { nodeIds: mainPath, edgeIds: mainEdges }
    case 'phase_completed':
      return { nodeIds: [...mainPath, 'agent-notify'], edgeIds: [...mainEdges, 'e-zendesk-agent'] }
    case 'card_removed':
      return { nodeIds: ['trigger', 'processor', 'updater', 'pipeline', 'zendesk'], edgeIds: ['e-trigger-processor', 'e-renderer-updater', 'e-updater-pipeline', 'e-pipeline-zendesk'] }
    case 'journey_applied':
      return { nodeIds: [...mainPath, 'end-user-notify', 'agent-notify'], edgeIds: [...mainEdges, 'e-zendesk-enduser', 'e-zendesk-agent'] }
    default:
      return { nodeIds: [], edgeIds: [] }
  }
}

function getLiquidInfo(flowType: EventFlowType, detail: string) {
  switch (flowType) {
    case 'phase_activated':
      return { template: "Phase '{{phase.name}}' has started for journey '{{journey.name}}'", rendered: `Phase '${detail}' has started`, payload: { additional_tags: ['phase_started'], comment_public: '0' } }
    case 'card_completed':
      return { template: "Card '{{card.title}}' completed in {{phase.name}}", rendered: `Card '${detail}' completed`, payload: { additional_tags: ['card_completed'], comment_public: '0' } }
    case 'phase_completed':
      return { template: "Phase '{{phase.name}}' completed - all cards done", rendered: `Phase '${detail}' completed - all cards done`, payload: { additional_tags: ['phase_done'], remove_tags: ['phase_started'], status: 'pending' } }
    case 'card_removed':
      return { template: 'Card removed from phase', rendered: `Card '${detail}' removed`, payload: { remove_tags: [`card_${detail.toLowerCase().replace(/\s+/g, '_')}`] } }
    case 'journey_applied':
      return { template: "Journey '{{journey.name}}' applied to ticket", rendered: `Journey '${detail}' applied to ticket`, payload: { additional_tags: ['journey_started'], status: 'open' } }
  }
}

const EVENT_TYPE_LABELS: Record<EventFlowType, string> = {
  phase_activated: 'JOURNEY_PHASE_STARTED',
  card_completed: 'JOURNEY_CARD_COMPLETED',
  phase_completed: 'JOURNEY_PHASE_COMPLETED',
  card_removed: 'JOURNEY_CARD_REMOVED',
  journey_applied: 'JOURNEY_STARTED',
}

const TRIGGER_LABELS: Record<EventFlowType, string> = {
  phase_activated: 'Phase Activated',
  card_completed: 'Card Completed',
  phase_completed: 'Phase Completed',
  card_removed: 'Card Removed',
  journey_applied: 'Journey Applied',
}

const NODE_DESCRIPTIONS: Record<string, string> = {
  trigger: 'The journey event that fires when the agent or end-user takes an action. Entry point of the ticket update pipeline.',
  processor: 'JourneysEventProcessor receives the event, looks up ticket_update_definitions on the phase, and builds the Liquid drop context.',
  renderer: 'Liquid template engine renders templates like "{{phase.name}} started" using the drop context assembled by the event processor.',
  updater: 'TicketUpdateProcessor normalizes the rendered payload (converts tag strings to arrays, handles comments) and routes to the V2 pipeline.',
  pipeline: 'V2 pipeline batches updates: Request creation → Group merging (per-ticket) → Batch building (max 100 tickets). Runs async via Sidekiq.',
  zendesk: 'BatchProcessor converts the internal format to Zendesk API format and sends the batch update.',
  'end-user-notify': 'Portal push notification sent to the end-user, visible in their journey view.',
  'agent-notify': 'Inline notification or toast appears in the agent sidebar.',
}

// ---------------------------------------------------------------------------
// Bezier path between two nodes (for the SVG edge overlay)
// ---------------------------------------------------------------------------

function bezierPath(from: CanvasNode, to: CanvasNode): string {
  const x1 = from.x + NODE_W
  const y1 = from.y + NODE_H / 2
  const x2 = to.x
  const y2 = to.y + NODE_H / 2
  const dx = Math.abs(x2 - x1)
  const cp = Math.max(dx * 0.45, 40)
  return `M ${x1} ${y1} C ${x1 + cp} ${y1}, ${x2 - cp} ${y2}, ${x2} ${y2}`
}

// ---------------------------------------------------------------------------
// Zoom controls bar (sits inside TransformWrapper context)
// ---------------------------------------------------------------------------

function ZoomControls() {
  const { zoomIn, zoomOut, resetTransform, centerView } = useControls()
  return (
    <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 bg-white rounded-lg shadow-md border border-gray-200 p-1">
      <button onClick={() => zoomIn()} className="p-1.5 hover:bg-gray-100 rounded-md transition-colors" title="Zoom in">
        <ZoomIn size={15} className="text-gray-600" />
      </button>
      <button onClick={() => zoomOut()} className="p-1.5 hover:bg-gray-100 rounded-md transition-colors" title="Zoom out">
        <ZoomOut size={15} className="text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-200" />
      <button onClick={() => centerView(0.65)} className="p-1.5 hover:bg-gray-100 rounded-md transition-colors" title="Fit to view">
        <Maximize2 size={15} className="text-gray-600" />
      </button>
      <button onClick={() => resetTransform()} className="p-1.5 hover:bg-gray-100 rounded-md transition-colors" title="Reset">
        <RotateCcw size={15} className="text-gray-600" />
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Single canvas node (HTML div, not SVG)
// ---------------------------------------------------------------------------

function PipelineNode({
  node,
  isActive,
  isIdle,
  onClick,
}: {
  node: CanvasNode
  isActive: boolean
  isIdle: boolean
  onClick: () => void
}) {
  const Icon = ICON_MAP[node.iconName] || Zap

  return (
    <div
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className="absolute select-none cursor-pointer group"
      style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H }}
    >
      {/* Glow ring */}
      {isActive && (
        <div
          className="absolute -inset-[5px] rounded-2xl animate-pulse"
          style={{ boxShadow: `0 0 20px 4px ${node.color}30, 0 0 0 2px ${node.color}50` }}
        />
      )}

      {/* Card body */}
      <div
        className={`relative w-full h-full rounded-xl border-[1.5px] overflow-hidden transition-all duration-300 ${
          isActive
            ? 'shadow-lg scale-[1.02]'
            : isIdle
            ? 'shadow-sm group-hover:shadow-md group-hover:scale-[1.01]'
            : 'shadow-none opacity-40'
        }`}
        style={{
          backgroundColor: isActive ? node.bgLight : isIdle ? '#ffffff' : '#f9fafb',
          borderColor: isActive ? node.color : isIdle ? '#e5e7eb' : '#f3f4f6',
        }}
      >
        {/* Left accent bar */}
        <div
          className="absolute left-0 top-0 bottom-0 w-[5px] rounded-l-xl transition-colors"
          style={{ backgroundColor: isActive ? node.color : isIdle ? node.color + '60' : '#d1d5db' }}
        />

        <div className="flex items-center gap-3 pl-5 pr-3 h-full">
          {/* Icon */}
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all"
            style={{
              backgroundColor: isActive ? node.color + '18' : isIdle ? node.color + '0c' : '#f3f4f6',
            }}
          >
            <Icon
              size={20}
              style={{ color: isActive ? node.color : isIdle ? node.color + 'bb' : '#9ca3af' }}
              strokeWidth={1.8}
            />
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <div
              className={`text-[13px] font-semibold leading-tight truncate transition-colors ${
                isActive ? 'text-gray-900' : isIdle ? 'text-gray-700' : 'text-gray-400'
              }`}
            >
              {node.label}
            </div>
            {node.subtitle && (
              <div
                className={`text-[11px] leading-tight mt-1 truncate transition-colors ${
                  isActive ? 'text-gray-500' : isIdle ? 'text-gray-400' : 'text-gray-300'
                }`}
              >
                {node.subtitle}
              </div>
            )}
          </div>

          {/* Active status dot */}
          {isActive && (
            <div className="w-2.5 h-2.5 rounded-full animate-pulse flex-shrink-0" style={{ backgroundColor: node.color }} />
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Node detail popover
// ---------------------------------------------------------------------------

function NodePopover({
  node,
  event,
  position,
  onClose,
}: {
  node: CanvasNode
  event: CanvasEvent | null
  position: { x: number; y: number }
  onClose: () => void
}) {
  const Icon = ICON_MAP[node.iconName] || Zap

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="absolute z-50 bg-white rounded-xl shadow-2xl border border-gray-200 w-[340px] overflow-hidden"
        style={{ left: position.x, top: position.y }}
      >
        {/* Header */}
        <div className="px-4 py-3 flex items-center gap-3 border-b border-gray-100" style={{ backgroundColor: node.bgLight }}>
          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: node.color + '20' }}>
            <Icon size={18} style={{ color: node.color }} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-gray-900">{node.label}</h4>
            {node.subtitle && <p className="text-[11px] text-gray-500">{node.subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/60 rounded-lg transition-colors">
            <X size={14} className="text-gray-400" />
          </button>
        </div>

        {/* Description */}
        <div className="px-4 py-3">
          <p className="text-xs text-gray-600 leading-relaxed">{NODE_DESCRIPTIONS[node.id]}</p>
        </div>

        {/* Latest event data */}
        {event && (
          <div className="px-4 pb-4 space-y-2">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Latest Event</div>
            {event.liquidTemplate && (
              <div>
                <div className="text-[10px] text-gray-500 mb-0.5">Liquid Template</div>
                <code className="block text-[11px] bg-purple-50 text-purple-700 rounded-lg px-2.5 py-1.5 font-mono leading-relaxed">{event.liquidTemplate}</code>
              </div>
            )}
            {event.renderedOutput && (
              <div>
                <div className="text-[10px] text-gray-500 mb-0.5">Rendered Output</div>
                <code className="block text-[11px] bg-green-50 text-green-700 rounded-lg px-2.5 py-1.5 font-mono leading-relaxed">{event.renderedOutput}</code>
              </div>
            )}
            {event.payload && (
              <div>
                <div className="text-[10px] text-gray-500 mb-0.5">Payload</div>
                <pre className="text-[10px] bg-gray-50 text-gray-600 rounded-lg px-2.5 py-1.5 font-mono overflow-x-auto max-h-[80px] leading-relaxed">
                  {JSON.stringify(event.payload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// Event log entry
// ---------------------------------------------------------------------------

function EventLogEntry({ event }: { event: CanvasEvent }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="border-b border-gray-100 last:border-b-0">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-gray-50 transition-colors text-left"
      >
        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
        <span className="text-[10px] text-gray-400 font-mono flex-shrink-0 tabular-nums">
          {event.timestamp.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
        <span className="text-[10px] font-bold text-gray-600 flex-shrink-0">{event.eventType}</span>
        <span className="text-[10px] text-gray-500 truncate flex-1">{event.renderedOutput || event.triggerLabel}</span>
        {expanded ? <ChevronUp size={12} className="text-gray-400" /> : <ChevronDown size={12} className="text-gray-400" />}
      </button>
      {expanded && (
        <div className="px-3 pb-2.5 pl-8 space-y-1.5">
          {event.liquidTemplate && (
            <div>
              <span className="text-[9px] text-gray-400">Template: </span>
              <code className="text-[10px] text-purple-600 font-mono">{event.liquidTemplate}</code>
            </div>
          )}
          {event.renderedOutput && (
            <div>
              <span className="text-[9px] text-gray-400">Output: </span>
              <code className="text-[10px] text-green-600 font-mono">{event.renderedOutput}</code>
            </div>
          )}
          {event.payload && (
            <pre className="text-[9px] text-gray-600 font-mono bg-gray-50 rounded-lg px-2 py-1.5 overflow-x-auto">{JSON.stringify(event.payload, null, 2)}</pre>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function EventCanvas() {
  const { activeTicket } = useJourneyContext()

  const [events, setEvents] = useState<CanvasEvent[]>([])
  const [activeFlow, setActiveFlow] = useState<{ nodeIds: Set<string>; edgeIds: Set<string> } | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [popoverPos, setPopoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [currentTriggerLabel, setCurrentTriggerLabel] = useState('Event Trigger')
  const [currentTriggerSubtitle, setCurrentTriggerSubtitle] = useState<string | undefined>(undefined)
  const [isLogCollapsed, setIsLogCollapsed] = useState(false)

  const prevTicketRef = useRef<{
    activatedPhaseIds: Set<string>
    completedCardIds: Set<string>
    removedCardIds: Set<string>
    journeyId: string | null
  }>({ activatedPhaseIds: new Set(), completedCardIds: new Set(), removedCardIds: new Set(), journeyId: null })

  const logEndRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  const nodes = buildNodes(currentTriggerLabel, currentTriggerSubtitle)
  const edges = buildEdges()
  const nodeMap = new Map(nodes.map(n => [n.id, n]))

  // Canvas size (based on node positions)
  const canvasW = Math.max(...nodes.map(n => n.x + NODE_W)) + 80
  const canvasH = Math.max(...nodes.map(n => n.y + NODE_H)) + 80

  // Fire an event flow animation
  const fireEvent = useCallback((flowType: EventFlowType, detail: string) => {
    const flow = getFlowPath(flowType)
    const liquid = getLiquidInfo(flowType, detail)

    const newEvent: CanvasEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date(),
      eventType: EVENT_TYPE_LABELS[flowType],
      triggerLabel: TRIGGER_LABELS[flowType],
      liquidTemplate: liquid.template,
      renderedOutput: liquid.rendered,
      payload: liquid.payload,
      activeNodeIds: flow.nodeIds,
      activeEdgeIds: flow.edgeIds,
    }

    setCurrentTriggerLabel(TRIGGER_LABELS[flowType])
    setCurrentTriggerSubtitle(detail)
    setEvents(prev => [...prev.slice(-49), newEvent])
    setActiveFlow({ nodeIds: new Set(flow.nodeIds), edgeIds: new Set(flow.edgeIds) })
  }, [])

  // Detect changes in activeTicket and fire events
  useEffect(() => {
    const prev = prevTicketRef.current

    if (!activeTicket) {
      prevTicketRef.current = { activatedPhaseIds: new Set(), completedCardIds: new Set(), removedCardIds: new Set(), journeyId: null }
      return
    }

    const { journey, activatedPhaseIds, completedCardIds, removedCardIds } = activeTicket

    if (prev.journeyId !== journey.id) {
      prevTicketRef.current = { activatedPhaseIds: new Set(activatedPhaseIds), completedCardIds: new Set(completedCardIds), removedCardIds: new Set(removedCardIds), journeyId: journey.id }
      fireEvent('journey_applied', journey.name)
      return
    }

    const newActivated = [...activatedPhaseIds].filter(id => !prev.activatedPhaseIds.has(id))
    for (const phaseId of newActivated) {
      const phase = journey.phases.find(p => p.id === phaseId)
      if (phase) fireEvent('phase_activated', phase.name)
    }

    const newCompleted = [...completedCardIds].filter(id => !prev.completedCardIds.has(id))
    for (const cardId of newCompleted) {
      for (const phase of journey.phases) {
        const card = phase.cards.find(c => c.id === cardId)
        if (card) {
          fireEvent('card_completed', card.title)
          const endUserCards = phase.cards.filter(c => !removedCardIds.has(c.id))
          if (endUserCards.length > 0 && endUserCards.every(c => completedCardIds.has(c.id))) {
            setTimeout(() => fireEvent('phase_completed', phase.name), 800)
          }
          break
        }
      }
    }

    const newRemoved = [...removedCardIds].filter(id => !prev.removedCardIds.has(id))
    for (const cardId of newRemoved) {
      for (const phase of journey.phases) {
        const card = phase.cards.find(c => c.id === cardId)
        if (card) { fireEvent('card_removed', card.title); break }
      }
    }

    prevTicketRef.current = { activatedPhaseIds: new Set(activatedPhaseIds), completedCardIds: new Set(completedCardIds), removedCardIds: new Set(removedCardIds), journeyId: journey.id }
  }, [activeTicket, fireEvent])

  // Auto-scroll log
  useEffect(() => { logEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [events])

  // Handle node click for popover
  const handleNodeClick = useCallback((nodeId: string) => {
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null)
      return
    }
    const node = nodeMap.get(nodeId)
    if (!node) return
    // Position popover near the node in the canvas viewport
    const container = canvasRef.current
    if (container) {
      const rect = container.getBoundingClientRect()
      // We'll just use a fixed position relative to the container
      setPopoverPos({
        x: Math.min(rect.width - 360, Math.max(10, node.x - 60)),
        y: Math.min(rect.height - 200, Math.max(10, node.y + NODE_H + 16)),
      })
    }
    setSelectedNodeId(nodeId)
  }, [selectedNodeId, nodeMap])

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) : null
  const lastEvent = events.length > 0 ? events[events.length - 1] : null

  // Empty state
  if (!activeTicket) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#fafafa] px-8">
        <div className="text-center">
          <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-gray-200">
            <Activity className="w-9 h-9 text-gray-300" />
          </div>
          <h3 className="text-sm font-semibold text-gray-500 mb-1.5">Backend Event Canvas</h3>
          <p className="text-xs text-gray-400 max-w-[280px] leading-relaxed">
            Apply a journey to see the real-time ticket update pipeline. Events flow from trigger through processing to Zendesk API.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-[#fafafa] overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-2.5 bg-white border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-indigo-50 flex items-center justify-center">
            <Activity size={14} className="text-indigo-500" />
          </div>
          <span className="text-xs font-semibold text-gray-700">Backend Event Pipeline</span>
          {activeFlow && (
            <span className="flex items-center gap-1.5 text-[10px] font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Processing
            </span>
          )}
        </div>
        <span className="text-[10px] text-gray-400 tabular-nums">{events.length} events</span>
      </div>

      {/* Canvas area with zoom/pan */}
      <div className="flex-1 min-h-0 relative" ref={canvasRef}>
        <TransformWrapper
          initialScale={0.68}
          minScale={0.3}
          maxScale={2}
          centerOnInit
          limitToBounds={false}
          panning={{ velocityDisabled: true }}
        >
          <ZoomControls />
          <TransformComponent
            wrapperStyle={{ width: '100%', height: '100%' }}
            contentStyle={{ width: canvasW, height: canvasH }}
          >
            {/* Dot grid background */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(circle, #d1d5db 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* SVG edges layer */}
            <svg
              width={canvasW}
              height={canvasH}
              className="absolute inset-0 pointer-events-none"
              style={{ overflow: 'visible' }}
            >
              {edges.map(edge => {
                const from = nodeMap.get(edge.from)
                const to = nodeMap.get(edge.to)
                if (!from || !to) return null
                const isActive = activeFlow?.edgeIds.has(edge.id) ?? false
                const d = bezierPath(from, to)

                return (
                  <g key={edge.id}>
                    {/* Base line */}
                    <path
                      d={d}
                      fill="none"
                      stroke={isActive ? from.color : '#d1d5db'}
                      strokeWidth={isActive ? 3 : 2}
                      strokeLinecap="round"
                      opacity={isActive ? 0.35 : 0.5}
                    />
                    {/* Animated dash */}
                    {isActive && (
                      <path
                        d={d}
                        fill="none"
                        stroke={from.color}
                        strokeWidth={3}
                        strokeLinecap="round"
                        strokeDasharray="10 8"
                        className="ec-dash-anim"
                      />
                    )}
                    {/* Endpoint dot */}
                    {isActive && (
                      <circle cx={to.x} cy={to.y + NODE_H / 2} r={4} fill={from.color} />
                    )}
                  </g>
                )
              })}
            </svg>

            {/* HTML nodes layer */}
            {nodes.map(node => {
              const isActive = activeFlow?.nodeIds.has(node.id) ?? false
              return (
                <PipelineNode
                  key={node.id}
                  node={node}
                  isActive={isActive}
                  isIdle={false}
                  onClick={() => handleNodeClick(node.id)}
                />
              )
            })}
          </TransformComponent>
        </TransformWrapper>

        {/* Popover layer (outside TransformComponent so it's not scaled) */}
        {selectedNode && (
          <NodePopover
            node={selectedNode}
            event={lastEvent}
            position={popoverPos}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>

      {/* Event Log */}
      <div className={`flex-shrink-0 bg-white border-t border-gray-200 ${isLogCollapsed ? '' : 'max-h-[220px]'}`}>
        <button
          onClick={() => setIsLogCollapsed(!isLogCollapsed)}
          className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Event Log</span>
            <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-md tabular-nums">{events.length}</span>
          </div>
          {isLogCollapsed
            ? <ChevronUp size={12} className="text-gray-400" />
            : <ChevronDown size={12} className="text-gray-400" />}
        </button>
        {!isLogCollapsed && (
          <div className="overflow-y-auto max-h-[175px] border-t border-gray-100">
            {events.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-[10px] text-gray-400">No events yet. Activate a phase or complete a card to see the pipeline in action.</p>
              </div>
            ) : (
              <>
                {events.map(evt => <EventLogEntry key={evt.id} event={evt} />)}
                <div ref={logEndRef} />
              </>
            )}
          </div>
        )}
      </div>

      {/* Dash animation CSS */}
      <style>{`
        @keyframes ec-dash {
          to { stroke-dashoffset: -36; }
        }
        .ec-dash-anim {
          animation: ec-dash 0.7s linear infinite;
        }
      `}</style>
    </div>
  )
}
