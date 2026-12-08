import {Btn, Card, Stars} from '../../components/ui'
import {Link, useNavigate, useParams, useSearchParams} from 'react-router-dom'
import {Off} from './PriceTags'
import {ProdCard} from './ProdCard'
import {Reviews} from './Reviews'
import {SvgIcon} from '../../components/SvgIcon'
import {rs} from '../../utils/format'
import {rules} from '../../validate'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
import {api} from '../../api'
import {getActivePromotionsApi} from '../../services/promotionService'
import {copyTextToClipboard} from '../../utils/clipboard'

const normalizeAttribute = value =>
  String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')

const getVariantOption = (variant, names) =>
  (variant?.optionValues || []).find(option => {
    const code = normalizeAttribute(option.attributeCode)
    const name = normalizeAttribute(option.attributeName)
    return names.includes(code) || names.includes(name)
  })

const getVariantSize = variant =>
  getVariantOption(variant, ['size'])?.optionValue || variant?.l || ''

const extractSizeAndUnit = label => {
  const raw = String(label || '').trim()
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/)
  if (!match) return { quantity: raw, unit: '' }
  const unitRaw = match[2].toLowerCase()
  return {
    quantity: match[1],
    unit: unitRaw === 'gm' ? 'g' : unitRaw,
  }
}

const getVariantShade = variant =>
  getVariantOption(variant, ['shade', 'color', 'colour'])

const getVariantFinish = variant =>
  getVariantOption(variant, ['finish', 'finishtype', 'texture'])

