import { useEffect, useState } from 'react'
import CallsStackedChart from './components/CallsStackedChart'
import { fetchCallsByYearAndLeadSource, probeCallsDataset } from './lib/callsQuery'
import { toStackedBarData } from './lib/toStackedBarData'
import './App.css'

function App() {
  const [chartState, setChartState] = useState({
    status: 'loading',
    data: [],
    series: [],
    error: null,
    debug: null,
  })

  useEffect(() => {
    let cancelled = false

    async function loadChartData() {
      try {
        const rows = await fetchCallsByYearAndLeadSource()
        const { data, series } = toStackedBarData(rows)

        if (!cancelled) {
          const sample = Array.isArray(rows)
            ? rows[0]
            : rows?.rows?.[0] ?? rows
          setChartState({
            status: 'ready',
            data,
            series,
            error: null,
            debug: {
              rawType: Array.isArray(rows) ? 'array' : typeof rows,
              rawCount: Array.isArray(rows)
                ? rows.length
                : Array.isArray(rows?.rows)
                  ? rows.rows.length
                  : 0,
              sampleKeys: sample && typeof sample === 'object' ? Object.keys(sample) : [],
              sample,
            },
          })
        }
      } catch (error) {
        let probe = null
        try {
          probe = await probeCallsDataset()
        } catch (probeError) {
          probe = {
            failed: true,
            message:
              probeError instanceof Error ? probeError.message : String(probeError),
          }
        }

        if (!cancelled) {
          setChartState({
            status: 'error',
            data: [],
            series: [],
            error: error instanceof Error ? error.message : String(error),
            debug: { probe },
          })
        }
      }
    }

    loadChartData()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="app">
      <header className="app-header">
        <h1>react-charts</h1>
        <p>Calls by year and lead source</p>
      </header>

      <section className="chart-panel">
        {chartState.status === 'loading' && <p className="status">Loading chart data…</p>}

        {chartState.status === 'error' && (
          <div className="status error">
            <p>Could not load data: {chartState.error}</p>
            <ol className="fix-list">
              <li>
                In a terminal run <code>domo login</code> (session required for the Vite proxy)
              </li>
              <li>
                Stop other servers, then run <code>npm run dev</code> from{' '}
                <code>apps/react-charts</code>
              </li>
              <li>
                Open <code>http://localhost:5173</code> (not the domo:dev port)
              </li>
              <li>
                In Domo, confirm the card has dataset alias <code>calls</code> wired
              </li>
            </ol>
            {chartState.debug && (
              <pre className="debug">{JSON.stringify(chartState.debug, null, 2)}</pre>
            )}
          </div>
        )}

        {chartState.status === 'ready' && chartState.data.length === 0 && (
          <div className="status">
            <p>No chart rows after transform. Raw response debug:</p>
            <pre className="debug">{JSON.stringify(chartState.debug, null, 2)}</pre>
          </div>
        )}

        {chartState.status === 'ready' && chartState.data.length > 0 && (
          <CallsStackedChart data={chartState.data} series={chartState.series} />
        )}
      </section>
    </main>
  )
}

export default App
