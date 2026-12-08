import {Icon} from './Icon'
export const PageHead = ({icon, title, sub, right}) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100 to-pink-50 text-primary ring-1 ring-pink-200">
        <Icon n={icon} className="h-6 w-6" />
      </span>
      <div>
        <h1 className="text-2xl font-bold leading-tight text-[#2a1245]">{title}</h1>
        {sub && <p className="text-sm text-gray-500">{sub}</p>}
      </div>
    </div>
    {right}
  </div>
)
