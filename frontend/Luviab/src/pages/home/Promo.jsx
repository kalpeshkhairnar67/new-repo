import {Link} from 'react-router-dom'
import {SvgIcon} from '../../components/SvgIcon'
import {ic} from '../../utils/icons'
export const Promo = ({img, t, s, to, tag}) => (
  <Link
    to={to}
    className="group relative block aspect-[4/5] overflow-hidden rounded-xl shadow-lg lg:aspect-square"
  >
    <img
      src={img}
      alt=""
      className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold tracking-wider text-primary">
      {tag}
    </span>
    <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
      <div>
        <div className="text-lg font-bold leading-tight sm:text-xl">{t}</div>
        <div className="text-sm text-white/85">{s}</div>
      </div>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white px-4 py-2 text-xs font-semibold text-primary shadow transition group-hover:scale-105">
        Shop Now <SvgIcon d={ic.arr} className="h-3.5 w-3.5" />
      </span>
    </div>
  </Link>
)
