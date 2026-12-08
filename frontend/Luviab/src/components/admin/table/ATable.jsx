// Admin-only table (the shop's own Table in ui.jsx is left exactly as it was)
export const ATable = ({head, rows, empty = 'No records found.'}) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead className="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
        <tr>
          {head.map((h, i) => (
            <th
              key={i}
              className="whitespace-nowrap px-3 py-3 font-semibold first:rounded-l-lg last:rounded-r-lg"
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr
            key={i}
            className="border-b border-gray-100 transition last:border-0 hover:bg-pink-50/40"
          >
            {r.map((c, j) => (
              <td key={j} className="px-3 py-3 align-middle">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {!rows.length && <p className="py-10 text-center text-sm text-gray-400">{empty}</p>}
  </div>
)
