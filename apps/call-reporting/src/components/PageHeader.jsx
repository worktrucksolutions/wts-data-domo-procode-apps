import { formatRangeLabel } from '../lib/dateRange'

export default function PageHeader({
  fromMonth,
  toMonth,
  monthOptions,
  callCount,
  rangeStart,
  rangeEnd,
  onFromMonthChange,
  onToMonthChange,
}) {
  return (
    <header className="mb-6">
      <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
        Call Tracking · Trailing 12 Months
      </p>
      <h1 className="mb-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Call Volume by Category
      </h1>
      <p className="mb-4 max-w-3xl text-sm text-muted sm:text-base">
        Monthly call volume broken down by category. Click any legend item to highlight that
        series in the chart.
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
          From
          <input
            type="month"
            value={fromMonth}
            onChange={(event) => onFromMonthChange(event.target.value)}
            min={monthOptions[0]}
            max={toMonth}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
          To
          <input
            type="month"
            value={toMonth}
            onChange={(event) => onToMonthChange(event.target.value)}
            min={fromMonth}
            max={monthOptions[monthOptions.length - 1]}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm"
          />
        </label>
        <p className="pb-2 text-sm text-muted">
          {formatRangeLabel(rangeStart, rangeEnd)} · {callCount.toLocaleString()} calls
        </p>
      </div>
    </header>
  )
}
