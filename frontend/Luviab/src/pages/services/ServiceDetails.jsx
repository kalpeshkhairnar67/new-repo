
import {Card, Img} from '../../components/ui'
import {PageWrap} from '../../components/PageWrap'
import {getServicesApi} from '../../services/serviceRegistrationService'
import {useEffect, useState} from 'react'
import {Link, useParams} from 'react-router-dom'

const formatPrice = service => {
  if (service.pricingType === 'QUOTE') return 'Custom Quote'

  const price = Number(service.price || 0)
  const formatted = `₹${price.toLocaleString('en-IN')}`

  return service.pricingType === 'STARTING_FROM'
    ? `Starting from ${formatted}`
    : formatted
}

const toList = value => {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value]
  return []
}

export function ServiceDetails() {
  const {id} = useParams()
  const [service, setService] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadService = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getServicesApi()
        const found = Array.isArray(data)
          ? data.find(item => String(item.id) === String(id))
          : null

        if (active) {
          if (!found || found.status !== 'ACTIVE') {
            setError('This service is not available.')
            setService(null)
          } else {
            setService(found)
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load service details')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadService()

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <PageWrap>
        <p className="py-16 text-center text-gray-500">
          Loading service details...
        </p>
      </PageWrap>
    )
  }

  if (error || !service) {
    return (
      <PageWrap>
        <div className="py-16 text-center">
          <p className="text-gray-600">
            {error || 'Service not found.'}
          </p>
          <Link
            to="/services"
            className="mt-4 inline-block font-semibold text-primary hover:underline"
          >
            Back to Services
          </Link>
        </div>
      </PageWrap>
    )
  }

  const inclusions = toList(service.inclusions)
  const gallery = toList(service.gallery)

  return (
    <PageWrap>
      <div className="mb-6">
        <Link
          to="/services"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Back to Services
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          {service.imageUrl ? (
            <Img
              src={service.imageUrl}
              alt={service.name}
              className="h-80 w-full rounded-2xl object-cover md:h-[440px]"
            />
          ) : (
            <div className="flex h-80 items-center justify-center rounded-2xl bg-pink-50 text-gray-400 md:h-[440px]">
              No image available
            </div>
          )}

          {gallery.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {gallery.map((image, index) => (
                <Img
                  key={`${image}-${index}`}
                  src={image}
                  alt={`${service.name} gallery ${index + 1}`}
                  className="h-28 w-full rounded-xl object-cover"
                />
              ))}
            </div>
          )}
        </div>

        <div>
          {service.category && (
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">
              {service.category}
            </p>
          )}

          <h1 className="mt-2 text-3xl font-bold text-[#2a1245] md:text-4xl">
            {service.name}
          </h1>

          {service.shortDescription && (
            <p className="mt-4 text-gray-600">
              {service.shortDescription}
            </p>
          )}

          <Card className="mt-6 space-y-3 rounded-2xl p-5">
            <p className="text-2xl font-bold text-primary">
              {formatPrice(service)}
            </p>

            {service.duration && (
              <p className="text-sm text-gray-600">
                Duration: {service.duration} minutes
              </p>
            )}

            <Link
              to={`/service-booking?s=${service.id}`}
              className="block rounded-xl bg-gradient-to-r from-primary to-secondary px-5 py-3 text-center font-semibold text-white transition hover:opacity-90"
            >
              Book Now
            </Link>
          </Card>

          {service.description && (
            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[#2a1245]">
                About This Service
              </h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-gray-600">
                {service.description}
              </p>
            </section>
          )}

          {inclusions.length > 0 && (
            <section className="mt-7">
              <h2 className="text-xl font-semibold text-[#2a1245]">
                What's Included
              </h2>
              <ul className="mt-3 space-y-2">
                {inclusions.map((item, index) => (
                  <li
                    key={`${item}-${index}`}
                    className="flex gap-2 text-gray-600"
                  >
                    <span className="text-primary">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {service.preparationInstructions && (
            <section className="mt-7">
              <h2 className="text-xl font-semibold text-[#2a1245]">
                Preparation Instructions
              </h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-gray-600">
                {service.preparationInstructions}
              </p>
            </section>
          )}

          {service.bookingInstructions && (
            <section className="mt-7">
              <h2 className="text-xl font-semibold text-[#2a1245]">
                Booking Instructions
              </h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-gray-600">
                {service.bookingInstructions}
              </p>
            </section>
          )}
        </div>
      </div>
    </PageWrap>
  )
}
export default ServiceDetails;