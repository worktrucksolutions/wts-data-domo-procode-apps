import { formatRangeLabel } from '../lib/dateRange'

export default function PageHeader({
  fromMonth,
  toMonth,
  monthMin,
  monthMax,
  callCount,
  rangeStart,
  rangeEnd,
  onFromMonthChange,
  onToMonthChange,
  dealers,
  selectedDealerId,
  selectedDealerLabel,
  onDealerChange,
  dealersLoading,
  dealersError,
  dealerLocked,
  lockHint: lockHintText,
  hasScope,
}) {
  const selectValue = (() => {
    if (selectedDealerId) return selectedDealerId
    if (!selectedDealerLabel) return ''
    const byName = dealers.find(
      (dealer) =>
        dealer.name.toLowerCase() === selectedDealerLabel.toLowerCase(),
    )
    return byName?.code || byName?.name || ''
  })()

  return (
    <header className="mb-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
            Call Tracking · Trailing 12 Months
          </p>
          <h1 className="mb-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Call Volume by Category
          </h1>
          <p className="max-w-3xl text-sm text-muted sm:text-base">
            Select a dealer to load KPIs, monthly volume, and the call log. Click
            any legend item to highlight that series in the chart.
          </p>
        </div>

        <label className="flex w-full max-w-xs flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase sm:ml-auto">
          Dealer
          <select
            value={selectValue}
            onChange={(event) => onDealerChange(event.target.value)}
            disabled={
              dealerLocked ||
              dealersLoading ||
              Boolean(dealersError) ||
              dealers.length === 0
            }
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">
              {dealersLoading ? 'Loading dealers…' : 'Select a dealer'}
            </option>
            {dealers.map((dealer) => {
              const value = dealer.code || dealer.name
              return (
                <option key={value} value={value}>
                  {dealer.name || dealer.code}
                </option>
              )
            })}
            {dealerLocked &&
            selectedDealerLabel &&
            !dealers.some(
              (dealer) =>
                dealer.code === selectValue ||
                dealer.name.toLowerCase() ===
                  selectedDealerLabel.toLowerCase(),
            ) ? (
              <option value={selectValue || selectedDealerLabel}>
                {selectedDealerLabel}
              </option>
            ) : null}
          </select>
          {lockHintText ? (
            <span className="normal-case font-medium text-muted">
              {lockHintText}
            </span>
          ) : null}
          {dealersError ? (
            <span className="normal-case font-medium text-red-600">
              {dealersError}
            </span>
          ) : null}
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
          From
          <input
            type="month"
            value={fromMonth}
            onChange={(event) => onFromMonthChange(event.target.value)}
            min={monthMin}
            max={monthMax}
            disabled={!hasScope}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
          To
          <input
            type="month"
            value={toMonth}
            onChange={(event) => onToMonthChange(event.target.value)}
            min={monthMin}
            max={monthMax}
            disabled={!hasScope}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>
        <p className="pb-2 text-sm text-muted">
          {hasScope
            ? `${formatRangeLabel(rangeStart, rangeEnd)} · ${callCount.toLocaleString()} calls`
            : 'Select a dealer to load call metrics'}
        </p>
      </div>
    </header>
  )
}
