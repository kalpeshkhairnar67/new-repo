import {Btn} from '../../components/ui'
import {Link} from 'react-router-dom'
import {aed} from '../../utils/format'
import {useAuth} from '../../auth'
import {useState} from 'react'
export function WalletPay({amount, onPay}) {
  const {wallet} = useAuth()
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState(false)
  const short = +(amount - wallet.balance).toFixed(2)
  const cover = Math.max(0, Math.min(100, Math.floor((wallet.balance / amount) * 100)))
  const pay = () => {
    setBusy(true)
    setFail(false)
    setTimeout(() => {
      setBusy(false)
      if (short > 0) setFail(true)
      else onPay()
    }, 900)
  }
  if (fail)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600">
          &#10005;
        </div>
        <div className="text-lg font-semibold text-red-700">Payment failed</div>
        <p className="mt-2 text-sm text-red-700">
          Your wallet has only {aed(wallet.balance)}, which is {cover}% of the {aed(amount)} order.
          The full amount must be in your wallet to pay.
        </p>
        <p className="mt-1 text-sm text-gray-600">
          No money was deducted and your order was not placed. Add {aed(short)} more to your wallet
          and try again.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Btn to="/account/wallet">Add money to wallet</Btn>
          <Btn type="button" variant="s" onClick={() => setFail(false)}>
            Try again
          </Btn>
        </div>
      </div>
    )
  return (
    <div>
      <div className="rounded-xl border bg-gray-50 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Wallet balance</span>
          <b>{aed(wallet.balance)}</b>
        </div>
        <div className="mt-1 flex justify-between">
          <span className="text-gray-600">Order amount</span>
          <b>{aed(amount)}</b>
        </div>
        <div className="mt-2 flex justify-between border-t pt-2">
          <span>Balance after payment</span>
          <b className={short > 0 ? 'text-red-600' : 'text-accent'}>
            {short > 0 ? 'Insufficient' : aed(wallet.balance - amount)}
          </b>
        </div>
      </div>
      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-gray-600">
          <span>Wallet covers {cover}% of this order</span>
          {short > 0 && <span className="text-red-600">{aed(short)} short</span>}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className={`h-full rounded-full ${short > 0 ? 'bg-red-500' : 'bg-accent'}`}
            style={{width: `${cover}%`}}
          />
        </div>
      </div>
      {short > 0 && (
        <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Your wallet does not have enough money for this order. Payment will not go through until
          the full amount is available.{' '}
          <Link to="/account/wallet" className="font-semibold underline">
            Add money
          </Link>{' '}
          (top-ups are credited after admin approval).
        </div>
      )}
      <Btn type="button" disabled={busy} onClick={pay} className="mt-4 w-full py-3">
        {busy ? 'Processing payment...' : `Pay ${aed(amount)} from Wallet`}
      </Btn>
    </div>
  )
}
