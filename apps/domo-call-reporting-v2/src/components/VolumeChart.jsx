import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const LABEL_ANCHOR_KEY = '_labelAnchor'
const DISPLAY_LABEL_KEY = '_displayLabel'

function CustomLegend({ series, activeSeries, onToggle, onHover, onLeave }) {
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 px-2">
      {series.map((item) => {
        const active = activeSeries == null || activeSeries === item.name
        return (
          <button
            key={item.name}
            type="button"
            onClick={() => onToggle(item.name)}
            onMouseEnter={() => onHover(item.name)}
            onMouseLeave={onLeave}
            className={`inline-flex items-center gap-2 text-sm transition-opacity ${
              active ? 'opacity-100' : 'opacity-35'
            }`}
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="font-medium text-ink">{item.name}</span>
            <span className="text-muted">{item.count}</span>
          </button>
        )
      })}
    </div>
  )
}

function MonthTick({ x, y, payload, onMonthEnter, onMonthLeave }) {
  return (
    <g
      transform={`translate(${x},${y})`}
      onMouseEnter={() => onMonthEnter({ label: payload.value, x })}
      onMouseLeave={onMonthLeave}
      style={{ cursor: 'pointer' }}
    >
      <text dy={14} textAnchor="middle" fill="#6b7280" fontSize={12}>
        {payload.value}
      </text>
      <rect x={-28} y={0} width={56} height={32} fill="transparent" />
    </g>
  )
}

function MonthBreakdownTooltip({ point, series, anchorLabel, x }) {
  if (!point) return null

  return (
    <div
      className="pointer-events-none absolute top-2 z-10 w-56 -translate-x-1/2 rounded-lg border border-border bg-white p-3 text-sm shadow-lg"
      style={{ left: x }}
    >
      <p className="mb-2 font-semibold text-ink">{anchorLabel}</p>
      <ul className="space-y-1">
        {series.map((item) => {
          const value = point[item.name] ?? 0
          if (!value) return null
          return (
            <li key={item.name} className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-ink">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-medium text-muted">{value}</span>
            </li>
          )
        })}
      </ul>
      <div className="mt-2 flex justify-between border-t border-border pt-2 font-semibold text-ink">
        <span>Total</span>
        <span>{point.total ?? 0}</span>
      </div>
    </div>
  )
}

function BarValueLabel({ x, y, width, value }) {
  if (value == null || value === 0 || value === '') return null
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      fill="#9ca3af"
      textAnchor="middle"
      fontSize={12}
      fontWeight={600}
    >
      {value}
    </text>
  )
}

export default function VolumeChart({ data, series, legendSeries }) {
  const [pinnedSeries, setPinnedSeries] = useState(null)
  const [hoveredSeries, setHoveredSeries] = useState(null)
  const [hoveredMonth, setHoveredMonth] = useState(null)

  const chartSeries = useMemo(() => series ?? [], [series])
  const legendItems = useMemo(
    () => legendSeries ?? series ?? [],
    [legendSeries, series],
  )
  const activeSeries = hoveredSeries ?? pinnedSeries

  // Remount when series order/membership changes so stack order cannot stick
  // from a previous date range (Recharts can keep the first registration order).
  const stackKey = useMemo(
    () => chartSeries.map((item) => `${item.name}:${item.count}`).join('|'),
    [chartSeries],
  )

  // Tiny top stack segment so every month with calls has a label anchor.
  // First <Bar> = bottom of stack; this anchor is last so the total sits on top.
  const chartData = useMemo(
    () =>
      data.map((row) => {
        const seriesSum = chartSeries.reduce(
          (sum, item) => sum + (row[item.name] ?? 0),
          0,
        )
        const display = activeSeries ? (row[activeSeries] ?? 0) : seriesSum
        return {
          ...row,
          total: seriesSum,
          [LABEL_ANCHOR_KEY]: seriesSum > 0 ? 0.0001 : 0,
          [DISPLAY_LABEL_KEY]: display,
        }
      }),
    [data, chartSeries, activeSeries],
  )

  const monthPoint = useMemo(
    () => chartData.find((row) => row.label === hoveredMonth?.label) ?? null,
    [chartData, hoveredMonth],
  )

  function handleToggle(name) {
    setPinnedSeries((current) => (current === name ? null : name))
  }

  return (
    <section className="mb-6 rounded-xl border border-border bg-panel p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-ink">Monthly call volume</h2>
        <p className="text-sm text-muted">
          Totals above each bar · hover a series to focus it · hover a month label
          for the full breakdown
        </p>
      </div>

      <div className="relative h-[360px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            key={stackKey || 'empty'}
            data={chartData}
            margin={{ top: 24, right: 8, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis
              dataKey="label"
              tick={(props) => (
                <MonthTick
                  {...props}
                  onMonthEnter={setHoveredMonth}
                  onMonthLeave={() => setHoveredMonth(null)}
                />
              )}
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
              height={40}
              interval={0}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#6b7280', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={false} content={() => null} />
            <Legend content={() => null} />
            {chartSeries.map((item) => {
              const dimmed = activeSeries != null && activeSeries !== item.name
              return (
                <Bar
                  key={item.name}
                  dataKey={item.name}
                  stackId="calls"
                  fill={item.color}
                  fillOpacity={dimmed ? 0.18 : 1}
                  isAnimationActive={false}
                  onMouseEnter={() => setHoveredSeries(item.name)}
                  onMouseLeave={() => setHoveredSeries(null)}
                />
              )
            })}
            <Bar
              dataKey={LABEL_ANCHOR_KEY}
              stackId="calls"
              fill="transparent"
              legendType="none"
              isAnimationActive={false}
              tooltipType="none"
            >
              <LabelList dataKey={DISPLAY_LABEL_KEY} content={<BarValueLabel />} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        {monthPoint && hoveredMonth ? (
          <MonthBreakdownTooltip
            point={monthPoint}
            series={legendItems}
            anchorLabel={hoveredMonth.label}
            x={hoveredMonth.x}
          />
        ) : null}
      </div>

      <CustomLegend
        series={legendItems}
        activeSeries={activeSeries}
        onToggle={handleToggle}
        onHover={setHoveredSeries}
        onLeave={() => setHoveredSeries(null)}
      />
    </section>
  )
}
