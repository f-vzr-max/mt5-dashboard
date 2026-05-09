'use client'

interface Props {
  data: { equity: number }[]
  color?: string
}

const WIDTH = 80
const HEIGHT = 32
const STROKE = 1.5
// Inset so the polyline doesn't clip on the top/bottom edges.
const PAD = STROKE

export default function SparklineChart({ data, color = '#3b82f6' }: Props) {
  if (!data.length) return null

  const values = data.map((d) => d.equity)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const innerH = HEIGHT - PAD * 2
  const stepX = data.length > 1 ? (WIDTH - PAD * 2) / (data.length - 1) : 0

  const points = values
    .map((v, i) => {
      const x = PAD + i * stepX
      const norm = (v - min) / range // 0..1
      // Invert because SVG y grows downward. Higher equity → smaller y.
      const y = PAD + (1 - norm) * innerH
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')

  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke={color}
        fill="none"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
