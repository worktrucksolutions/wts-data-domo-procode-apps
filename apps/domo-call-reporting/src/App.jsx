import { useCallback, useEffect, useMemo, useState } from 'react'
import CallLog from './components/CallLog'
import KpiRow from './components/KpiRow'
import PageHeader from './components/PageHeader'
import VolumeChart from './components/VolumeChart'
import {
  formatDayInput,
  getTrailing12Range,
  parseDayInput,
  resolveDayRange,
  resolveMonthRange,
  toMonthKey,
} from './lib/dateRange'
import {
  computeKpisFromAggregates,
  EMPTY_CHART,
  EMPTY_KPIS,
  fetchCallLog,
  fetchDealers,
  fetchKpiAggregates,
  fetchMonthBounds,
  fetchStackedVolume,
} from './lib/callsApi'
import {
  displayDealerName,
  extractDealerFilter,
  lockHint,
  resolveDealerScope,
  scopeKey,
  subscribeCallsDataUpdated,
  subscribeHostFilters,
} from './lib/pageFilters'

const TODAY = new Date()
const TRAILING = getTrailing12Range(TODAY)

function clampMonthKey(key, minKey, maxKey) {
  if (key < minKey) return minKey
  if (key > maxKey) return maxKey
  return key
}

export default function App() {
  const [fromMonth, setFromMonth] = useState(() => toMonthKey(TRAILING.start))
  const [toMonth, setToMonth] = useState(() => toMonthKey(TODAY))
  const [fromDay, setFromDay] = useState(() => formatDayInput(TRAILING.start))
  const [toDay, setToDay] = useState(() => formatDayInput(TODAY))
  const [monthMin, setMonthMin] = useState(() => toMonthKey(TRAILING.start))
  const [monthMax, setMonthMax] = useState(() => toMonthKey(TODAY))

  const [dealers, setDealers] = useState([])
  const [dealersLoading, setDealersLoading] = useState(true)
  const [dealersError, setDealersError] = useState(null)
  const [hostDealerFilter, setHostDealerFilter] = useState({
    names: [],
    codes: [],
  })
  const [manualScope, setManualScope] = useState(null)

  const [kpis, setKpis] = useState(EMPTY_KPIS)
  const [chart, setChart] = useState(EMPTY_CHART)
  const [logRows, setLogRows] = useState([])
  const [metricsLoading, setMetricsLoading] = useState(false)
  const [logLoading, setLogLoading] = useState(false)
  const [metricsError, setMetricsError] = useState(null)
  const [logError, setLogError] = useState(null)

  const monthWindow = useMemo(
    () => resolveMonthRange(fromMonth, toMonth, TODAY),
    [fromMonth, toMonth],
  )

  const dayWindow = useMemo(() => {
    const from = parseDayInput(fromDay) || TRAILING.start
    const to = parseDayInput(toDay) || TODAY
    return resolveDayRange(from, to)
  }, [fromDay, toDay])

  const autoScope = useMemo(
    () =>
      resolveDealerScope({
        names: hostDealerFilter.names,
        codes: hostDealerFilter.codes,
        dealers,
        dealersLoading,
      }),
    [hostDealerFilter, dealers, dealersLoading],
  )

  const activeScope = autoScope?.locked ? autoScope : manualScope || autoScope
  const hasScope = Boolean(scopeKey(activeScope))
  const dealerLocked = Boolean(autoScope?.locked)
  const selectedDealerKey =
    activeScope?.dealerCode || activeScope?.dealerName || ''
  const selectedDealerLabel = displayDealerName(activeScope, dealers)

  const loadDealers = useCallback((hostFilter) => {
    let cancelled = false
    setDealersLoading(true)
    setDealersError(null)
    // Clear stale options immediately so a prior single dealer cannot stick.
    setDealers([])

    fetchDealers(hostFilter)
      .then((list) => {
        if (cancelled) return
        setDealers(list)
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setDealersError(err?.message || 'Failed to load dealers')
        setDealers([])
      })
      .finally(() => {
        if (!cancelled) setDealersLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeHostFilters((filters) => {
      setHostDealerFilter(extractDealerFilter(filters))
      setManualScope(null)
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchMonthBounds()
      .then((bounds) => {
        if (cancelled || !bounds) return
        const todayKey = toMonthKey(TODAY)
        const minKey = bounds.minKey
        const maxKey =
          bounds.maxKey > todayKey ? bounds.maxKey : todayKey
        setMonthMin(minKey)
        setMonthMax(maxKey)
        setFromMonth((current) => clampMonthKey(current, minKey, maxKey))
        setToMonth((current) => clampMonthKey(current, minKey, maxKey))
      })
      .catch((err) => {
        console.error(err)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Re-fetch dealers whenever page/embed dealer filters change (including clear).
  useEffect(() => {
    return loadDealers(hostDealerFilter)
  }, [hostDealerFilter, loadDealers])

  useEffect(() => {
    const unsubscribe = subscribeCallsDataUpdated(() => {
      loadDealers(hostDealerFilter)
    })
    return unsubscribe
  }, [hostDealerFilter, loadDealers])

  // Drop manual selection if it is no longer in the visible dealer list.
  useEffect(() => {
    if (!manualScope || dealerLocked) return
    const stillVisible = dealers.some((dealer) => {
      if (
        manualScope.dealerCode &&
        String(dealer.code || '').toLowerCase() ===
          String(manualScope.dealerCode).toLowerCase()
      ) {
        return true
      }
      if (
        manualScope.dealerName &&
        dealer.name.toLowerCase() === manualScope.dealerName.toLowerCase()
      ) {
        return true
      }
      return false
    })
    if (!stillVisible && dealers.length > 0) {
      setManualScope(null)
    }
  }, [dealers, manualScope, dealerLocked])

  useEffect(() => {
    if (!hasScope) {
      setKpis(EMPTY_KPIS)
      setChart(EMPTY_CHART)
      setMetricsError(null)
      setMetricsLoading(false)
      return
    }

    let cancelled = false
    setMetricsLoading(true)
    setMetricsError(null)

    const kpisPromise = fetchKpiAggregates(
      activeScope,
      monthWindow.start,
      monthWindow.end,
    )
      .then((aggregates) => {
        if (cancelled) return
        setKpis(computeKpisFromAggregates(aggregates))
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setKpis(EMPTY_KPIS)
        setMetricsError(err?.message || 'Failed to load dealer KPIs')
      })

    const chartPromise = fetchStackedVolume(
      activeScope,
      monthWindow.start,
      monthWindow.end,
    )
      .then((stacked) => {
        if (cancelled) return
        setChart(stacked)
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setChart(EMPTY_CHART)
        setMetricsError(
          (current) => current || err?.message || 'Failed to load volume chart',
        )
      })

    Promise.allSettled([kpisPromise, chartPromise]).finally(() => {
      if (!cancelled) setMetricsLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [hasScope, activeScope, monthWindow.start, monthWindow.end])

  useEffect(() => {
    if (!hasScope) {
      setLogRows([])
      setLogError(null)
      setLogLoading(false)
      return
    }

    let cancelled = false
    setLogLoading(true)
    setLogError(null)

    fetchCallLog(activeScope, dayWindow.start, dayWindow.end)
      .then((rows) => {
        if (cancelled) return
        setLogRows(rows)
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setLogRows([])
        setLogError(err?.message || 'Failed to load call log')
      })
      .finally(() => {
        if (!cancelled) setLogLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [hasScope, activeScope, dayWindow.start, dayWindow.end])

  function handleFromMonthChange(value) {
    const next = clampMonthKey(value, monthMin, monthMax)
    setFromMonth(next)
    // Allow single-month ranges: if From moves past To, pull To along.
    if (next > toMonth) setToMonth(next)
  }

  function handleToMonthChange(value) {
    const next = clampMonthKey(value, monthMin, monthMax)
    setToMonth(next)
    // Allow single-month ranges: if To moves before From, pull From along.
    if (next < fromMonth) setFromMonth(next)
  }

  function handleDealerChange(dealerKey) {
    if (!dealerKey) {
      setManualScope(null)
      return
    }
    const match = dealers.find(
      (dealer) => dealer.code === dealerKey || dealer.name === dealerKey,
    )
    if (!match) {
      setManualScope(null)
      return
    }
    setManualScope({
      dealerCode: match.code || null,
      dealerName: match.name || null,
      locked: false,
      source: 'manual',
    })
  }

  return (
    <div className="min-h-screen bg-page px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          fromMonth={fromMonth}
          toMonth={toMonth}
          monthMin={monthMin}
          monthMax={monthMax}
          callCount={kpis.totalCalls}
          rangeStart={monthWindow.start}
          rangeEnd={monthWindow.end}
          onFromMonthChange={handleFromMonthChange}
          onToMonthChange={handleToMonthChange}
          dealers={dealers}
          selectedDealerId={selectedDealerKey}
          selectedDealerLabel={selectedDealerLabel}
          onDealerChange={handleDealerChange}
          dealersLoading={dealersLoading}
          dealersError={dealersError}
          dealerLocked={dealerLocked}
          lockHint={lockHint(autoScope?.source)}
          hasScope={hasScope}
        />

        {!hasScope ? (
          <div className="mb-6 rounded-xl border border-dashed border-border bg-panel px-5 py-10 text-center text-sm text-muted shadow-sm">
            Select a dealer above to load KPIs, the volume chart, and the call
            log.
          </div>
        ) : null}

        {metricsError ? (
          <p className="mb-4 text-sm text-red-600">{metricsError}</p>
        ) : null}
        {metricsLoading && hasScope ? (
          <p className="mb-4 text-sm text-muted">Loading dealer metrics…</p>
        ) : null}

        <KpiRow kpis={kpis} />
        <VolumeChart
          data={chart.data}
          series={chart.series}
          legendSeries={chart.legendSeries}
        />

        {logError ? <p className="mb-4 text-sm text-red-600">{logError}</p> : null}
        {logLoading && hasScope ? (
          <p className="mb-4 text-sm text-muted">Loading call log…</p>
        ) : null}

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
