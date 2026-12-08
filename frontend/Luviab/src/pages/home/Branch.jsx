export const Branch = ({className = ''}) => (
  <div className={className}>
    <svg viewBox="0 0 120 220" className="animate-sway h-full" fill="none">
      <path d="M60 215C60 150 70 80 90 10" stroke="#f1a5c4" strokeWidth="2" />
      {[
        [72, 175, 35],
        [82, 135, 35],
        [89, 95, 35],
        [94, 55, 35],
        [56, 155, -35],
        [63, 115, -35],
        [71, 75, -35],
        [79, 35, -35],
      ].map(([x, y, r], i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx="9"
          ry="22"
          transform={`rotate(${r} ${x} ${y})`}
          fill="#f8c5da"
          stroke="#f1a5c4"
        />
      ))}
    </svg>
  </div>
)
