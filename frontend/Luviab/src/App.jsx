import {AccountLayout} from './pages/account/AccountLayout'
import {Awareness} from './pages/awareness/Awareness'
import {Cart} from './pages/cart/Cart'
import {Checkout} from './pages/cart/Checkout'
import {CompetitionRegister} from './pages/competitions/CompetitionRegister'
import SupportCentre from './pages/support/SupportCentre'
import {Competitions} from './pages/competitions/Competitions'
import EventAwarenessDetails from "./pages/awareness/EventAwarenessDetails";
import {EventRegister} from './pages/awareness/EventRegister'
import {Home} from './pages/home/Home'
import {Info} from './pages/info/Info'
import {Login} from './pages/auth/Login'
import {Navigate, Route, Routes} from 'react-router-dom'
import {Orders} from './pages/account/Orders'
import {OrderDetailsPage} from './pages/account/OrderDetailsPage'
import {ProductDetails} from './pages/products/ProductDetails'
import {Products} from './pages/products/Products'
import {Profile} from './pages/account/Profile'
import {PublicLayout} from './components/layout/PublicLayout'
import {Register} from './pages/auth/Register'
import {Registrations} from './pages/account/Registrations'
import {MyEvents} from './pages/account/MyEvents'
import {MyServices} from './pages/account/MyServices'
import {MyReviews} from './pages/account/MyReviews'
import {AccountFeaturePlaceholder} from './pages/account/AccountFeaturePlaceholder'
import {Schedule} from './pages/competitions/Schedule'
import {Services} from './pages/services/Services'
import {ServiceBookingForm} from './pages/services/ServiceBookingForm'
import ServiceDetails from "./pages/services/ServiceDetails";
import {Wallet} from './pages/account/Wallet'
import {Wishlist} from './pages/wishlist/Wishlist'
import { BusinessRegistration } from './pages/auth/BusinessRegistration'
import { BusinessStatus } from './pages/account/BusinessStatus'
import TryOnTest from './test/TryOnTest' 
import TryOnTest1 from './test/TryOnTest1'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/services" element={<Services />} />
        <Route path="/support" element={<SupportCentre />} />
        <Route path="/service-details/:id" element={<ServiceDetails />} />
        <Route path="/service-booking" element={<ServiceBookingForm />} />
        <Route path="/competitions" element={<Competitions />} />
         <Route path="/tryon-test" element={<TryOnTest />} />
         <Route path="/tryon-test1" element={<TryOnTest1 />} />
        <Route path="/competitions/register" element={<CompetitionRegister />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/awareness" element={<Awareness />} />
        <Route path="/awareness/register" element={<EventRegister />} />
        <Route path="/awareness/:id" element={<EventAwarenessDetails />} />
        <Route path="/account" element={<AccountLayout />}>
          <Route index element={<Profile />} />
          <Route path="business-status" element={<BusinessStatus />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:orderNumber" element={<OrderDetailsPage />} />
          <Route path="wallet" element={<Wallet />} />
          <Route path="competitions" element={<Registrations />} />
          <Route path="events" element={<MyEvents />} />
          <Route path="services" element={<MyServices />} />
          <Route path="registrations" element={<Registrations />} />
          <Route
            path="beauty-profile"
            element={
              <AccountFeaturePlaceholder
                title="My Beauty Profile"
                description="Save your skin type, hair concerns, and shade preferences for personalized recommendations."
              />
            }
          />
          <Route
            path="rewards"
            element={
              <AccountFeaturePlaceholder
                title="Rewards & Loyalty"
                description="Track your LuviaB loyalty tier, points balance, and exclusive member perks."
              />
            }
          />
          <Route
            path="coupons"
            element={
              <AccountFeaturePlaceholder
                title="Coupons & Offers"
                description="View available promo codes and personalized member discounts."
              />
            }
          />
          <Route
            path="gift-cards"
            element={
              <AccountFeaturePlaceholder
                title="Gift Cards"
                description="Redeem a LuviaB gift card or check your remaining card balance."
              />
            }
          />
          <Route path="reviews" element={<MyReviews />} />
          <Route
            path="notifications"
            element={
              <AccountFeaturePlaceholder
                title="Notifications"
                description="View restock alerts, price drops, and important account updates."
              />
            }
          />
          <Route
            path="refer"
            element={
              <AccountFeaturePlaceholder
                title="Refer & Earn"
                description="Invite friends to LuviaB and earn wallet credits on their first order."
              />
            }
          />
        </Route>
        <Route path="/page/:slug" element={<Info />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
  path="/business-registration"
  element={<BusinessRegistration />}
/>
      </Route>
      <Route path="/dashboard/*" element={<Navigate to="/account" />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
