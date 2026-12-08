import {Card} from './Card'
export const Stat = ({label, value}) => (
  <Card className="p-4">
    <div className="text-xs text-gray-500">{label}</div>
    <div className="mt-1 text-2xl font-semibold">{value}</div>
  </Card>
)
