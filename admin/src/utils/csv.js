// Downloads rows as a .csv file that opens correctly in Excel.
// rows = array of arrays; the first row is usually the heading.
export function downloadCsv(name, rows) {
  const esc = v => {
    let s = v == null ? '' : String(v)
    // a text cell that starts with = + - @ would run as a formula in Excel: make it plain text
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  const text = '\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'}))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}