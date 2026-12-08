
import {A} from '../../assets'
import {Btn, Card, Img} from '../../components/ui'
import {PageWrap} from '../../components/PageWrap'
import {getServicesApi} from '../../services/serviceRegistrationService'
import {useEffect, useState} from 'react'
import {Link, useSearchParams} from 'react-router-dom'

const formatPrice = service => {
  if (service.pricingType === 'QUOTE') return 'Custom Quote'

  const price = Number(service.price || 0)
  const formatted = `₹${price.toLocaleString('en-IN')}`

  return service.pricingType === 'STARTING_FROM'
    ? `Starting from ${formatted}`
    : formatted
}

export function Services() {
  const [sp, setSp] = useSearchParams()
  const [services, setServices] = useState([])
  const [category, setCategory] = useState(sp.get('cat') || 'All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setCategory(sp.get('cat') || 'All')
  }, [sp])

  useEffect(() => {
    let active = true

    const loadServices = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getServicesApi()

        if (active) {
          setServices(
            Array.isArray(data)
              ? data.filter(service => service.status === 'ACTIVE')
              : [],
          )
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load services')
          setServices([])
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadServices()

    return () => {
      active = false
    }
  }, [])

  const categories = [
    'All',
    ...new Set(services.map(service => service.category).filter(Boolean)),
  ]

  const filteredServices = services.filter(
    service =>
      category === 'All' || service.category === category,
  )

  const selectCategory = value => {
    setCategory(value)
    setSp(value === 'All' ? {} : {cat: value})
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-r from-pink-100 via-pink-50 to-pink-100">
        <img
          src={A.mk}
          alt="Beauty services"
          className="absolute right-0 top-0 h-full w-full object-cover opacity-30 md:w-1/2 md:opacity-100 [mask-image:linear-gradient(to_right,transparent,black_40%)]"
        />

        <div className="fade-up relative mx-auto max-w-[1440px] px-4 py-14 sm:px-6 md:py-20 lg:px-10">
          <h1 className="text-4xl font-bold text-[#2a1245] md:text-5xl">
            Beauty <em className="text-secondary">Services</em>
          </h1>
          <p className="mt-3 max-w-md text-gray-600">
            Explore our professional beauty services.
          </p>
        </div>
      </section>

      <PageWrap>
        {loading ? (
          <p className="py-12 text-center text-gray-500">
            Loading services...
          </p>
        ) : error ? (
          <p className="py-12 text-center text-red-600">{error}</p>
        ) : services.length === 0 ? (
          <p className="py-12 text-center text-gray-500">
            No services are currently available.
          </p>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-2">
              {categories.map(item => (
                <button
                  key={item}
                  type="button"
                  onClick={() => selectCategory(item)}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    category === item
                      ? 'border-primary bg-primary text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            {filteredServices.length === 0 ? (
              <p className="py-12 text-center text-gray-500">
                No services found in this category.
              </p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredServices.map(service => (
                  <Card
                    key={service.id}
                    className="group flex flex-col overflow-hidden p-3 transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <Link to={`/service-details/${service.id}`} className="block">
                      {service.imageUrl ? (
                        <Img
                          src={service.imageUrl}
                          alt={service.name}
                          className="h-48 w-full rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-48 items-center justify-center rounded-lg bg-pink-50 text-sm text-gray-400">
                          No image available
                        </div>
                      )}

                      <div className="px-1 pb-1">
                        {service.category && (
                          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-primary">
                            {service.category}
                          </p>
                        )}

                        <h3 className="mt-1 text-lg font-semibold text-[#2a1245]">
                          {service.name}
                        </h3>

                        {service.shortDescription && (
                          <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                            {service.shortDescription}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="font-bold text-primary">
                            {formatPrice(service)}
                          </span>

                          {service.duration && (
                            <span className="text-xs text-gray-500">
                              {service.duration} minutes
                            </span>
                          )}
                        </div>

                      </div>
                    </Link>

                    <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                      <Btn
                        to={`/service-booking?s=${service.id}`}
                        className="w-full px-3"
                      >
                        Book Now
                      </Btn>
                      <Btn
                        to={`/service-details/${service.id}`}
                        variant="s"
                        className="w-full px-3"
                      >
                        View Details
                      </Btn>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </PageWrap>
    </div>
  )
}
