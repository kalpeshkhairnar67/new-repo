import {Btn, Card} from '../../components/ui'
import {ProdCard} from '../products/ProdCard'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
import {api} from '../../api'

export function Wishlist() {
  const {wishlist, addToCart, toggleWish} = useAuth()
  const [allProducts, setAllProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api('/api/store/products')
      .then(result => {
        const list = Object.values(result?.patch || {})
        setAllProducts(list)
      })
      .catch(err => {
        console.error('Failed to load products for wishlist:', err)
        setAllProducts([])
      })
      .finally(() => setLoading(false))
  }, [])

  const items = allProducts.filter(p => wishlist.some(id => Number(id) === Number(p.id)))

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="mb-5 text-3xl font-bold">My Wishlist</h1>
        <div className="py-12 text-center text-gray-500">Loading your wishlist...</div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
      <h1 className="mb-5 text-3xl font-bold">
        My Wishlist <span className="text-lg font-normal text-gray-500">({items.length})</span>
      </h1>
      {!items.length ? (
        <Card className="p-10 text-center">
          <h2 className="text-xl font-semibold">Your wishlist is empty</h2>
          <p className="mt-2 text-gray-500">Tap the heart on any product to save it here.</p>
          <Btn to="/products" className="mt-5">
            Browse products
          </Btn>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(p => (
            <div key={p.id}>
              <ProdCard p={p} />
              <Btn
                variant="s"
                className="mt-2 w-full"
                onClick={() => {
                  addToCart(p)
                  toggleWish(p, true)
                }}
              >
                Move to cart
              </Btn>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
