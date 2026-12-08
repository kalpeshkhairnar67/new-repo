import {useAuth} from '../auth'
export function useCart() {
  const {cart, addToCart, setQty, removeItem, clearCart} = useAuth()
  const count = cart.reduce((a, c) => a + c.q, 0)
  return {cart, count, addToCart, setQty, removeItem, clearCart}
}
