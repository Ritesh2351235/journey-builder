import { useEffect, useRef } from 'react'

interface Column {
  name: string
  type: string
  pk?: boolean
  fk?: string
  nullable?: boolean
  default?: string
}

interface Table {
  name: string
  label: string
  group: 'design' | 'runtime' | 'platform'
  columns: Column[]
  x: number
  y: number
}

interface Relation {
  from: string
  to: string
  type: '1:N' | '1:1'
}

const tables: Table[] = [
  {
    name: 'installations', label: 'Installation', group: 'platform', x: 60, y: 60,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
  {
    name: 'journey_definitions', label: 'JourneyDefinition', group: 'design', x: 420, y: 60,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'installation_id', type: 'BigInt', fk: 'installations.id' },
      { name: 'name', type: 'VarChar(255)' },
      { name: 'description', type: 'Text', nullable: true },
      { name: 'status', type: 'Int', default: '0' },
      { name: 'published_at', type: 'DateTime', nullable: true },
      { name: 'deleted_at', type: 'DateTime', nullable: true },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
  {
    name: 'journey_phase_definitions', label: 'JourneyPhaseDefinition', group: 'design', x: 800, y: 60,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'journey_definition_id', type: 'BigInt', fk: 'journey_definitions.id' },
      { name: 'name', type: 'VarChar(255)' },
      { name: 'description', type: 'Text', nullable: true },
      { name: 'color_preset', type: 'VarChar(50)', nullable: true },
      { name: 'icon_preset', type: 'VarChar(50)', nullable: true },
      { name: 'sequence', type: 'Int' },
      { name: 'visibility', type: 'Json' },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
  {
    name: 'journey_card_definitions', label: 'JourneyCardDefinition', group: 'design', x: 1180, y: 60,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'journey_phase_definition_id', type: 'BigInt', fk: 'journey_phase_definitions.id' },
      { name: 'card_type', type: 'VarChar(50)' },
      { name: 'title', type: 'VarChar(255)' },
      { name: 'description', type: 'Text', nullable: true },
      { name: 'sequence', type: 'Int' },
      { name: 'is_required', type: 'Boolean', default: 'false' },
      { name: 'assigned_to_role', type: 'VarChar(50)', nullable: true },
      { name: 'visibility', type: 'Json' },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
  {
    name: 'journey_settings', label: 'JourneySettings', group: 'design', x: 420, y: 380,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'journey_definition_id', type: 'BigInt', fk: 'journey_definitions.id' },
      { name: 'branding', type: 'Json' },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
  {
    name: 'journey_instances', label: 'JourneyInstance', group: 'runtime', x: 800, y: 380,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'installation_id', type: 'BigInt', fk: 'installations.id' },
      { name: 'journey_definition_id', type: 'BigInt', fk: 'journey_definitions.id' },
      { name: 'status', type: 'Int', default: '0' },
      { name: 'current_phase_id', type: 'BigInt', nullable: true, fk: 'journey_phase_definitions.id' },
      { name: 'progress', type: 'Json' },
      { name: 'started_at', type: 'DateTime', nullable: true },
      { name: 'completed_at', type: 'DateTime', nullable: true },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
  {
    name: 'journey_submissions', label: 'JourneySubmission', group: 'runtime', x: 1180, y: 380,
    columns: [
      { name: 'id', type: 'BigInt', pk: true },
      { name: 'journey_instance_id', type: 'BigInt', fk: 'journey_instances.id' },
      { name: 'journey_card_definition_id', type: 'BigInt', fk: 'journey_card_definitions.id' },
      { name: 'submitted_data', type: 'Json' },
      { name: 'submitted_at', type: 'DateTime' },
      { name: 'created_at', type: 'DateTime' },
      { name: 'updated_at', type: 'DateTime' },
    ],
  },
]

const relations: Relation[] = [
  { from: 'installations.id', to: 'journey_definitions.installation_id', type: '1:N' },
  { from: 'installations.id', to: 'journey_instances.installation_id', type: '1:N' },
  { from: 'journey_definitions.id', to: 'journey_phase_definitions.journey_definition_id', type: '1:N' },
  { from: 'journey_phase_definitions.id', to: 'journey_card_definitions.journey_phase_definition_id', type: '1:N' },
  { from: 'journey_definitions.id', to: 'journey_settings.journey_definition_id', type: '1:1' },
  { from: 'journey_definitions.id', to: 'journey_instances.journey_definition_id', type: '1:N' },
  { from: 'journey_phase_definitions.id', to: 'journey_instances.current_phase_id', type: '1:N' },
  { from: 'journey_instances.id', to: 'journey_submissions.journey_instance_id', type: '1:N' },
  { from: 'journey_card_definitions.id', to: 'journey_submissions.journey_card_definition_id', type: '1:N' },
]

const ROW_H = 22
const HEADER_H = 36
const TABLE_W = 310
const PADDING = 12

const groupColors = {
  platform: { header: '#059669', headerText: '#fff', bg: '#ecfdf5', border: '#a7f3d0' },
  design: { header: '#3b82f6', headerText: '#fff', bg: '#eff6ff', border: '#bfdbfe' },
  runtime: { header: '#8b5cf6', headerText: '#fff', bg: '#f5f3ff', border: '#c4b5fd' },
}

function getTableRect(t: Table) {
  const h = HEADER_H + t.columns.length * ROW_H + PADDING
  return { x: t.x, y: t.y, w: TABLE_W, h }
}

function getAnchor(tableName: string, colName: string, side: 'left' | 'right') {
  const t = tables.find(tb => tb.name === tableName)!
  const rect = getTableRect(t)
  const colIdx = t.columns.findIndex(c => c.name === colName)
  const cy = rect.y + HEADER_H + colIdx * ROW_H + ROW_H / 2
  const cx = side === 'left' ? rect.x : rect.x + rect.w
  return { x: cx, y: cy }
}

export default function SchemaPage() {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    let isPanning = false
    let startX = 0, startY = 0
    const vb = { x: -20, y: -20, w: 1560, h: 700 }

    function updateViewBox() {
      svg!.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`)
    }
    updateViewBox()

    function onWheel(e: WheelEvent) {
      e.preventDefault()
      const scale = e.deltaY > 0 ? 1.05 : 0.95
      const pt = svg!.createSVGPoint()
      pt.x = e.clientX; pt.y = e.clientY
      const svgP = pt.matrixTransform(svg!.getScreenCTM()!.inverse())
      vb.x = svgP.x - (svgP.x - vb.x) * scale
      vb.y = svgP.y - (svgP.y - vb.y) * scale
      vb.w *= scale; vb.h *= scale
      updateViewBox()
    }

    function onDown(e: MouseEvent) { isPanning = true; startX = e.clientX; startY = e.clientY }
    function onMove(e: MouseEvent) {
      if (!isPanning) return
      const ctm = svg!.getScreenCTM()!
      const dx = (e.clientX - startX) / ctm.a
      const dy = (e.clientY - startY) / ctm.d
      vb.x -= dx; vb.y -= dy
      startX = e.clientX; startY = e.clientY
      updateViewBox()
    }
    function onUp() { isPanning = false }

    svg.addEventListener('wheel', onWheel, { passive: false })
    svg.addEventListener('mousedown', onDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      svg.removeEventListener('wheel', onWheel)
      svg.removeEventListener('mousedown', onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  return (
    <div className="h-screen w-screen bg-[#fafafa] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-6 py-3 border-b bg-white flex-shrink-0">
        <div className="flex items-center gap-3">
          <a href="/" className="text-sm text-blue-600 hover:underline">&larr; Builder</a>
          <span className="text-sm text-gray-300">|</span>
          <h1 className="text-sm font-bold text-gray-800">Database Schema (V0) — 7 Tables</h1>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Platform (1)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-500 inline-block" /> Design-time (4)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-violet-500 inline-block" /> Runtime (2)</span>
          <span className="text-gray-400 ml-2">Scroll to zoom, drag to pan</span>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox="-20 -20 1560 700"
        className="flex-1 cursor-grab active:cursor-grabbing"
        style={{ userSelect: 'none' }}
      >
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <path d="M0,0 L8,3 L0,6" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
          </marker>
          <marker id="diamond" markerWidth="10" markerHeight="8" refX="0" refY="4" orient="auto">
            <path d="M0,4 L5,0 L10,4 L5,8 Z" fill="#94a3b8" />
          </marker>
          <filter id="shadow" x="-4%" y="-4%" width="108%" height="112%">
            <feDropShadow dx="0" dy="1" stdDeviation="3" floodOpacity="0.08" />
          </filter>
        </defs>

        {/* Relations */}
        {relations.map((rel, i) => {
          const [fromTable, fromCol] = rel.from.split('.')
          const [toTable, toCol] = rel.to.split('.')
          const fromRect = getTableRect(tables.find(t => t.name === fromTable)!)
          const toRect = getTableRect(tables.find(t => t.name === toTable)!)

          let fromSide: 'left' | 'right' = 'right'
          let toSide: 'left' | 'right' = 'left'
          if (fromRect.x > toRect.x + toRect.w) { fromSide = 'left'; toSide = 'right' }
          else if (fromRect.x + fromRect.w < toRect.x) { fromSide = 'right'; toSide = 'left' }
          else if (fromRect.x > toRect.x) { fromSide = 'left'; toSide = 'left' }
          else { fromSide = 'right'; toSide = 'right' }

          if (Math.abs(fromRect.x - toRect.x) < TABLE_W) {
            if (fromRect.y < toRect.y) { fromSide = 'right'; toSide = 'right' }
            else { fromSide = 'left'; toSide = 'left' }
          }

          const a = getAnchor(fromTable, fromCol, fromSide)
          const b = getAnchor(toTable, toCol, toSide)
          const offsetFrom = fromSide === 'right' ? 40 : -40
          const offsetTo = toSide === 'left' ? -40 : 40
          const path = `M${a.x},${a.y} C${a.x + offsetFrom},${a.y} ${b.x + offsetTo},${b.y} ${b.x},${b.y}`

          return (
            <g key={i}>
              <path
                d={path} fill="none" stroke="#94a3b8" strokeWidth="1.5"
                strokeDasharray={rel.type === '1:1' ? '6,3' : 'none'}
                markerEnd="url(#arrow)" markerStart="url(#diamond)"
              />
              <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} textAnchor="middle" className="text-[9px] fill-gray-400 font-medium">
                {rel.type}
              </text>
            </g>
          )
        })}

        {/* Tables */}
        {tables.map((table) => {
          const rect = getTableRect(table)
          const colors = groupColors[table.group]
          return (
            <g key={table.name} filter="url(#shadow)">
              <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={8} fill={colors.bg} stroke={colors.border} strokeWidth={1.5} />
              <rect x={rect.x} y={rect.y} width={rect.w} height={HEADER_H} rx={8} fill={colors.header} />
              <rect x={rect.x} y={rect.y + HEADER_H - 8} width={rect.w} height={8} fill={colors.header} />
              <text x={rect.x + 14} y={rect.y + 23} className="text-[13px] font-bold" fill={colors.headerText}>
                {table.label}
              </text>
              {table.columns.map((col, ci) => {
                const cy = rect.y + HEADER_H + ci * ROW_H + ROW_H / 2 + 4
                return (
                  <g key={col.name}>
                    {ci > 0 && (
                      <line x1={rect.x + 8} y1={rect.y + HEADER_H + ci * ROW_H} x2={rect.x + rect.w - 8} y2={rect.y + HEADER_H + ci * ROW_H} stroke={colors.border} strokeWidth={0.5} />
                    )}
                    {col.pk && <text x={rect.x + 10} y={cy} className="text-[9px] font-bold fill-amber-500">PK</text>}
                    {col.fk && !col.pk && <text x={rect.x + 10} y={cy} className="text-[9px] font-bold fill-violet-500">FK</text>}
                    <text x={rect.x + (col.pk || col.fk ? 32 : 14)} y={cy}
                      className={`text-[11px] ${col.fk ? 'fill-violet-700 font-semibold' : col.pk ? 'fill-amber-700 font-semibold' : 'fill-gray-700'}`}
                    >
                      {col.name}
                    </text>
                    <text x={rect.x + rect.w - 10} y={cy} textAnchor="end" className="text-[10px] fill-gray-400">
                      {col.type}{col.nullable ? '?' : ''}{col.default ? ` = ${col.default}` : ''}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
