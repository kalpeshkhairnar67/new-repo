import {resolveUploadUrl} from '../../../api'

export const Img = ({src, alt = '', className = ''}) => (
  <div className={`relative overflow-hidden rounded-lg bg-pink-50 ${className}`}>
    <img
      src={resolveUploadUrl(src)}
      alt={alt}
      loading="lazy"
      className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
    />
  </div>
)
