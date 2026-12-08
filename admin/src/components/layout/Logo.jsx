import {A} from '../../assets'
import {Link} from 'react-router-dom'
export const Logo = ({dark = false}) => (
  <Link to="/" aria-label="LuviaB.ae home" className="group flex shrink-0 items-center gap-2.5">
    {dark ? (
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf8f0] sm:h-14 sm:w-14">
        <img src={A.emblem} alt="" className="h-9 w-auto sm:h-10" />
      </span>
    ) : (
      <img
        src={A.emblem}
        alt=""
        className="h-11 w-auto transition duration-500 group-hover:scale-105 sm:h-14"
      />
    )}
    <span className="leading-none">
      <span
        className={`block font-serif text-xl font-semibold sm:text-[26px] ${dark ? 'text-white' : 'text-[#2a1245]'}`}
      >
        LuviaB<span className="text-secondary">.ae</span>
      </span>
      <span
        className={`mt-1 hidden text-[9px] font-semibold tracking-[0.3em] md:block ${dark ? 'text-white/60' : 'text-primary/70'}`}
      >
        BEAUTY &bull; FASHION &bull; LUXURY
      </span>
    </span>
  </Link>
)
