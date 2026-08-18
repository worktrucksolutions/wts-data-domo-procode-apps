import { useEffect } from 'react'

export default function SummaryModal({ text, onClose }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[80vh] w-full max-w-xl overflow-auto rounded-xl border border-border bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-modal-title"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 id="summary-modal-title" className="text-lg font-semibold text-ink">
            Call summary
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-muted hover:bg-slate-100 hover:text-ink"
            aria-label="Close"
          >
            Close
          </button>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{text}</p>
      </div>
    </div>
  )
}
