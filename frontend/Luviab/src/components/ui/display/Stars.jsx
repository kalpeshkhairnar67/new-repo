export const Stars = ({n}) => {
  const rating = Number.isFinite(Number(n)) ? Number(n) : 0
  return (
    <span className="text-amber-500 text-xs">
      {'★'.repeat(Math.round(rating))}
      {'☆'.repeat(5 - Math.round(rating))} <span className="text-gray-500">{rating.toFixed(1)}</span>
    </span>
  )
}
