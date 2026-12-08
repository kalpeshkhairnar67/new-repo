const E = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const rules = {
  req: (x, l = 'This field') => (String(x ?? '').trim() ? '' : `${l} is required`),
  name: (x, l = 'Name') => {
    const s = (x || '').trim()
    return !s
      ? `${l} is required`
      : s.length < 3
        ? `${l} must be at least 3 characters`
        : !/^[A-Za-z][A-Za-z .'-]*$/.test(s)
          ? `${l} can contain only letters`
          : ''
  },
  text: (x, min, l) => {
    const s = (x || '').trim()
    return !s ? `${l} is required` : s.length < min ? `${l} must be at least ${min} characters` : ''
  },
  email: x => {
    const s = (x || '').trim()
    return !s ? 'Email is required' : E.test(s) ? '' : 'Enter a valid email address'
  },
  phone: x => {
    const raw = String(x || '').trim()
    if (!raw) return 'Phone number is required'
    const d = raw.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '')
    return /^[6-9]\d{9}$/.test(d) ? '' : 'Enter a valid 10-digit mobile number'
  },
  password: x =>
    !x
      ? 'Password is required'
      : x.length < 8
        ? 'Use at least 8 characters'
        : !(/[A-Za-z]/.test(x) && /\d/.test(x))
          ? 'Use both letters and numbers'
          : '',
  confirm: (x, y) => (!x ? 'Confirm your password' : x !== y ? 'Passwords do not match' : ''),
  pin: x => (/^[1-9]\d{5}$/.test((x || '').trim()) ? '' : 'Enter a valid 6-digit pincode'),
  regno: x => {
    const s = (x || '').trim()
    return !s
      ? 'Registration number is required'
      : !/^[A-Za-z0-9\-/]{5,25}$/.test(s)
        ? 'Use 5 to 25 letters, numbers, - or /'
        : ''
  },
  file: (f, req = true) => {
    if (!f) return req ? 'Please upload this document' : ''
    return !/\.(pdf|jpe?g|png)$/i.test(f.name)
      ? 'Only PDF, JPG or PNG files are allowed'
      : f.size > 5 * 1024 * 1024
        ? 'File must be under 5 MB'
        : ''
  },
  num: (x, min, max, l = 'Value') => {
    const n = Number(x)
    return x === '' || x == null || Number.isNaN(n)
      ? `${l} is required`
      : !Number.isInteger(n)
        ? `${l} must be a whole number`
        : n < min
          ? `${l} must be at least ${min}`
          : n > max
            ? `${l} must be at most ${max}`
            : ''
  },
  upiref: x => (/^\d{12}$/.test((x || '').trim()) ? '' : 'Enter the 12-digit UPI reference number'),
}
export const clean = e => Object.fromEntries(Object.entries(e).filter(([, v]) => v))
