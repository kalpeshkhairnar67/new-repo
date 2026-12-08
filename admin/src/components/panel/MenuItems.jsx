import {Icon} from '../admin'
export function MenuItems({onEdit, onLogout, close}) {
  const item =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition'
  return (
    <div role="menu" className="rounded-xl border bg-white p-1.5 text-gray-700 shadow-2xl">
      <button
        role="menuitem"
        className={`${item} hover:bg-pink-50 hover:text-primary`}
        onClick={() => {
          close()
          onEdit()
        }}
      >
        <Icon n="edit" className="h-4 w-4" />
        Edit profile
      </button>
      <button
        role="menuitem"
        className={`${item} text-red-600 hover:bg-red-50`}
        onClick={() => {
          close()
          onLogout()
        }}
      >
        <Icon n="logout" className="h-4 w-4" />
        Logout
      </button>
    </div>
  )
}
