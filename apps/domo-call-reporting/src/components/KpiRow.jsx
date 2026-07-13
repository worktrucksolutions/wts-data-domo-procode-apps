export default function KpiRow({ kpis }) {
  const cards = [
    {
      label: 'Total Calls',
      value: kpis.totalCalls.toLocaleString(),
      sub: 'across selected months',
    },
    {
      label: 'Qualified Leads',
      value: kpis.qualifiedLeads.toLocaleString(),
      accent: `${kpis.qualifiedPct}%`,
      sub: 'sales · service · super',
    },
    {
      label: 'Answer Rate',
      value: `${kpis.answerRate}%`,
      sub: `${kpis.unansweredCount} unanswered`,
    },
    {
      label: 'Avg Talk Time',
      value: kpis.avgTalkTime,
      sub: 'answered calls',
    },
  ]

  return (
    <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="rounded-xl border border-border bg-panel px-5 py-4 shadow-sm"
        >
          <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-muted uppercase">
            {card.label}
          </p>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-bold tracking-tight text-ink">{card.value}</p>
            {card.accent ? (
              <span className="text-lg font-semibold text-emerald-600">{card.accent}</span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">{card.sub}</p>
        </article>
      ))}
    </section>
  )
}
