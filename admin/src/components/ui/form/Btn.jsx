import {Link} from 'react-router-dom'
export const Btn = ({to, variant = 'p', className = '', ...p}) => {
  const c = `inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${variant === 'p' ? 'bg-primary text-white hover:bg-primary/90' : 'border border-primary text-primary hover:bg-primary/5'} ${className}`
  return to ? <Link to={to} className={c} {...p} /> : <button className={c} {...p} />
}
