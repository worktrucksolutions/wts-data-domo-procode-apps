import { useEffect, useRef, useState } from 'react'
import { MONTH_SHORT, formatMonthKey, parseMonthKey, shiftMonthKey } from './month.js'

function keyFor(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <rect x="3" y="4.5" width="14" height="12" rx="2" />
      <path d="M3 8.5h14M7 3v3M13 3v3" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Month-grid popover. Controlled: `value`, `min`, `max` are `YYYY-MM` keys and
 * `onChange` only ever receives a key inside `min`..`max`.
 *
 * Keyboard: Arrow keys move one month (left/right) or one row (up/down),
 * PageUp/PageDown move a year, Home/End jump to the start/end of the year,
 * Escape closes. Needs the theme tokens listed in the package README.
 */
export default function MonthGrid({ label, value, min, max, onChange, disabled }) {
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(() => parseMonthKey(value).getFullYear())
  const [focusTarget, setFocusTarget] = useState(null)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const gridRef = useRef(null)
  const minYear = parseMonthKey(min).getFullYear()
  const maxYear = parseMonthKey(max).getFullYear()

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    function handleKeyDown(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  // Runs after the render that changed the visible year, so the target button exists.
  useEffect(() => {
    if (!open || !focusTarget) return
    gridRef.current?.querySelector(`[data-month-index="${focusTarget.index}"]`)?.focus()
  }, [open, focusTarget])

  function toggle() {
    if (!open) {
      const selected = parseMonthKey(value)
      setViewYear(selected.getFullYear())
      setFocusTarget({ index: selected.getMonth() })
    }
    setOpen((current) => !current)
  }

  function pick(key) {
    onChange(key)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleGridKeyDown(event) {
    const index = Number(event.target.dataset.monthIndex)
    if (Number.isNaN(index)) return
    const deltas = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -3,
      ArrowDown: 3,
      PageUp: -12,
      PageDown: 12,
      Home: -index,
      End: 11 - index,
    }
    const delta = deltas[event.key]
    if (delta === undefined) return
    event.preventDefault()
    const next = shiftMonthKey(keyFor(viewYear, index), delta, min, max)
    setViewYear(Number(next.slice(0, 4)))
    setFocusTarget({ index: Number(next.slice(5)) - 1 })
  }

  function handleBlur(event) {
    // Close when focus tabs out of the control; a null relatedTarget (click on padding) keeps it open.
    if (open && event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) {
      setOpen(false)
    }
  }

  const arrowClass =
    'rounded-md px-2 py-1 text-sm font-semibold text-ink hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <div
      ref={rootRef}
      onBlur={handleBlur}
      className="relative flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase"
    >
      <span>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label} month: ${formatMonthKey(value)}`}
        className="flex min-w-[11rem] items-center justify-between gap-3 rounded-md border border-border bg-white px-3 py-2 text-sm font-medium normal-case text-ink shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        {formatMonthKey(value)}
        <CalendarIcon />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={`Choose ${label.toLowerCase()} month`}
          className="absolute top-full left-0 z-20 mt-1 w-64 rounded-xl border border-border bg-panel p-3 text-sm normal-case shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous year"
              disabled={viewYear <= minYear}
              onClick={() => setViewYear((year) => year - 1)}
              className={arrowClass}
            >
              ‹
            </button>
            <span aria-live="polite" className="font-semibold text-ink">
              {viewYear}
            </span>
            <button
              type="button"
              aria-label="Next year"
              disabled={viewYear >= maxYear}
              onClick={() => setViewYear((year) => year + 1)}
              className={arrowClass}
            >
              ›
            </button>
          </div>
          <div
            ref={gridRef}
            onKeyDown={handleGridKeyDown}
            className="grid grid-cols-3 gap-1"
          >
            {MONTH_SHORT.map((name, monthIndex) => {
              const key = keyFor(viewYear, monthIndex)
              const outOfRange = key < min || key > max
              const selected = key === value
              return (
                <button
                  key={key}
                  type="button"
                  data-month-index={monthIndex}
                  disabled={outOfRange}
                  aria-pressed={selected}
                  aria-label={formatMonthKey(key)}
                  onClick={() => pick(key)}
                  className={`rounded-md px-2 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-30 ${
                    selected
                      ? 'bg-accent text-white'
                      : 'text-ink hover:bg-slate-100 disabled:hover:bg-transparent'
                  }`}
                >
                  {name}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
