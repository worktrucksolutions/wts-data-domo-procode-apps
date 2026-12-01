import { useEffect, useMemo, useState } from 'react'
import { categoryStyle } from '../lib/categoryColors'
import { formatCallDateTime, formatTalkTime } from '../lib/dateRange'
import SummaryModal from './SummaryModal'

const PAGE_SIZE = 10
/** Fixed body-row height so pagination footer does not jump between pages. */
const ROW_H = 'h-16'
const CELL = `${ROW_H} max-h-16 overflow-hidden px-4 py-0 align-middle`

function CategoryPill({ value }) {
  const style = categoryStyle(value)
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot }}
      />
      <span className="truncate">{value}</span>
    </span>
  )
}

function EmptyRow() {
  return (
    <tr aria-hidden="true" className="border-t border-transparent">
      <td className={CELL} colSpan={6}>
        <div className={ROW_H} />
      </td>
    </tr>
  )
}

export default function CallLog({
  rows,
  fromDay,
  toDay,
  onFromDayChange,
  onToDayChange,
}) {
  const [page, setPage] = useState(0)
  const [summaryText, setSummaryText] = useState(null)

  useEffect(() => {
    setPage(0)
  }, [fromDay, toDay, rows])

  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) => {
        const left = a.callDatetime?.getTime() ?? 0
        const right = b.callDatetime?.getTime() ?? 0
        return right - left
      }),
    [rows],
  )

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = sorted.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)
  const showingFrom = sorted.length === 0 ? 0 : safePage * PAGE_SIZE + 1
  const showingTo = Math.min(sorted.length, (safePage + 1) * PAGE_SIZE)
  const fillerCount =
    sorted.length === 0 ? 0 : Math.max(0, PAGE_SIZE - pageRows.length)

  function handleFromChange(value) {
    onFromDayChange(value)
  }

  function handleToChange(value) {
    onToDayChange(value)
  }

  return (
    <section className="rounded-xl border border-border bg-panel shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            Call log{' '}
            <span className="text-base font-medium text-muted">
              {sorted.length.toLocaleString()} calls
            </span>
          </h2>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
            From
            <input
              type="date"
              value={fromDay}
              onChange={(event) => handleFromChange(event.target.value)}
              max={toDay}
              className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
            To
            <input
              type="date"
              value={toDay}
              onChange={(event) => handleToChange(event.target.value)}
              min={fromDay}
              className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm"
            />
          </label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full table-fixed border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="w-[9.5rem] px-4 py-3 font-semibold">Call Date / Time</th>
              <th className="w-[8.5rem] px-4 py-3 font-semibold">Caller Number</th>
              <th className="w-[16rem] px-4 py-3 font-semibold">Caller / Location</th>
              <th className="w-[5.5rem] px-4 py-3 font-semibold">Talk Time</th>
              <th className="px-4 py-3 font-semibold">Summary</th>
              <th className="w-[10rem] px-4 py-3 font-semibold">Category</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="h-[40rem] px-4 text-center align-middle text-muted"
                >
                  No calls in the selected date range.
                </td>
              </tr>
            ) : (
              <>
                {pageRows.map((row) => {
                  const when = formatCallDateTime(row.callDatetime)
                  const hasSummary = Boolean(row.summary)
                  return (
                    <tr key={row.id} className="border-t border-border">
                      <td className={CELL}>
                        <div className={`flex ${ROW_H} flex-col justify-center overflow-hidden`}>
                          <div className="truncate font-medium text-ink">{when.date}</div>
                          <div className="truncate text-xs text-muted">{when.time}</div>
                        </div>
                      </td>
                      <td className={CELL}>
                        <div className={`flex ${ROW_H} items-center overflow-hidden`}>
                          <span className="truncate text-ink">{row.contactPhone || '—'}</span>
                        </div>
                      </td>
                      <td className={CELL}>
                        <div className={`flex ${ROW_H} flex-col justify-center overflow-hidden`}>
                          <div className="truncate whitespace-nowrap font-semibold text-ink">
                            {row.contactName || '—'}
                          </div>
                          <div className="truncate whitespace-nowrap text-xs text-muted">
                            {[row.contactCity, row.contactState].filter(Boolean).join(', ') ||
                              '—'}
                          </div>
                        </div>
                      </td>
                      <td className={CELL}>
                        <div className={`flex ${ROW_H} items-center overflow-hidden`}>
                          <span className="text-ink">{formatTalkTime(row.talkTimeSeconds)}</span>
                        </div>
                      </td>
                      <td className={CELL}>
                        <div className={`flex ${ROW_H} items-center overflow-hidden`}>
                          {hasSummary ? (
                            <button
                              type="button"
                              onClick={() => setSummaryText(row.summary)}
                              className="line-clamp-2 w-full cursor-pointer text-left leading-5 text-ink hover:text-accent"
                              title="Click to view full summary"
                            >
                              {row.summary}
                            </button>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </div>
                      </td>
                      <td className={CELL}>
                        <div className={`flex ${ROW_H} items-center overflow-hidden`}>
                          <CategoryPill value={row.callCategory} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {Array.from({ length: fillerCount }, (_, index) => (
                  <EmptyRow key={`filler-${index}`} />
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
        <p className="text-sm text-muted">
          Showing {showingFrom}–{showingTo} of {sorted.length.toLocaleString()}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            className="rounded-md border border-border bg-white px-3 py-1.5 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            className="rounded-md border border-border bg-white px-3 py-1.5 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {summaryText != null ? (
        <SummaryModal text={summaryText} onClose={() => setSummaryText(null)} />
      ) : null}
    </section>
  )
}
