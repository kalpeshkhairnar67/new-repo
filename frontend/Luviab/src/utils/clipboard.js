export async function copyTextToClipboard(value) {
  const text = String(value || '').trim()
  if (!text) {
    throw new Error('Nothing to copy.')
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const input = document.createElement('textarea')
  input.value = text
  input.setAttribute('readonly', '')
  input.style.position = 'fixed'
  input.style.opacity = '0'
  document.body.appendChild(input)

  try {
    input.select()
    if (!document.execCommand('copy')) {
      throw new Error('Clipboard access is unavailable.')
    }
  } finally {
    input.remove()
  }
}
