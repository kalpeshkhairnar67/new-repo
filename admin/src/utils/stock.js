const variantsOf = product => product.sizes || product.variants || []

const defaultVariantOf = product => {
  const variants = variantsOf(product)
  return variants.find(variant => variant.isDefault || variant.defaultVariant) || variants[0]
}

export const isOut = product => {
  const variant = defaultVariantOf(product)
  const stock = variant?.stock ?? variant?.stockQuantity ?? product.stock
  return product.availableForSale === false ||
    variant?.availableForSale === false ||
    (stock ?? 1) <= 0
}

export const isLow = product => {
  const variant = defaultVariantOf(product)
  const stock = variant?.stock ?? variant?.stockQuantity ?? product.stock ?? 99
  return stock > 0 && stock <= 5
}
