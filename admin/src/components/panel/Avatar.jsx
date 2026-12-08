const initials = n =>
  (n || '?')
    .split(/\s+/)
    .map(x => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export const Avatar = ({user, className = 'h-10 w-10 text-sm'}) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary font-bold text-white ${className}`}
  >
    {initials(user.name)}
  </span>
)
