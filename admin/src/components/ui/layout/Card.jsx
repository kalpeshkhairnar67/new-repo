export const Card = ({className = '', ...p}) => (
  <div className={`rounded-xl border border-gray-200 bg-white ${className}`} {...p} />
)
