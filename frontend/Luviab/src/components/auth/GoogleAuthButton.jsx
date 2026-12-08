import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { home, useAuth } from '../../auth'

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

export function GoogleAuthButton({
  text = 'continue_with',
  label = 'Continue with Google',
  disabled = false,
  onBusyChange,
}) {
  const { loginWithGoogle } = useAuth()
  const go = useNavigate()
  const googleBtnRef = useRef(null)
  const [googleError, setGoogleError] = useState('')

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async response => {
          if (!response?.credential) return
          onBusyChange?.(true)
          setGoogleError('')
          try {
            const u = await loginWithGoogle(response.credential)
            go(home(u))
          } catch (err) {
            setGoogleError(err?.message || 'Google authentication failed.')
          } finally {
            onBusyChange?.(false)
          }
        },
      })
      googleBtnRef.current.innerHTML = ''
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text,
      })
    }

    if (window.google?.accounts?.id) {
      initGoogle()
    } else {
      const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
      if (existing) {
        existing.addEventListener('load', initGoogle)
        return () => {
          cancelled = true
          existing.removeEventListener('load', initGoogle)
        }
      }
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = initGoogle
      document.head.appendChild(script)
    }

    return () => {
      cancelled = true
    }
  }, [loginWithGoogle, go, text, onBusyChange])

  return (
    <>
      <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
        <div className="h-px flex-1 bg-gray-200" />
        <span>OR</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>

      {GOOGLE_CLIENT_ID ? (
        <div className={`flex flex-col items-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
          <div ref={googleBtnRef} />
        </div>
      ) : (
        <button
          type="button"
          disabled
          title="Set VITE_GOOGLE_CLIENT_ID in frontend .env to enable Google Sign-In"
          className="flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-500 opacity-75"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {label}
        </button>
      )}

      {googleError && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-center text-xs text-rose-700">
          {googleError}
        </p>
      )}
    </>
  )
}
