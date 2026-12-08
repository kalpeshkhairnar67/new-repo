import {useEffect, useState} from 'react'
import {Link} from 'react-router-dom'
import {resolveUploadUrl} from '../../api'
import {getServicesApi} from '../../services/serviceRegistrationService'

export function ServicesPanel({onClose}) {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getServicesApi()
      .then(data => {
        if (!active) return
        const activeServices = Array.isArray(data)
          ? data.filter(service => service.status === 'ACTIVE')
          : []
        setServices(activeServices)
      })
      .catch(() => {
        if (active) setServices([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="absolute inset-x-0 top-full z-40 hidden border-t bg-white shadow-2xl lg:block" role="menu">
      <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-4 py-6 sm:px-6 lg:px-10">
        {loading ? (
          <div className="py-6 text-sm text-gray-500">Loading services...</div>
        ) : services.length === 0 ? (
          <div className="py-6 text-sm text-gray-500">No services available right now.</div>
        ) : (
          services.slice(0, 4).map(service => (
            <Link key={service.id} to={`/service-details/${service.id}`} onClick={onClose} className="group w-60">
              <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-pink-50">
                {service.imageUrl ? (
                  <img
                    src={resolveUploadUrl(service.imageUrl)}
                    alt={service.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-xs text-gray-400">No image</span>
                )}
              </div>
              <div className="mt-2 line-clamp-1 text-sm font-semibold tracking-wide text-ink group-hover:text-primary">
                {(service.name || '').toUpperCase()}
              </div>
              <div className="line-clamp-1 text-xs text-gray-500">
                {service.shortDescription || service.category || 'Salon & beauty service'}
              </div>
            </Link>
          ))
        )}
        <Link to="/services" onClick={onClose} className="ml-auto shrink-0 self-center rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5">
          View all services &rarr;
        </Link>
      </div>
    </div>
  )
}