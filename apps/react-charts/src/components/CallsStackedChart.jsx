import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { colorForSeries } from '../lib/chartColors'

export default function CallsStackedChart({ data, series }) {
  return (
    <ResponsiveContainer width="100%" height={360}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="year" />
        <YAxis allowDecimals={false} label={{ value: 'Count of Calls', angle: -90, position: 'insideLeft' }} />
        <Tooltip />
        <Legend />
        {series.map((leadSource, index) => (
          <Bar
            key={leadSource}
            dataKey={leadSource}
            name={leadSource}
            stackId="calls"
            fill={colorForSeries(index)}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
