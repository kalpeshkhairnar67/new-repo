export const rs = n => '\u20b9' + Number(n).toLocaleString('en-IN')

export const pct = p => (p.old ? Math.round((1 - p.price / p.old) * 100) : 0)

export const aed = n => `\u20b9${n.toLocaleString('en-IN', {maximumFractionDigits: 2})}`
