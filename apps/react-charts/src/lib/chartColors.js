const CHART_COLORS = [
  '#0082c8',
  '#7ab800',
  '#f47a22',
  '#ffb81c',
  '#a6192e',
  '#5c2d91',
  '#00a4bd',
  '#636466',
]

export function colorForSeries(index) {
  return CHART_COLORS[index % CHART_COLORS.length]
}
