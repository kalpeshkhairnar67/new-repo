import {Btn} from '../../components/ui'
import {useParams} from 'react-router-dom'
const infoPages = {
  about: [
    'Who are we?',
    'LuviaB.ae brings beauty products, professional beauty services, fashion and talent competitions and social awareness campaigns together in one platform for businesses and customers.',
  ],
  mission: [
    'Our mission',
    'To make beauty accessible, support businesses in the beauty industry and use our community to make a positive difference.',
  ],
  careers: ['Careers', 'We are not hiring right now. Openings will be listed here.'],
  contact: [
    'Contact us',
    'Write to us at info@laviab.ae. Phone and address details will be added here.',
  ],
  faq: [
    'FAQs',
    'Answers to common questions about orders, payments, the wallet and competitions will be added here.',
  ],
  shipping: ['Shipping & Delivery', 'Delivery areas, charges and timelines will be added here.'],
  cancellation: ['Cancellation & Return', 'Our cancellation and return policy will be added here.'],
  payments: [
    'Payments & Wallet',
    'Details about wallet top-ups and supported payment methods will be added here.',
  ],
  terms: ['Terms & Conditions', 'Our terms and conditions will be added here.'],
  privacy: ['Privacy Policy', 'Our privacy policy will be added here.'],
}

export function Info() {
  const {slug} = useParams()
  const [t, x] = infoPages[slug] || ['Page not found', 'This page does not exist.']
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{t}</h1>
      <p className="mt-4 leading-7 text-gray-600">{x}</p>
      <p className="mt-3 text-sm text-gray-400">Detailed information will be added soon.</p>
      <Btn to="/" className="mt-6">
        Back to home
      </Btn>
    </div>
  )
}
