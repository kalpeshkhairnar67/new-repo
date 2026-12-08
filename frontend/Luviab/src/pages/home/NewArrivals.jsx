import {Link} from 'react-router-dom'
import {ProdCard} from '../products/ProdCard'
import {Reveal} from '../../components/Reveal'
import {useBackendProducts} from '../../hooks/useBackendProducts'
export function NewArrivals() {
  const {products} = useBackendProducts('NEW_ARRIVALS')
  const list = products.slice(0, 8)
  if (!list.length) return null
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <Reveal>
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl font-bold text-[#2a1245]">New Arrivals</h2>
            <Link to="/products" className="text-sm font-semibold text-primary">
              View all &rarr;
            </Link>
          </div>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 100}>
              <ProdCard p={p} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
