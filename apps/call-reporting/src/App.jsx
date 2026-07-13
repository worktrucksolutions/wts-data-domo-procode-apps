import { useMemo, useState } from 'react'
import CallLog from './components/CallLog'
import KpiRow from './components/KpiRow'
import PageHeader from './components/PageHeader'
import VolumeChart from './components/VolumeChart'
import {
  filterByRange,
  formatDayInput,
  getTrailing12Range,
  monthsBetween,
  parseDayInput,
  resolveDayRange,
  resolveMonthRange,
  toMonthKey,
} from './lib/dateRange'
import { buildStackedVolume, computeKpis } from './lib/metrics'
import { parseCallsCsv } from './lib/parseCalls'
import csvText from '../call_data.csv?raw'

const TODAY = new Date()
const TRAILING = getTrailing12Range(TODAY)

function buildMonthOptions(start, end) {
  return monthsBetween(start, end)
}

export default function App() {
  const calls = useMemo(() => parseCallsCsv(csvText), [])

  const monthOptions = useMemo(() => {
    const dataDates = calls.map((row) => row.callDatetime).filter(Boolean)
    const earliest = dataDates.length
      ? new Date(Math.min(...dataDates.map((d) => d.getTime())))
      : TRAILING.start
    const latest = dataDates.length
      ? new Date(Math.max(...dataDates.map((d) => d.getTime())))
      : TODAY
    const rangeStart = earliest < TRAILING.start ? earliest : TRAILING.start
    const rangeEnd = latest > TODAY ? latest : TODAY
    return buildMonthOptions(rangeStart, rangeEnd)
  }, [calls])

  const [fromMonth, setFromMonth] = useState(() => toMonthKey(TRAILING.start))
  const [toMonth, setToMonth] = useState(() => toMonthKey(TODAY))
  const [fromDay, setFromDay] = useState(() => formatDayInput(TRAILING.start))
  const [toDay, setToDay] = useState(() => formatDayInput(TODAY))

  const monthWindow = useMemo(
    () => resolveMonthRange(fromMonth, toMonth, TODAY),
    [fromMonth, toMonth],
  )

  const dayWindow = useMemo(() => {
    const from = parseDayInput(fromDay) || TRAILING.start
    const to = parseDayInput(toDay) || TODAY
    return resolveDayRange(from, to)
  }, [fromDay, toDay])

  const monthRows = useMemo(
    () => filterByRange(calls, monthWindow.start, monthWindow.end),
    [calls, monthWindow],
  )

  const logRows = useMemo(
    () => filterByRange(calls, dayWindow.start, dayWindow.end),
    [calls, dayWindow],
  )

  const kpis = useMemo(() => computeKpis(monthRows), [monthRows])
  const chart = useMemo(
    () => buildStackedVolume(monthRows, monthWindow.start, monthWindow.end),
    [monthRows, monthWindow],
  )

  return (
    <div className="min-h-screen bg-page px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          fromMonth={fromMonth}
          toMonth={toMonth}
          monthOptions={monthOptions}
          callCount={monthRows.length}
          rangeStart={monthWindow.start}
          rangeEnd={monthWindow.end}
          onFromMonthChange={setFromMonth}
          onToMonthChange={setToMonth}
        />
        <KpiRow kpis={kpis} />
        <VolumeChart
          data={chart.data}
          series={chart.series}
          legendSeries={chart.legendSeries}
        />
        <CallLog
          rows={logRows}
          fromDay={fromDay}
          toDay={toDay}
          onFromDayChange={setFromDay}
          onToDayChange={setToDay}
        />
      </div>
    </div>
  )
}
