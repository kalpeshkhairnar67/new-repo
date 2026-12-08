// Search by name (text) or number (id, phone, reference). Digits are compared without spaces/dashes.
export const match = (q, names = [], nums = []) => {
  const t = (q || '').trim().toLowerCase()
  if (!t) return true
  if (
    names.some(x =>
      String(x ?? '')
        .toLowerCase()
        .includes(t),
    )
  )
    return true
  if (
    nums.some(x =>
      String(x ?? '')
        .toLowerCase()
        .includes(t),
    )
  )
    return true
  const d = t.replace(/\D/g, '')
  return (
    d.length > 0 &&
    nums.some(x =>
      String(x ?? '')
        .replace(/\D/g, '')
        .includes(d),
    )
  )
}