export function ProductDetails() {
  const {id} = useParams()
  const [p, setP] = useState(null)
  const [loadingProduct, setLoadingProduct] = useState(true)
  const [promotions, setPromotions] = useState([])
  const [reviewStats, setReviewStats] = useState(null)

  useEffect(() => {
    getActivePromotionsApi()
      .then(res => {
        if (Array.isArray(res)) {
          setPromotions(
            res
              .map(pr => ({
                title: pr.title || 'Offer',
                message: pr.message || (pr.couponCode ? `Use code ${pr.couponCode}` : ''),
                couponCode: pr.couponCode || '',
              }))
              .filter(pr => pr.message),
          )
        }
      })
      .catch(error => {
        console.error('Unable to load active offers.', error)
        setPromotions([])
      })
  }, [])

  useEffect(() => {
    setLoadingProduct(true)

    api('/api/store/products')
      .then(result => {
        const found = Object.values(result?.patch || {}).find(
          x => String(x.id) === String(id),
        )

        if (found) {
          const sizes = found.sizes?.length
            ? found.sizes
            : [
                {
                  l: found.defSize || 'Standard',
                  price: Number(found.price || 0),
                  old: found.old || undefined,
                  stock: found.stock,
                },
              ]
          const defaultVariant = sizes.find(size => size.isDefault) || sizes[0]

          setP({...found, sizes})
          sessionStorage.setItem('lv_chatbot_page_context', JSON.stringify({
            productId: found.id,
            productName: found.name,
          }))
          setSz(getVariantSize(defaultVariant) || found.defSize || '')
          setSelectedShade(getVariantShade(defaultVariant)?.optionValue || '')
          setSelectedFinish(getVariantFinish(defaultVariant)?.optionValue || '')
        } else {
          setP(null)
        }
      })
      .catch(() => setP(null))
      .finally(() => setLoadingProduct(false))
  }, [id])

  const go = useNavigate()

  const {
    user,
    isMerchant,
    addToCart,
    reviews,
    wishlist,
    toggleWish,
    notify,
  } = useAuth()

  const merchant = isMerchant || user?.roles?.includes('MERCHANT')
  const [sp] = useSearchParams()

  const [vi, setVi] = useState(0)
  const [qty, setQty] = useState(1)
  const [sz, setSz] = useState('')
  const [selectedShade, setSelectedShade] = useState('')
  const [selectedFinish, setSelectedFinish] = useState('')
  const [aboutOpen, setAboutOpen] = useState(false)
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const [ingredientsOpen, setIngredientsOpen] = useState(false)
  const [howToUseOpen, setHowToUseOpen] = useState(false)
  const [precautionsOpen, setPrecautionsOpen] = useState(false)
  const [storageOpen, setStorageOpen] = useState(false)
  const [faqOpenIndex, setFaqOpenIndex] = useState(-1)
  const [zoom, setZoom] = useState(null)
  const [pin, setPin] = useState('')
  const [pe, setPe] = useState('')
  const [allProducts, setAllProducts] = useState([])

  useEffect(() => {
    api('/api/store/products')
      .then(result => {
        const list = Object.values(result?.patch || {})
        setAllProducts(list)
      })
      .catch(() => setAllProducts([]))
  }, [])

  useEffect(() => {
    setVi(0)
    setQty(1)
    setPe('')
    setPin('')
    setSz('')
    setSelectedShade('')
    setSelectedFinish('')
    setAboutOpen(false)
    setDescriptionOpen(false)
    setIngredientsOpen(false)
    setHowToUseOpen(false)
    setPrecautionsOpen(false)
    setStorageOpen(false)
    setFaqOpenIndex(-1)

    if (!sp.get('review')) {
      window.scrollTo(0, 0)
    }
  }, [id])

  useEffect(() => {
    if (sp.get('review')) {
      setTimeout(() => {
        document
          .getElementById('reviews')
          ?.scrollIntoView({behavior: 'smooth'})
      }, 400)
    }
  }, [id])

  if (loadingProduct) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-gray-500">
        Loading product...
      </div>
    )
  }

  if (!p) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Btn to="/products" className="mt-4">
          Back to products
        </Btn>
      </div>
    )
  }

  const variants = p.sizes || []
  const sizeValues = [...new Set(variants.map(getVariantSize).filter(Boolean))]
  const hasShadeVariants = variants.some(variant => getVariantShade(variant))
  const hasFinishVariants = variants.some(variant => getVariantFinish(variant))

  const finishOptions = [...new Map(
    variants
      .map(getVariantFinish)
      .filter(option => option?.optionValue)
      .map(option => [option.optionValue, option]),
  ).values()]

  const shadeOptions = [...new Map(
    variants
      .map(getVariantShade)
      .filter(option => option?.optionValue)
      .map(option => [option.optionValue, option]),
  ).values()]

  // Filters for available attributes based on active selections
  const finishesForSelection = variants
    .filter(variant => (!sizeValues.length || !sz || getVariantSize(variant) === sz))
    .filter(variant => (!hasShadeVariants || !selectedShade || getVariantShade(variant)?.optionValue === selectedShade))
    .map(getVariantFinish)
    .filter(option => option?.optionValue)

  const shadesForSelection = variants
    .filter(variant => (!sizeValues.length || !sz || getVariantSize(variant) === sz))
    .filter(variant => (!hasFinishVariants || !selectedFinish || getVariantFinish(variant)?.optionValue === selectedFinish))
    .map(getVariantShade)
    .filter(option => option?.optionValue)

  const cur =
    variants.find(variant =>
      (!sizeValues.length || !sz || getVariantSize(variant) === sz) &&
      (!hasShadeVariants || !selectedShade || getVariantShade(variant)?.optionValue === selectedShade) &&
      (!hasFinishVariants || !selectedFinish || getVariantFinish(variant)?.optionValue === selectedFinish)
    ) ||
    variants.find(variant =>
      (!sizeValues.length || !sz || getVariantSize(variant) === sz) &&
      (!hasShadeVariants || !selectedShade || getVariantShade(variant)?.optionValue === selectedShade)
    ) ||
    variants.find(variant =>
      (!sizeValues.length || !sz || getVariantSize(variant) === sz)
    ) ||
    variants.find(s => s.isDefault) ||
    variants[0] ||
    {
      price: p.price,
      old: p.old,
      l: p.defSize || 'Standard',
      stock: p.stock,
    }

  const currentSizeLabel = getVariantSize(cur)
  const currentSizeParts = extractSizeAndUnit(currentSizeLabel)
  const currentFinishLabel = getVariantFinish(cur)?.optionLabel || getVariantFinish(cur)?.optionValue || selectedFinish

  const currentStock =
    cur.stock !== undefined ? cur.stock : (p.stock ?? 0)

  const out = currentStock <= 0 ||
    p.availableForSale === false ||
    cur.availableForSale === false
  const isLowStock = currentStock > 0 && currentStock <= 5

  const wished = wishlist.some(id => Number(id) === Number(p?.id))

  // Product content: backend now sends features instead of bullets.
  const inf = {
    type: p.suitableFor || p.type || '',
    features: Array.isArray(p.features)
      ? p.features
          .map(feature =>
            typeof feature === 'string'
              ? feature
              : feature?.featureText,
          )
          .filter(Boolean)
      : [],
    desc: p.description || p.desc || '',
  }

  const total = Number(reviewStats?.totalApproved ?? p.ratingCount ?? 0)
  const avg = Number(reviewStats?.averageRating ?? p.rating ?? 0)

  // Product images: use only images supplied by the product.
  const views =
    p.images && p.images.length
      ? p.images.map((g, i) => ({
          src: g.src || g.imageUrl,
          label: g.label || `View ${i + 1}`,
          pos: '50% 50%',
          s: 1,
        }))
      : [
          {
            src: p.img,
            label: 'Product image',
            pos: '50% 50%',
            s: 1,
          },
        ]

  const v = views[vi] || views[0]

  // Pincode validation only. No fake delivery estimate is generated.
  const check = e => {
    e.preventDefault()
    setPe(rules.pin(pin))
  }

  const rel = [
    ...allProducts.filter(x => x.cat === p.cat && x.id !== p.id),
    ...allProducts.filter(x => x.cat !== p.cat && x.id !== p.id),
  ].slice(0, 4)

  // Read additional product fields from existing specifications.
  const specifications = Array.isArray(p.specifications)
    ? p.specifications
    : []

  const normalizeSpecName = value =>
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')

  const getSpecification = (...names) => {
    const normalizedNames = names.map(normalizeSpecName)

    const match = specifications.find(spec => {
      const name = normalizeSpecName(
        spec.specificationName || spec.name,
      )

      return normalizedNames.includes(name)
    })

    return match?.specificationValue ?? match?.value ?? ''
  }

  const ingredients = p.ingredients || getSpecification('Ingredients')
  const howToUse = p.howToUse || ''
  const precautions = p.precautions || ''
  const storageInstructions = p.storageInstructions || ''
  const productFaqs = Array.isArray(p.productFaqs)
    ? p.productFaqs.filter(faq => faq?.question && faq?.answer)
    : []
  const manufacturedBy = p.manufacturedBy || getSpecification('Manufactured by')
  const marketedBy = p.marketedBy || getSpecification('Marketed by')

  const manufacturingPlace = p.manufacturingPlace || getSpecification(
    'Manufacturing place',
    'Place of manufacture',
  )

  const packageLength = p.productLength ?? getSpecification(
    'Package length',
    'Product length',
    'Length',
  )

  const packageWidth = p.productWidth ?? getSpecification(
    'Package width',
    'Product width',
    'Width',
  )

  const packageHeight = p.productHeight ?? getSpecification(
    'Package height',
    'Product height',
    'Height',
  )

  const dimensionUnit =
    p.dimensionUnit || getSpecification('Dimension unit') || 'cm'

  const packageWeight = p.productWeight ?? getSpecification(
    'Package weight',
    'Product weight',
  )

  const weightUnit =
    p.weightUnit || getSpecification('Weight unit') || 'g'

  const hsnCode = p.hsnCode || getSpecification('HSN code', 'HSN')

  const dimensionsAvailable =
    packageLength !== '' &&
    packageWidth !== '' &&
    packageHeight !== ''

  const dimensionValue = dimensionsAvailable
    ? `${packageLength} × ${packageWidth} × ${packageHeight} ${dimensionUnit}`
    : ''

  // These fields are shown only when the product has actual values.
  const rows = [
    ...(p.cat ? [['Category', p.cat]] : []),
    ...(currentSizeLabel
      ? [[
          'Net quantity',
          currentSizeParts.unit
            ? `${currentSizeParts.quantity} ${currentSizeParts.unit}`
            : currentSizeLabel,
        ]]
      : []),
    ...(currentSizeParts.unit ? [['Unit', currentSizeParts.unit]] : []),
    ...(p.suitableFor || p.type
      ? [['Suitable for', p.suitableFor || p.type]]
      : []),
    ...(manufacturedBy
      ? [['Manufactured by', manufacturedBy]]
      : []),
    ...(marketedBy
      ? [['Marketed by', marketedBy]]
      : []),
    ...(manufacturingPlace
      ? [['Place of manufacture', manufacturingPlace]]
      : []),
    ...(dimensionValue
      ? [['Product dimensions', dimensionValue]]
      : []),
    ...(packageWeight
      ? [['Package weight', `${packageWeight} ${weightUnit}`]]
      : []),
    ...(hsnCode ? [['HSN code', hsnCode]] : []),
    ...(p.shelfLifeMonths
      ? [['Shelf life', `${p.shelfLifeMonths} months`]]
      : []),
    ...(p.countryOfOrigin
      ? [['Country of origin', p.countryOfOrigin]]
      : []),

    // Keep other existing specifications in the table.
    ...specifications
      .filter(spec => {
        const name = normalizeSpecName(
          spec.specificationName || spec.name,
        )

        const additionalFields = [
          'ingredients',
          'manufacturedby',
          'marketedby',
          'manufacturingplace',
          'placeofmanufacture',
          'packagelength',
          'productlength',
          'length',
          'packagewidth',
          'productwidth',
          'width',
          'packageheight',
          'productheight',
          'height',
          'dimensionunit',
          'packageweight',
          'productweight',
          'weightunit',
          'hscode',
          'hsn',
        ]

        return !additionalFields.includes(name)
      })
      .map(spec => [
        spec.specificationName || spec.name,
        spec.specificationValue ?? spec.value,
      ])
      .filter(([name, value]) =>
        name &&
        value !== undefined &&
        value !== null &&
        value !== '',
      ),
  ]

  // Keep the existing information boxes, but don't assume values
  // for delivery and returns when the product doesn't provide them.
  const informationBoxes = [
    ...(p.freeDelivery !== undefined || p.isFreeDelivery !== undefined
      ? [
          [
            (p.freeDelivery ?? p.isFreeDelivery)
              ? 'Free delivery'
              : 'Standard delivery',
            'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
          ],
        ]
      : []),

    ...(p.returnable !== undefined || p.isReturnable !== undefined
      ? [
          [
            (p.returnable ?? p.isReturnable)
              ? `${p.returnWindowDays || 7}-day returns`
              : 'Non-returnable',
            'M4 4v6h6M5 14a8 8 0 0014 2M19 10A8 8 0 005 8',
          ],
        ]
      : []),

    // Replacement information
    ...(p.replaceable !== undefined || p.isReplaceable !== undefined
      ? [
          [
            (p.replaceable ?? p.isReplaceable)
              ? `${p.replacementWindowDays || 7}-day replacement`
              : 'Non-replaceable',
            'M20 7v5h-5M4 17v-5h5M5.5 9a7 7 0 0112-2L20 12M4 12l2.5 5a7 7 0 0012-2',
          ],
        ]
      : []),

    // Keep the original boxes and visual style.
    // ['Secure payment', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'],
    ['Authentic products', 'M5 12l4 4 10-10'],
  ]

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mb-4 text-xs text-gray-500">
        <Link to="/" className="hover:text-primary">
          Home
        </Link>{' '}
        /{' '}
        <Link to="/products" className="hover:text-primary">
          Products
        </Link>{' '}
        /{' '}
        <Link to={`/products?cat=${p.cat}`} className="hover:text-primary">
          {p.cat}
        </Link>{' '}
        / {p.name}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Product image gallery */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <div className="flex gap-2 sm:flex-col">
            {views.map((x, i) => (
              <button
                key={i}
                type="button"
                title={x.label}
                aria-label={x.label}
                onClick={() => setVi(i)}
                onMouseEnter={() => setVi(i)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${
                  i === vi
                    ? 'border-primary'
                    : 'border-gray-200'
                }`}
              >
                <img
                  src={x.src || p.img}
                  alt={x.label}
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${x.s})`,
                    transformOrigin: x.pos,
                  }}
                />
              </button>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div
              className="relative aspect-square cursor-zoom-in overflow-hidden rounded-xl border bg-white"
              onMouseMove={e => {
                const r = e.currentTarget.getBoundingClientRect()

                setZoom(
                  `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`,
                )
              }}
              onMouseLeave={() => setZoom(null)}
            >
              <img
                src={v.src || p.img}
                alt={`${p.name} - ${v.label}`}
                className="h-full w-full object-cover transition-transform duration-200"
                style={{
                  transform: `scale(${v.s * (zoom ? 1.6 : 1)})`,
                  transformOrigin: zoom || v.pos,
                }}
              />

              <Off
                p={{
                  ...p,
                  price: cur.price,
                  old: cur.old,
                  offerBadge: cur.offerBadge || p.offerBadge,
                }}
              />

              <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-gray-600">
                {v.label}
              </span>
            </div>

            <div className="mt-2 hidden text-center text-xs text-gray-400 sm:block">
              Roll over the image to zoom
            </div>
          </div>
        </div>

        {/* Product purchase information */}
        <div>
          <Link
            to={`/products?cat=${p.cat}`}
            className="text-sm text-primary"
          >
            {p.cat}
          </Link>

          <h1 className="mt-1 text-2xl font-bold leading-snug text-[#1b1440] sm:text-3xl">
            {p.name}
          </h1>

          {/* Short product summary */}
          {p.about && (
            <p className="mt-2 text-sm leading-6 text-gray-600">
              {p.about}
            </p>
          )}

          <a
            href="#reviews"
            onClick={e => {
              e.preventDefault()
              document
                .getElementById('reviews')
                ?.scrollIntoView({behavior: 'smooth'})
            }}
            className="mt-2 flex items-center gap-2 text-sm"
          >
            <Stars n={Number(avg.toFixed(1))} />
            <span className="text-primary">
              ({total} ratings)
            </span>
          </a>

          {/* Price */}
          <div className="mt-4 border-t pt-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold">
                {rs(cur.price)}
              </span>
            </div>

            {Number.isFinite(Number(cur.old)) && Number(cur.old) > 0 && (
              <div className="text-sm text-gray-500">
                M.R.P. (Inclusive of all taxes): {Number.isFinite(Number(cur.price)) && Number(cur.old) > Number(cur.price)
                  ? <s>{rs(cur.old)}</s>
                  : <span>{rs(cur.old)}</span>}
              </div>
            )}

            {p.taxIncluded !== undefined && (
              <div className="text-xs text-gray-500">
                {p.taxIncluded
                  ? 'Inclusive of all taxes'
                  : 'Taxes may be applicable'}
              </div>
            )}
          </div>

          {/* Active promotions only */}
          {promotions.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {promotions.map((offer, i) => {
                const content = (
                  <>
                    <div className="text-sm font-bold">{offer.title}</div>
                    <p className="mt-1 text-xs text-gray-600">
                      {offer.message}
                    </p>
                    {offer.couponCode && (
                      <span className="mt-2 inline-block rounded border border-dashed border-primary px-2 py-1 text-xs font-bold tracking-wide text-primary">
                        {offer.couponCode} · Copy
                      </span>
                    )}
                  </>
                )

                if (!offer.couponCode) {
                  return (
                    <div
                      key={`${offer.title}-${i}`}
                      className="rounded-xl border p-3"
                    >
                      {content}
                    </div>
                  )
                }

                return (
                  <button
                    key={`${offer.title}-${i}`}
                    type="button"
                    aria-label={`Copy coupon ${offer.couponCode}`}
                    className="cursor-pointer rounded-xl border p-3 text-left transition hover:border-primary hover:bg-pink-50"
                    onClick={async () => {
                      try {
                        await copyTextToClipboard(offer.couponCode)
                        notify(`Code ${offer.couponCode} copied`)
                      } catch (error) {
                        console.error('Unable to copy coupon code.', error)
                        notify(
                          'Could not copy the coupon code. Please copy it manually.',
                        )
                      }
                    }}
                  >
                    {content}
                  </button>
                )
              })}
            </div>
          )}

          {/* Delivery, returns and trust information boxes */}
          {informationBoxes.length > 0 && (
            <div
              className={`mt-4 grid grid-cols-2 gap-3 ${
                informationBoxes.length >= 4
                  ? 'sm:grid-cols-4'
                  : informationBoxes.length === 3
                    ? 'sm:grid-cols-3'
                    : 'sm:grid-cols-2'
              }`}
            >
              {informationBoxes.map(([t, d]) => (
                <div
                  key={t}
                  className="text-center text-xs text-gray-600"
                >
                  <span className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-pink-100 text-primary">
                    <SvgIcon d={d} className="h-5 w-5" />
                  </span>

                  {t}
                </div>
              ))}
            </div>
          )}

          {/* Pincode validation */}
          <form
            noValidate
            onSubmit={check}
            className="mt-5"
          >
            <div className="text-sm font-medium">
              Check delivery pincode
            </div>

            <div className="mt-1 flex gap-2">
              <input
                value={pin}
                onChange={e => {
                  setPin(
                    e.target.value.replace(/\D/g, '').slice(0, 6),
                  )
                  setPe('')
                }}
                inputMode="numeric"
                placeholder="Enter pincode"
                aria-label="Pincode"
                className={`w-40 rounded-lg border px-3 py-2 text-sm ${
                  pe
                    ? 'border-red-400'
                    : 'border-gray-300'
                }`}
              />

              <Btn variant="s" type="submit">
                Check
              </Btn>
            </div>

            {pe && (
              <div className="mt-1 text-xs text-red-600">
                {pe}
              </div>
            )}
          </form>

          {/* Variant selection */}
          {(sizeValues.length > 1 || hasShadeVariants || hasFinishVariants) && (
            <div className="mt-5">
              {sizeValues.length > 1 && (
                <>
                  <div className="text-sm font-medium">
                    Select size: <b className="text-primary">{currentSizeLabel}</b>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {sizeValues.map(size => {
                      const active = size === sz
                      const sizeVariant = variants.find(variant =>
                        getVariantSize(variant) === size &&
                        (!hasShadeVariants || getVariantShade(variant)?.optionValue === selectedShade)) ||
                        variants.find(variant => getVariantSize(variant) === size)

                      return (
                        <button
                          type="button"
                          key={size}
                          onClick={() => {
                            const nextShades = variants
                              .filter(variant => getVariantSize(variant) === size)
                              .map(getVariantShade)
                              .filter(option => option?.optionValue)
                            const nextFinishes = variants
                              .filter(variant => getVariantSize(variant) === size)
                              .map(getVariantFinish)
                              .filter(option => option?.optionValue)

                            setSz(size)
                            if (
                              hasShadeVariants &&
                              !nextShades.some(option => option.optionValue === selectedShade)
                            ) {
                              setSelectedShade(nextShades[0]?.optionValue || '')
                            }
                            if (
                              hasFinishVariants &&
                              !nextFinishes.some(option => option.optionValue === selectedFinish)
                            ) {
                              setSelectedFinish(nextFinishes[0]?.optionValue || '')
                            }
                          }}
                          aria-pressed={active}
                          className={`group relative flex min-w-[85px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-4 py-2.5 text-center transition-all ${
                            active
                              ? 'border-primary bg-pink-50/70 shadow-sm'
                              : 'border-gray-200 bg-white hover:border-pink-300 hover:bg-gray-50'
                          }`}
                        >
                          <span className={`text-sm font-bold ${active ? 'text-primary' : 'text-gray-800'}`}>
                            {size}
                          </span>
                          {sizeVariant && (
                            <>
                              <span className={`mt-0.5 text-xs font-medium ${active ? 'text-[#B5245F]' : 'text-gray-500'}`}>
                                {rs(sizeVariant.price)}
                              </span>
                              {Number.isFinite(Number(sizeVariant.old)) && Number(sizeVariant.old) > 0 && (
                                <span className={`text-[10px] text-gray-400 ${Number.isFinite(Number(sizeVariant.price)) && Number(sizeVariant.old) > Number(sizeVariant.price) ? 'line-through' : ''}`}>
                                  MRP{' '}
                                  {rs(sizeVariant.old)}
                                </span>
                              )}
                            </>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}

              {hasShadeVariants && (
                <div className={sizeValues.length > 1 ? 'mt-4' : ''}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">Shade</span>
                      <div className="relative w-44">
                        <select
                          value={selectedShade}
                          onChange={e => setSelectedShade(e.target.value)}
                          aria-label="Select shade"
                          className="h-9 w-full cursor-pointer appearance-none rounded-lg bg-primary px-3 pr-8 text-sm font-medium text-white outline-none focus:ring-2 focus:ring-primary/40"
                        >
                          {shadeOptions.map(option => (
                            <option
                              key={option.optionValue}
                              value={option.optionValue}
                              disabled={!shadesForSelection.some(
                                shade => shade.optionValue === option.optionValue,
                              )}
                            >
                              {option.optionLabel || option.optionValue}
                            </option>
                          ))}
                        </select>
                        <svg
                          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {shadeOptions.length} shades
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#f6f6f6] p-2">
                    <div className="flex flex-wrap gap-2">
                      {shadeOptions
                        .map(option => {
                          const active = option.optionValue === selectedShade
                          const available = shadesForSelection.some(
                            shade => shade.optionValue === option.optionValue,
                          )
                          const label = option.optionLabel || option.optionValue

                          return (
                            <button
                              key={option.optionValue}
                              type="button"
                              title={label}
                              aria-label={`Select shade ${label}`}
                              aria-pressed={active}
                              disabled={!available}
                              onClick={() => setSelectedShade(option.optionValue)}
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border p-0.5 transition-all ${
                                active
                                  ? 'border-primary ring-2 ring-primary/30'
                                  : 'border-transparent hover:border-gray-400'
                              } ${
                                !available
                                  ? 'cursor-not-allowed opacity-30'
                                  : 'cursor-pointer'
                              }`}
                            >
                              {option.imageUrl ? (
                                <img
                                  src={option.imageUrl}
                                  alt={label}
                                  className="h-full w-full rounded-full border border-white bg-white object-cover"
                                />
                              ) : option.colorCode ? (
                                <span
                                  className="block h-full w-full rounded-full border border-white"
                                  style={{
                                    backgroundColor: option.colorCode,
                                  }}
                                />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center rounded-full border border-gray-300 bg-white text-[10px] text-gray-600">
                                  {label.slice(0, 2)}
                                </span>
                              )}
                            </button>
                          )
                        })}
                    </div>
                  </div>
                </div>
              )}

              {/* Finish selector */}
              {hasFinishVariants && (
                <div className={sizeValues.length > 1 || hasShadeVariants ? 'mt-4' : ''}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Finish: <b className="text-primary">{currentFinishLabel || 'Select finish'}</b>
                    </span>
                    <span className="text-xs text-gray-500">
                      {finishOptions.length} {finishOptions.length === 1 ? 'option' : 'options'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {finishOptions.map(option => {
                      const active = option.optionValue === selectedFinish
                      const available = finishesForSelection.some(
                        fin => fin.optionValue === option.optionValue,
                      )
                      const label = option.optionLabel || option.optionValue

                      return (
                        <button
                          key={option.optionValue}
                          type="button"
                          aria-pressed={active}
                          disabled={!available}
                          onClick={() => setSelectedFinish(option.optionValue)}
                          className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            active
                              ? 'border-primary bg-primary text-white shadow-sm'
                              : 'border-gray-200 bg-white text-gray-800 hover:border-pink-300 hover:bg-gray-50'
                          } ${
                            !available
                              ? 'cursor-not-allowed opacity-35 line-through'
                              : 'cursor-pointer'
                          }`}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Stock status */}
          {out ? (
            <div className="mt-4">
              <div className="text-lg font-semibold text-red-600">
                Out of stock
              </div>

              <p className="text-sm text-gray-500">
                This product is currently unavailable. Add it to your
                wishlist and check back soon.
              </p>
            </div>
          ) : isLowStock ? (
            <div className="mt-4 text-sm font-medium text-amber-600">
              Only {currentStock} left in stock
            </div>
          ) : (
            <div className="mt-4 text-lg font-semibold text-accent">
              In stock
            </div>
          )}

          {/* Quantity and cart actions */}
          {(() => {
            const min = merchant
              ? (p.merchantMinLimit || 1)
              : (p.customerMinLimit || 1)

            const max = merchant
              ? (p.merchantMaxLimit || currentStock || 1000)
              : Math.min(
                  p.customerMaxLimit || 5,
                  currentStock || 5,
                )

            const effectiveQty = Math.max(
              min,
              Math.min(max, qty),
            )

            return (
              <div className="mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
                <div className="shrink-0">
                  <div className="flex items-center rounded-xl border-2 border-gray-200 bg-white shadow-sm">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={out || effectiveQty <= min}
                      onClick={() =>
                        setQty(Math.max(min, effectiveQty - 1))
                      }
                      className="flex h-11 w-11 items-center justify-center rounded-l-lg text-lg font-bold text-gray-600 transition hover:bg-pink-50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      −
                    </button>

                    <span className="flex h-11 w-12 items-center justify-center border-x border-gray-200 text-center text-sm font-bold text-gray-800">
                      {effectiveQty}
                    </span>

                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={out || effectiveQty >= max}
                      onClick={() =>
                        setQty(Math.min(max, effectiveQty + 1))
                      }
                      className="flex h-11 w-11 items-center justify-center rounded-r-lg text-lg font-bold text-gray-600 transition hover:bg-pink-50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>

                <Btn
                  className="shrink-0 whitespace-nowrap px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={out}
                  onClick={() =>
                    addToCart(p, effectiveQty, cur.l)
                  }
                >
                  {out ? 'Out of stock' : 'Add to Cart'}
                </Btn>

                <Btn
                  variant="s"
                  className="shrink-0 whitespace-nowrap px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={out}
                  onClick={() => {
                    go('/checkout', {
                      state: {
                        buyNowItem: {
                          id: p.id,
                          variantId: cur?.id ?? null,
                          q: effectiveQty,
                          size: cur?.l || '',
                        },
                      },
                    })
                  }}
                >
                  Buy Now
                </Btn>

                <button
                  type="button"
                  onClick={() => toggleWish(p)}
                  aria-pressed={wished}
                  className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border-2 border-pink-200 px-3 py-2 text-sm font-medium text-primary transition hover:bg-pink-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill={wished ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 21C5 15 3 11 3 8a4.5 4.5 0 019-1 4.5 4.5 0 019 1c0 3-2 7-9 13z" />
                  </svg>

                  {wished ? 'In wishlist' : 'Add to Wishlist'}
                </button>
              </div>
            )
          })()}
        </div>
      </div>

      {/* Product description, features and details */}
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          {(inf.features.length > 0 || inf.desc || ingredients || howToUse || precautions || storageInstructions) && (
            <>
              {/* Description */}
              {inf.desc && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    aria-expanded={descriptionOpen}
                    aria-controls="product-description"
                    onClick={() => setDescriptionOpen(open => !open)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-gray-900"
                  >
                    <span>Description</span>
                    <span aria-hidden="true" className="text-xl font-normal text-primary">
                      {descriptionOpen ? '−' : '+'}
                    </span>
                  </button>

                  {descriptionOpen && (
                    <p
                      id="product-description"
                      className="whitespace-pre-line pb-3 text-sm leading-6 text-gray-700"
                    >
                      {inf.desc}
                    </p>
                  )}
                </div>
              )}

              {/* Key Features */}
              {inf.features.length > 0 && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    aria-expanded={aboutOpen}
                    aria-controls="product-features"
                    onClick={() => setAboutOpen(open => !open)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-gray-900"
                  >
                    <span>Key Features</span>
                    <span aria-hidden="true" className="text-xl font-normal text-primary">
                      {aboutOpen ? '−' : '+'}
                    </span>
                  </button>

                  {aboutOpen && (
                    <ul
                      id="product-features"
                      className="list-disc space-y-1.5 pb-3 pl-5 text-sm text-gray-700"
                    >
                      {inf.features.map((feature, index) => (
                        <li key={index}>{feature}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Ingredients */}
              {ingredients && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    aria-expanded={ingredientsOpen}
                    aria-controls="product-ingredients"
                    onClick={() => setIngredientsOpen(open => !open)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-gray-900"
                  >
                    <span>Ingredients</span>
                    <span aria-hidden="true" className="text-xl font-normal text-primary">
                      {ingredientsOpen ? '−' : '+'}
                    </span>
                  </button>

                  {ingredientsOpen && (
                    <p
                      id="product-ingredients"
                      className="whitespace-pre-line pb-3 text-sm leading-6 text-gray-700"
                    >
                      {ingredients}
                    </p>
                  )}
                </div>
              )}

              {/* How to use */}
              {howToUse && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    aria-expanded={howToUseOpen}
                    aria-controls="product-how-to-use"
                    onClick={() => setHowToUseOpen(open => !open)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-gray-900"
                  >
                    <span>How to use</span>
                    <span aria-hidden="true" className="text-xl font-normal text-primary">
                      {howToUseOpen ? '−' : '+'}
                    </span>
                  </button>

                  {howToUseOpen && (
                    <p
                      id="product-how-to-use"
                      className="whitespace-pre-line pb-3 text-sm leading-6 text-gray-700"
                    >
                      {howToUse}
                    </p>
                  )}
                </div>
              )}

              {/* Precautions */}
              {precautions && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    aria-expanded={precautionsOpen}
                    aria-controls="product-precautions"
                    onClick={() => setPrecautionsOpen(open => !open)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-gray-900"
                  >
                    <span>Precautions</span>
                    <span aria-hidden="true" className="text-xl font-normal text-primary">
                      {precautionsOpen ? '−' : '+'}
                    </span>
                  </button>

                  {precautionsOpen && (
                    <p
                      id="product-precautions"
                      className="whitespace-pre-line pb-3 text-sm leading-6 text-gray-700"
                    >
                      {precautions}
                    </p>
                  )}
                </div>
              )}

              {/* Storage instructions */}
              {storageInstructions && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    aria-expanded={storageOpen}
                    aria-controls="product-storage"
                    onClick={() => setStorageOpen(open => !open)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-gray-900"
                  >
                    <span>Storage instructions</span>
                    <span aria-hidden="true" className="text-xl font-normal text-primary">
                      {storageOpen ? '−' : '+'}
                    </span>
                  </button>

                  {storageOpen && (
                    <p
                      id="product-storage"
                      className="whitespace-pre-line pb-3 text-sm leading-6 text-gray-700"
                    >
                      {storageInstructions}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Product specifications */}
        <div>
          <h2 className="mb-3 text-xl font-bold">
            Product details
          </h2>

          <Card className="overflow-hidden">
            {rows.length > 0 ? (
              <table className="w-full text-sm">
                <tbody>
                  {rows.map(([k, value], i) => (
                    <tr
                      key={`${k}-${i}`}
                      className={
                        i % 2
                          ? 'bg-white'
                          : 'bg-pink-50/50'
                      }
                    >
                      <td className="w-1/3 px-4 py-2.5 font-medium text-gray-600">
                        {k}
                      </td>

                      <td className="break-words px-4 py-2.5">
                        {value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-4 text-sm text-gray-500">
                Product specifications are not available.
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* Reviews */}
      <Reviews p={p} onStatsChange={setReviewStats} />

      {/* Product FAQs */}
      {productFaqs.length > 0 && (
        <section className="mt-10 border-t border-gray-200 pt-6">
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Frequently asked questions
          </h2>

          <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
            {productFaqs.map((faq, index) => {
              const isOpen = faqOpenIndex === index
              const answerId = `product-faq-answer-${index}`

              return (
                <div key={`${faq.question}-${index}`} className="px-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() =>
                      setFaqOpenIndex(current => current === index ? -1 : index)
                    }
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-gray-900"
                  >
                    <span>{faq.question}</span>
                    <span aria-hidden="true" className="shrink-0 text-xl font-normal text-primary">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <p
                      id={answerId}
                      className="whitespace-pre-line pb-4 pr-6 text-sm leading-6 text-gray-700"
                    >
                      {faq.answer}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Related products */}
      <section className="mt-12">
        <h2 className="mb-5 text-2xl font-bold">
          You may also like
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rel.map(x => (
            <ProdCard key={x.id} p={x} />
          ))}
        </div>
      </section>
    </div>
  )
}
