
import { KPI } from '../display/KPI'

// color + icon chosen from the label, so every page looks the same
const look = label => {
  const s = String(label).toLowerCase()
  if (/^all/.test(s)) return ['blue', 'dashboard']
  if (/(out of stock|cancel|reject|closed|disabled)/.test(s)) return ['red', 'x']
  if (/(pending|upcoming|low|waiting)/.test(s)) return ['amber', 'hourglass']
  if (/(deliver|approv|in stock|open|confirm|active|paid)/.test(s)) return ['green', 'check']
  if (/return/.test(s)) return ['purple', 'back']
  if (/competition/.test(s)) return ['purple', 'trophy']
  if (/buyer|customer/.test(s)) return ['pink', 'user']
  if (/business/.test(s)) return ['blue', 'users']
  if (/invoice/.test(s)) return ['purple', 'receipt']
  if (/product/.test(s)) return ['blue', 'box']
  return ['pink', 'clipboard']
}

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
    {tabs.map(([k, l, c, tone, icon]) => {
      const [t, i] = look(l)
      return (
        <KPI
          key={k}
          icon={icon || i}
          tone={tone || t}
          value={c ?? '-'}
          label={l}
          active={value === k}
          onClick={() => onChange(k)}
        />
      )
    })}
  </div>
)