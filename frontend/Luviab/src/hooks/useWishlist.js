import {useAuth} from '../auth'
export function useWishlist() {
  const {wishlist, toggleWish} = useAuth()
  return {wishlist, toggleWish}
}
