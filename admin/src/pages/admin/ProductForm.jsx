
import { BasicInfoSection } from './product-form/BasicInfoSection'
import { DescriptionSection } from './product-form/DescriptionSection'
import { OrderLimitsSection } from './product-form/OrderLimitsSection'
import { DeliveryAndReturnsSection } from './product-form/DeliveryAndReturnsSection'
import { AdditionalSpecsSection } from './product-form/AdditionalSpecsSection'
import { ManufacturerDetailsSection } from './product-form/ManufacturerDetailsSection'
import { ProductTypeSection } from './product-form/ProductTypeSection'
import { GuidedVariantsSection } from './product-form/GuidedVariantsSection'
import { AttributeMatrixSection } from './product-form/AttributeMatrixSection'
import { CombinationPricingTable } from './product-form/CombinationPricingTable'
import { InventoryAndStatusSection } from './product-form/InventoryAndStatusSection'
import { MediaAndPlacementSection } from './product-form/MediaAndPlacementSection'
import { ProductKnowledgeSection } from './product-form/ProductKnowledgeSection'

import { Btn, Card, Field } from '../../components/ui'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { info, mega } from '../../data'
import {
  getCategoriesApi,
  getSubcategoriesApi,
  getSubcategoryVariantAttributesApi,
} from '../../services/categoryService'
import { rules } from '../../validate'
import { useAuth } from '../../auth'
import { useEffect, useRef, useState } from 'react'
import {
  createCatalogueProductApi,
  getCatalogueProductApi,
  updateCatalogueProductApi,
  uploadProductImageApi,
} from '../../services/productService'

const readImg = file =>
  new Promise((res, rej) => {
    const fr = new FileReader()
    fr.onerror = () => rej(new Error('read'))
    fr.onload = () => {
      const url = fr.result
      const im = new Image()
      im.onerror = () => res(url)
      im.onload = () => {
        try {
          const k = Math.min(1, 900 / Math.max(im.width, im.height))
          const c = document.createElement('canvas')
          c.width = Math.round(im.width * k)
          c.height = Math.round(im.height * k)
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
          res(c.toDataURL('image/jpeg', 0.82))
        } catch (e) {
          res(url)
        }
      }
      im.src = url
    }
    fr.readAsDataURL(file)
  })

const assetUrl = value => value?.startsWith('/') ? `${window.location.origin}${value}` : value
const attributeCodeFromName = value => value
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^_+|_+$/g, '')

const variantAttributeKey = attribute =>
  attribute.id == null ? `code:${attribute.attributeCode}` : String(attribute.id)

const belongsToVariantAttribute = (option, attribute) =>
  (attribute.id != null &&
    String(option.subcategoryAttributeId ?? '') === String(attribute.id)) ||
  option.attributeCode === attribute.attributeCode

const cleanText = value => typeof value === 'string' ? value.trim() : ''

const generateSku = (name, variantSuffix = '') => {
  const cleanName = cleanText(name)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30)
    .replace(/-+$/g, '') || 'PROD'

  const cleanVariant = variantSuffix
    ? cleanText(variantSuffix)
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 25)
        .replace(/-+$/g, '')
    : ''

  const uniqueHash = Math.random().toString(36).substring(2, 8).toUpperCase()
  const timestamp = Date.now().toString(36).slice(-4).toUpperCase()

  const combined = cleanVariant
    ? `${cleanName}-${cleanVariant}-${timestamp}${uniqueHash}`
    : `${cleanName}-${timestamp}${uniqueHash}`

  return combined.slice(0, 80)
}

export function ProductForm() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const [editing, setEditing] = useState(null)
  const [editLoading, setEditLoading] = useState(Boolean(id && id !== 'new'))
  const { notify, user } = useAuth()
  const canManageVariantAttributes = user?.role === 'admin' || user?.role === 'super'
  const go = useNavigate()
  const location = useLocation()
  const productBase = location.pathname.startsWith('/employee/') ? '/employee/products' : '/admin/products'
  const inf = editing ? info[editing.id] || {} : {}
  const initialVariants = editing?.variants || editing?.sizes || []

  const [f, setF] = useState(
    editing
      ? {
        name: editing.name,
        cat: String(editing.categoryId || ''),
        sub: editing.sub || '',
        subOther: '',
        stock: String(editing.stock ?? 0),
        outOfStock: editing.availableForSale === false ||
          ((editing.variants || []).length > 0 &&
            (editing.variants || []).every(v => v.availableForSale === false)),
        active: editing.active ?? true,
        about: editing.about || '',
        desc: editing.description || inf.desc || '',
features: (editing.features || editing.bullets || []).map((item, index) => ({
  featureText: typeof item === 'string'
    ? item
    : item.featureText || item.bulletText || '',
  displayOrder: item.displayOrder ?? index,
})),       
 suitableFor: editing.suitableFor || 'All skin types',
 replaceable: editing.replaceable ?? false,
replacementWindowDays: editing.replacementWindowDays
  ? String(editing.replacementWindowDays)
  : '7',
        shelfLifeMonths: editing.shelfLifeMonths ? String(editing.shelfLifeMonths) : '24',
        countryOfOrigin: editing.countryOfOrigin || 'India',
        ingredients: editing.ingredients || '',
        manufacturedBy: editing.manufacturedBy || '',
        marketedBy: editing.marketedBy || '',
        manufacturingPlace: editing.manufacturingPlace || '',
        productLength: editing.productLength ? String(editing.productLength) : '',
        productWidth: editing.productWidth ? String(editing.productWidth) : '',
        productHeight: editing.productHeight ? String(editing.productHeight) : '',
        dimensionUnit: editing.dimensionUnit || 'cm',
        productWeight: editing.productWeight ? String(editing.productWeight) : '',
        weightUnit: editing.weightUnit || 'g',
        hsnCode: editing.hsnCode || '',
        codAvailable: editing.codAvailable ?? true,
        returnable: editing.returnable ?? false,
        returnWindowDays: editing.returnWindowDays ? String(editing.returnWindowDays) : '7',
        freeDelivery: editing.freeDelivery ?? true,
        customerMinLimit: String(editing.variants?.[0]?.customerMinOrderQuantity ?? editing.customerMinOrderQuantity ?? 1),
        customerMaxLimit: String(editing.variants?.[0]?.customerMaxOrderQuantity ?? editing.customerMaxOrderQuantity ?? 5),
        merchantMinLimit: String(editing.variants?.[0]?.merchantMinOrderQuantity ?? editing.merchantMinOrderQuantity ?? 10),
        merchantMaxLimit: editing.variants?.[0]?.merchantMaxOrderQuantity == null && editing.merchantMaxOrderQuantity == null
          ? ''
          : String(editing.variants?.[0]?.merchantMaxOrderQuantity ?? editing.merchantMaxOrderQuantity),
        specs: (editing.specifications || []).filter(s => !['ingredients', 'manufactured by', 'marketed by', 'manufacturing place', 'package length', 'package width', 'package height', 'package weight', 'hsn code'].includes(String(s.specificationName || '').toLowerCase())).map(s => ({ name: s.specificationName || '', value: s.specificationValue || '' })),
        img: editing.img,
        back: (editing.gallery && editing.gallery[1] && editing.gallery[1].src) || '',
        rows: initialVariants.map(s => ({
          id: s.id,
          sku: s.sku || '',
          stock: String(s.stockQuantity ?? 0),
          active: s.active ?? true,
          availableForSale: s.availableForSale ?? true,
          optionValues: s.optionValues || [],
          l: s.variantName || s.l || '',
          price: String(s.sellingPrice ?? s.price ?? ''),
          old: s.mrp ?? s.old ? String(s.mrp ?? s.old) : '',
        })),
        def: Math.max(
          0,
          initialVariants.findIndex(s => s.defaultVariant || s.l === editing.defSize),
        ),

        howToUse: editing.howToUse || '',
precautions: editing.precautions || '',
storageInstructions: editing.storageInstructions || '',
productFaqs: (editing.productFaqs || []).map(faq => ({
  question: faq.question || '',
  answer: faq.answer || '',
})),
      }
      : {
        name: '',
        cat: '',
        sub: '',
        subOther: '',
        stock: '0',
        outOfStock: false,
        active: true,
        about: '',
        desc: '',
        bullets: '',
        features: [],
        suitableFor: 'All skin types',
        shelfLifeMonths: '24',
        countryOfOrigin: 'India',
        ingredients: '',
        manufacturedBy: '',
        marketedBy: '',
        manufacturingPlace: '',
        productLength: '',
        productWidth: '',
        productHeight: '',
        dimensionUnit: 'cm',
        productWeight: '',
        weightUnit: 'g',
        hsnCode: '',
        codAvailable: true,
        returnable: false,
        returnWindowDays: '7',
        freeDelivery: true,
        customerMinLimit: '1',
        customerMaxLimit: '5',
        merchantMinLimit: '10',
        merchantMaxLimit: '',
        specs: [{ name: '', value: '' }],
        img: '',
        back: '',
        rows: [{ l: '', price: '', old: '', stock: '0', optionValues: [] }],
        def: 0,
        howToUse: '',
precautions: '',
storageInstructions: '',
productFaqs: [],
replaceable: false,
replacementWindowDays: '7',
      },
  )

  const [er, setEr] = useState({})
  const [busy, setBusy] = useState(false)
  const [categories, setCategories] = useState([])
  const [categoryLoadError, setCategoryLoadError] = useState('')
  const [categoryLoaded, setCategoryLoaded] = useState(false)
  const [subcategories, setSubcategories] = useState([])
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(false)
  const [subcategoryLoadError, setSubcategoryLoadError] = useState('')
  const [imageFiles, setImageFiles] = useState({ img: null, back: [] })
  const [existingImages, setExistingImages] = useState([])
  const [galleryPreviews, setGalleryPreviews] = useState([])
  const [previewImage, setPreviewImage] = useState(null)

  const [variantAttributes, setVariantAttributes] = useState([])
  const [allVariantAttributes, setAllVariantAttributes] = useState([])
  const [sizeValues, setSizeValues] = useState([''])
  const [finishValues, setFinishValues] = useState([''])
  const [subvariantValues, setSubvariantValues] = useState([{
    optionValue: '',
    colorCode: '#ffffff',
    imageUrl: '',
    imageFile: null,
    imagePreview: '',
  }])
  const [variantAttributesLoading, setVariantAttributesLoading] = useState(false)
  const [variantAttributesLoadError, setVariantAttributesLoadError] = useState('')
  const [variantAttributeConfigError, setVariantAttributeConfigError] = useState('')
  const [variantAttributeConfigOpen, setVariantAttributeConfigOpen] = useState(false)
  const [newVariantAttribute, setNewVariantAttribute] = useState({
    attributeName: '',
    inputType: 'SELECT',
    required: false,
    displayOrder: 0,
  })
  const [selectedAttributeIds, setSelectedAttributeIds] = useState([])
  const [attributeOptions, setAttributeOptions] = useState({})
  const [variantMode, setVariantMode] = useState(false)
  const [useVariantAttributes, setUseVariantAttributes] = useState(false)
  const [guidedVariantMode, setGuidedVariantMode] = useState(false)
  const [variantsGenerated, setVariantsGenerated] = useState(false)
  const [hasGeneratedCombinations, setHasGeneratedCombinations] = useState(false)
  const [simpleSku, setSimpleSku] = useState('')
  const [simplePrice, setSimplePrice] = useState('')
  const [simpleMrp, setSimpleMrp] = useState('')
  const hydratedVariantOptionsFor = useRef(null)
  const hasRequiredVariantAttributes = variantAttributes.some(attribute => attribute.required)
  const variantStockTotal = f.rows.reduce((total, row) => {
    const stock = Number(row.stock)
    return Number.isFinite(stock) && stock > 0 ? total + stock : total
  }, 0)

  useEffect(() => {
    if (!id || id === 'new') return

    getCatalogueProductApi(id)
      .then(setEditing)
      .catch(() => setEditing(null))
      .finally(() => setEditLoading(false))
  }, [id])

  useEffect(() => {
    if (!editing) return

    const variants = editing.variants || []
    setHasGeneratedCombinations(variants.length > 0)
    const def = Math.max(0, variants.findIndex(x => x.defaultVariant))
    const selected = variants[def] || variants[0] || {}
    const main = (editing.images || []).find(x => x.imageType === 'MAIN')

    const savedSpecs = Object.fromEntries(
      (editing.specifications || []).map(spec => [
        String(spec.specificationName || '').toLowerCase(),
        spec.specificationValue || '',
      ]),
    )

    const readSpec = name => savedSpecs[name.toLowerCase()] || ''

    const readNumberAndUnit = name => {
      const match = readSpec(name).match(/^\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\s*$/)
      return match ? { value: match[1], unit: match[2] || '' } : { value: '', unit: '' }
    }

    const lengthSpec = readNumberAndUnit('Package length')
    const widthSpec = readNumberAndUnit('Package width')
    const heightSpec = readNumberAndUnit('Package height')
    const weightSpec = readNumberAndUnit('Package weight')

    setF(x => ({
      ...x,
      name: editing.name || '',
      cat: String(editing.categoryId || x.cat),
      sub: editing.subcategoryId ? String(editing.subcategoryId) : '',
      about: editing.about || '',
      desc: editing.description || '',
        features: (editing.features || editing.bullets || []).map((item, index) => ({
    featureText: typeof item === 'string'
      ? item
      : item.featureText || item.bulletText || '',
    displayOrder: item.displayOrder ?? index,
  })),
      suitableFor: editing.suitableFor || 'All skin types',
      shelfLifeMonths: editing.shelfLifeMonths ? String(editing.shelfLifeMonths) : '24',
      countryOfOrigin: editing.countryOfOrigin || 'India',
      codAvailable: editing.codAvailable ?? true,
      ingredients: editing.ingredients || readSpec('Ingredients'),
      manufacturedBy: editing.manufacturedBy || readSpec('Manufactured by'),
      marketedBy: editing.marketedBy || readSpec('Marketed by'),
      manufacturingPlace: editing.manufacturingPlace || readSpec('Manufacturing place'),
      productLength: editing.productLength ? String(editing.productLength) : lengthSpec.value,
      productWidth: editing.productWidth ? String(editing.productWidth) : widthSpec.value,
      productHeight: editing.productHeight ? String(editing.productHeight) : heightSpec.value,
      dimensionUnit: editing.dimensionUnit || lengthSpec.unit || widthSpec.unit || heightSpec.unit || 'cm',
      productWeight: editing.productWeight ? String(editing.productWeight) : weightSpec.value,
      weightUnit: editing.weightUnit || weightSpec.unit || 'g',
      hsnCode: editing.hsnCode || readSpec('HSN code'),
      returnable: editing.returnable ?? false,
      returnWindowDays: editing.returnWindowDays ? String(editing.returnWindowDays) : '7',
      freeDelivery: editing.freeDelivery ?? true,
      customerMinLimit: String(selected.customerMinOrderQuantity ?? editing.customerMinOrderQuantity ?? 1),
      customerMaxLimit: String(selected.customerMaxOrderQuantity ?? editing.customerMaxOrderQuantity ?? 5),
      merchantMinLimit: String(selected.merchantMinOrderQuantity ?? editing.merchantMinOrderQuantity ?? 10),
      merchantMaxLimit: selected.merchantMaxOrderQuantity == null && editing.merchantMaxOrderQuantity == null
        ? ''
        : String(selected.merchantMaxOrderQuantity ?? editing.merchantMaxOrderQuantity),
      stock: String(selected.stockQuantity ?? editing.stockQuantity ?? 0),
      outOfStock: editing.availableForSale === false ||
        (variants.length > 0 && variants.every(v => v.availableForSale === false)),
      active: editing.active ?? true,
      img: editing.imageUrl || main?.imageUrl || '',
      rows: variants.map(v => ({
        id: v.id,
        sku: v.sku || '',
        l: v.variantName || '',
        price: String(v.sellingPrice || ''),
        old: v.mrp == null ? '' : String(v.mrp),
        stock: String(v.stockQuantity ?? 0),
        active: v.active ?? true,
        availableForSale: v.availableForSale ?? true,
        optionValues: (v.optionValues || []).map(option => ({
          subcategoryAttributeId: option.subcategoryAttributeId,
          attributeCode: option.attributeCode || '',
          optionValue: option.optionValue || option.optionLabel || '',
        })),
      })),
      def,
      howToUse: editing.howToUse || '',
precautions: editing.precautions || '',
storageInstructions: editing.storageInstructions || '',
productFaqs: (editing.productFaqs || []).map(faq => ({
  question: faq.question || '',
  answer: faq.answer || '',
})),
replaceable: editing.replaceable ?? false,
replacementWindowDays: editing.replacementWindowDays
  ? String(editing.replacementWindowDays)
  : '7',
      specs: (editing.specifications || [])
        .filter(s => !['ingredients', 'manufactured by', 'marketed by', 'manufacturing place', 'package length', 'package width', 'package height', 'package weight', 'hsn code'].includes(String(s.specificationName || '').toLowerCase()))
        .map(s => ({ name: s.specificationName || '', value: s.specificationValue || '' })),
    }))

    setExistingImages(editing.images || [])
    setGalleryPreviews([])
    
  }, [editing])

  useEffect(() => {
    if (!editing) return
    const variants = editing.variants || []
    const hasVariants = editing.hasVariants ?? variants.length > 0
    setVariantMode(Boolean(hasVariants))
    setSimpleSku(editing.sku || '')
    setSimplePrice(editing.sellingPrice == null ? '' : String(editing.sellingPrice))
    setSimpleMrp(editing.mrp == null ? '' : String(editing.mrp))

    const savedOptions = editing.attributeOptions || []
    const selected = [...new Set(savedOptions.map(x => String(x.subcategoryAttributeId)))]
    setSelectedAttributeIds(selected)
    const hasOptionVariants = savedOptions.length > 0 ||
      variants.some(variant => (variant.optionValues || []).length > 0)
    setUseVariantAttributes(hasOptionVariants)
    setGuidedVariantMode(hasOptionVariants)
    setVariantsGenerated(variants.some(variant => (variant.optionValues || []).length > 0))
    setAttributeOptions(savedOptions.reduce((all, option) => {
      const key = String(option.subcategoryAttributeId)
      all[key] = [...(all[key] || []), {
        optionValue: option.optionValue || '',
        optionLabel: option.optionLabel || '',
        colorCode: option.colorCode || '',
        imageUrl: option.imageUrl || '',
        imageFile: null,
        imagePreview: '',
      }]
      return all
    }, {}))
  }, [editing])

  useEffect(() => {
    getCategoriesApi()
      .then(data => {
        setCategories(data || [])
      })
      .catch(e => setCategoryLoadError(e.message || 'Could not load categories.'))
      .finally(() => setCategoryLoaded(true))
  }, [])

  useEffect(() => {
    if (!/^\d+$/.test(String(f.cat || ''))) {
      setSubcategories([])
      setSubcategoryLoadError('')
      setSubcategoriesLoading(false)
      return
    }

    let cancelled = false
    setSubcategoriesLoading(true)
    setSubcategoryLoadError('')
    getSubcategoriesApi(f.cat)
      .then(data => {
        if (!cancelled) setSubcategories(data || [])
      })
      .catch(e => {
        if (!cancelled) {
          setSubcategories([])
          setSubcategoryLoadError(e.message || 'Could not load subcategories.')
        }
      })
      .finally(() => {
        if (!cancelled) setSubcategoriesLoading(false)
      })
    return () => { cancelled = true }
  }, [f.cat])

  useEffect(() => {
    if (!f.sub) {
      setVariantAttributes([])
      setAllVariantAttributes([])
      setSelectedAttributeIds([])
      setVariantAttributesLoadError('')
      setVariantAttributesLoading(false)
      return
    }

    let cancelled = false
    setVariantAttributes([])
    setVariantAttributesLoadError('')
    setVariantAttributesLoading(true)
    getSubcategoryVariantAttributesApi(f.sub, true)
      .then(data => {
        if (cancelled) return
        const allRows = (data || []).map(attribute => ({ ...attribute, delete: false }))
        const activeRows = allRows.filter(attribute => attribute.active !== false)
        setAllVariantAttributes(allRows)
        setVariantAttributes(activeRows)
        if (activeRows.some(attribute => attribute.required)) {
          if (!editing) setVariantMode(true)
          setUseVariantAttributes(true)
          setGuidedVariantMode(true)
        }
        setNewVariantAttribute(current => current.attributeName
          ? current
          : { ...current, displayOrder: allRows.length })
        setSelectedAttributeIds(current =>
          current.filter(key => activeRows.some(attribute => variantAttributeKey(attribute) === String(key))))
      })
      .catch(e => {
        if (!cancelled) {
          setVariantAttributes([])
          setAllVariantAttributes([])
          setVariantAttributesLoadError(e.message || 'Could not load variant attributes.')
        }
      })
      .finally(() => {
        if (!cancelled) setVariantAttributesLoading(false)
      })
    return () => { cancelled = true }
  }, [f.sub, editing])

  useEffect(() => {
    if (
      !editing ||
      !allVariantAttributes.length ||
      String(hydratedVariantOptionsFor.current) === String(editing.id)
    ) return
    const sizeAttribute = allVariantAttributes.find(attribute =>
      attribute.attributeCode === 'size' || attribute.attributeName?.trim().toLowerCase() === 'size')
    const shadeAttribute = allVariantAttributes.find(attribute =>
      ['shade', 'color'].includes(attribute.attributeCode) ||
      ['shade', 'color'].includes(attribute.attributeName?.trim().toLowerCase()))
    const options = editing.attributeOptions || []

    if (sizeAttribute) {
      const savedSizes = options
        .filter(option => String(option.subcategoryAttributeId) === String(sizeAttribute.id))
        .map(option => option.optionValue)
        .filter(Boolean)
      if (savedSizes.length) setSizeValues(savedSizes)
    }

    if (shadeAttribute) {
      const savedShades = options
        .filter(option => String(option.subcategoryAttributeId) === String(shadeAttribute.id))
        .map(option => ({
          optionValue: option.optionValue || '',
          colorCode: option.colorCode || '#ffffff',
          imageUrl: option.imageUrl || '',
          imageFile: null,
          imagePreview: '',
        }))
      if (savedShades.length) setSubvariantValues(savedShades)
    }
    hydratedVariantOptionsFor.current = editing.id
  }, [editing, allVariantAttributes])

  const updateVariantAttribute = (key, changes) => {
    const attribute = allVariantAttributes.find(item => variantAttributeKey(item) === String(key))
    if (!attribute) return
    const updated = { ...attribute, ...changes }
    setAllVariantAttributes(current => current.map(item =>
      variantAttributeKey(item) === String(key) ? updated : item))
    setVariantAttributes(current => {
      const next = current.filter(item => variantAttributeKey(item) !== String(key))
      return updated.active !== false && !updated.delete
        ? [...next, updated].sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0))
        : next
    })
    if (updated.active === false || updated.delete) {
      setVariantsGenerated(false)
      setSelectedAttributeIds(current => current.filter(value => String(value) !== String(key)))
      setF(current => ({
        ...current,
        rows: current.rows.map(row => ({
          ...row,
          optionValues: (row.optionValues || []).filter(option =>
            !belongsToVariantAttribute(option, updated)),
        })),
      }))
    } else if (changes.inputType === 'COLOR') {
      setUseVariantAttributes(true)
      setSelectedAttributeIds(current =>
        current.some(value => String(value) === String(key)) ? current : [...current, String(key)])
    }
    setVariantAttributeConfigError('')
  }

  const addVariantAttribute = () => {
    if (!f.sub) return
    const attributeName = newVariantAttribute.attributeName.trim()
    const attributeCode = attributeCodeFromName(attributeName)
    if (!attributeName || !attributeCode) {
      setVariantAttributeConfigError('Enter an attribute name using letters or numbers.')
      return
    }
    if (allVariantAttributes.some(attribute =>
      attribute.attributeCode === attributeCode && !attribute.delete)) {
      setVariantAttributeConfigError(`The attribute "${attributeName}" already exists. Reactivate it instead.`)
      return
    }

    const attribute = {
      id: null,
      attributeCode,
      attributeName,
      inputType: newVariantAttribute.inputType,
      required: Boolean(newVariantAttribute.required),
      displayOrder: Number(newVariantAttribute.displayOrder) || 0,
      active: true,
      delete: false,
    }
    const key = variantAttributeKey(attribute)
    setAllVariantAttributes(current => [...current, attribute])
    setVariantAttributes(current => [...current, attribute])
    setUseVariantAttributes(true)
    setVariantsGenerated(false)
    setSelectedAttributeIds(current => [...current, key])
    setNewVariantAttribute({
      attributeName: '',
      inputType: 'SELECT',
      required: false,
      displayOrder: allVariantAttributes.length + 1,
    })
    setVariantAttributeConfigError('')
  }

  const deleteVariantAttribute = key => {
    const attribute = allVariantAttributes.find(item => variantAttributeKey(item) === String(key))
    if (!attribute || !window.confirm(`Permanently remove "${attribute.attributeName}" when this product is added?`)) return

    if (attribute.id == null) {
      setVariantsGenerated(false)
      setAllVariantAttributes(current => current.filter(item => variantAttributeKey(item) !== String(key)))
      setVariantAttributes(current => current.filter(item => variantAttributeKey(item) !== String(key)))
      setSelectedAttributeIds(current => current.filter(value => String(value) !== String(key)))
      setAttributeOptions(current => {
        const next = { ...current }
        delete next[String(key)]
        return next
      })
      setF(current => ({
        ...current,
        rows: current.rows.map(row => ({
          ...row,
          optionValues: (row.optionValues || []).filter(option =>
            option.attributeCode !== attribute.attributeCode),
        })),
      }))
    } else {
      updateVariantAttribute(key, { active: false, delete: true })
    }
  }

  const set = key => value => {
    setF(x => ({ ...x, [key]: value?.target ? value.target.value : value }))
  }

  const setRow = (i, key, value) => {
    setF(x => ({
      ...x,
      rows: x.rows.map((r, j) => j === i ? { ...r, [key]: value } : r),
    }))
  }

  const setAttributeOptionsFor = (attributeId, options) => {
    setAttributeOptions(current => ({ ...current, [String(attributeId)]: options }))
    setVariantsGenerated(false)
  }

  const addAttributeOption = attributeId => {
    setVariantsGenerated(false)
    const key = String(attributeId)
    setAttributeOptions(current => ({
      ...current,
      [key]: [...(current[key] || []), {
        optionValue: '',
        optionLabel: '',
        colorCode: '',
        imageUrl: '',
        imageFile: null,
        imagePreview: '',
      }],
    }))
  }

  const updateAttributeOption = (attributeId, index, field, value) => {
    if (field === 'optionValue' || field === 'optionLabel') setVariantsGenerated(false)
    const key = String(attributeId)
    setAttributeOptions(current => ({
      ...current,
      [key]: (current[key] || []).map((option, i) =>
        i === index ? { ...option, [field]: value } : option),
    }))
  }

  const pickAttributeOptionImage = async (attributeId, index, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      notify('Option image must be 5 MB or smaller.')
      return
    }

    try {
      const imagePreview = await readImg(file)
      updateAttributeOption(attributeId, index, 'imageFile', file)
      updateAttributeOption(attributeId, index, 'imagePreview', imagePreview)
    } catch {
      notify('Could not read the option image.')
    }
  }

  const generateVariantCombinations = () => {
    const selected = variantAttributes.filter(attribute =>
      selectedAttributeIds.includes(variantAttributeKey(attribute)))
    if (!selected.length) {
      notify('Select at least one variant attribute.')
      return
    }

    const lists = selected.map(attribute =>
      (attributeOptions[variantAttributeKey(attribute)] || []).filter(option => option.optionValue.trim()))

    if (lists.some(options => !options.length)) {
      notify('Add at least one option for every selected attribute.')
      return
    }

    const combinations = lists.reduce((result, options) =>
      result.flatMap(existing => options.map(option => [...existing, option])), [[]])

    const currentRows = f.rows
    const nextRows = combinations.map(combination => {
      const optionValues = combination.map((option, index) => ({
        subcategoryAttributeId: selected[index].id ?? null,
        attributeCode: selected[index].attributeCode,
        optionValue: option.optionValue.trim(),
      }))
      const label = combination.map(option => option.optionLabel.trim() || option.optionValue.trim()).join(' / ')
      const previous = currentRows.find(row =>
        (row.optionValues || []).length > 0 &&
        row.optionValues.every(old => optionValues.some(value =>
          ((old.subcategoryAttributeId != null && value.subcategoryAttributeId != null)
            ? Number(old.subcategoryAttributeId) === Number(value.subcategoryAttributeId)
            : old.attributeCode === value.attributeCode) &&
          String(old.optionValue || '').toLowerCase() === value.optionValue.toLowerCase())))

      return previous ? { ...previous, l: label, optionValues } : {
        l: label,
        price: '',
        old: '',
        stock: '0',
        active: true,
        availableForSale: true,
        optionValues,
      }
    })

    setF(current => ({ ...current, rows: nextRows, def: Math.min(current.def, nextRows.length - 1) }))
    setVariantsGenerated(true)
    notify(`${nextRows.length} variant combination${nextRows.length === 1 ? '' : 's'} generated.`)
  }

  useEffect(() => {
    if (editing) return
    const selectedCat = categories.find(c => String(c.id) === String(f.cat))
    const selectedSub = subcategories.find(s => String(s.id) === String(f.sub))
    const isMakeup = /makeup|lipstick|foundation|blush|eyeshadow|concealer/i.test(
      `${selectedCat?.name || ''} ${selectedSub?.name || ''}`
    )
    if (isMakeup) {
      selectProductType('variantOptions')
    }
  }, [f.cat, f.sub, categories, subcategories])

  const selectProductType = type => {
    const useAttributes = type === 'variantOptions'
    const sameMode = type === 'simple'
      ? !variantMode
      : variantMode && useVariantAttributes === useAttributes &&
      guidedVariantMode === useAttributes
    setVariantMode(type !== 'simple')
    setUseVariantAttributes(useAttributes)
    setGuidedVariantMode(useAttributes)
    if (!sameMode) setVariantsGenerated(false)
    if (!useAttributes) {
      setSelectedAttributeIds([])
      setF(current => ({
        ...current,
        rows: current.rows.map(row => ({ ...row, optionValues: [] })),
      }))
    } else if (!sameMode) {
      setSelectedAttributeIds([])
      setVariantAttributeConfigOpen(true)
    }
  }

  const updateSizeValue = (index, value) => {
    setSizeValues(current => current.map((item, i) => i === index ? value : item))
    setVariantsGenerated(false)
  }

  const addSizeValue = () => {
    setSizeValues(current => [...current, ''])
    setVariantsGenerated(false)
  }

  const FINISH_SUBCATEGORIES = [
    'foundation',
    'lipstick',
    'lip gloss',
    'nail polish',
    'eyeshadow',
    'blush',
    'compact',
  ]
  const selectedSubcategoryName = (
    subcategories.find(s => String(s.id) === String(f.sub))?.name || ''
  ).trim().toLowerCase()
  const supportsFinish = FINISH_SUBCATEGORIES.includes(selectedSubcategoryName)
  const updateFinishValue = (index, value) =>
    setFinishValues(current => current.map((item, i) => i === index ? value : item))
  const addFinishValue = () =>
    setFinishValues(current => [...current, ''])
  const removeFinishValue = index =>
    setFinishValues(current => current.length > 1 ? current.filter((_, i) => i !== index) : [''])
  const removeSizeValue = index => {
    setSizeValues(current => current.filter((_, i) => i !== index))
    setVariantsGenerated(false)
  }

  const updateSubvariantValue = (index, field, value) => {
    setSubvariantValues(current => current.map((item, i) =>
      i === index ? { ...item, [field]: value } : item))
    const shadeAttribute = allVariantAttributes.find(attribute =>
      attribute.attributeCode === 'shade' ||
      attribute.attributeCode === 'color' ||
      ['shade', 'color'].includes(attribute.attributeName?.trim().toLowerCase()))
    if (shadeAttribute) {
      const key = variantAttributeKey(shadeAttribute)
      setAttributeOptions(current => ({
        ...current,
        [key]: (current[key] || []).map((option, i) =>
          i === index ? { ...option, [field]: value } : option),
      }))
    }
    if (field === 'optionValue') setVariantsGenerated(false)
  }

  const addSubvariantValue = () => {
    setSubvariantValues(current => [...current, {
      optionValue: '',
      colorCode: '#ffffff',
      imageUrl: '',
      imageFile: null,
      imagePreview: '',
    }])
    setVariantsGenerated(false)
  }

  const removeSubvariantValue = index => {
    setSubvariantValues(current => current.filter((_, i) => i !== index))
    setVariantsGenerated(false)
  }

  const addPresetShades = presets => {
    if (!Array.isArray(presets) || !presets.length) return
    setSubvariantValues(current => {
      const existingNames = new Set(
        current.map(item => String(item.optionValue || '').trim().toLowerCase()).filter(Boolean)
      )
      const base = current.filter(item => String(item.optionValue || '').trim() !== '')
      const additions = presets
        .filter(preset => preset?.shadeName && !existingNames.has(preset.shadeName.trim().toLowerCase()))
        .map(preset => ({
          optionValue: preset.shadeName.trim(),
          colorCode: preset.hexCode || '#ffffff',
          imageUrl: '',
          imageFile: null,
          imagePreview: '',
        }))
      const merged = [...base, ...additions]
      return merged.length ? merged : current
    })
    setVariantsGenerated(false)
  }

  const pickSubvariantImage = async (index, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      notify('Subvariant image must be 5 MB or smaller.')
      return
    }

    try {
      const imagePreview = await readImg(file)
      updateSubvariantValue(index, 'imageFile', file)
      updateSubvariantValue(index, 'imageFileName', file.name)
      updateSubvariantValue(index, 'imagePreview', imagePreview)
    } catch {
      notify('Could not read the subvariant image.')
    }
  }

  const generateSubvariantCombinations = () => {
    if (variantAttributesLoading) {
      notify('Wait for the subcategory options to finish loading.')
      return
    }

    const sizes = sizeValues.map(value => cleanText(value))
    const shades = subvariantValues.map(value => ({
      ...value,
      optionValue: cleanText(value.optionValue),
    }))
    const finishes = supportsFinish
      ? finishValues.map(value => cleanText(value)).filter(Boolean)
      : []
    if (sizes.some(value => !value) || shades.some(value => !value.optionValue)) {
      notify('Enter a value for every size and subvariant before generating.')
      return
    }
    if (new Set(sizes.map(value => value.toLowerCase())).size !== sizes.length) {
      notify('Size values must be unique.')
      return
    }
    if (new Set(shades.map(value => value.optionValue.toLowerCase())).size !== shades.length) {
      notify('Subvariant names must be unique.')
      return
    }
    if (new Set(finishes.map(value => value.toLowerCase())).size !== finishes.length) {
      notify('Finish values must be unique.')
      return
    }

    const definitions = [...allVariantAttributes]
    const upsertDefinition = (code, name, inputType, displayOrder, aliases = []) => {
      const index = definitions.findIndex(attribute =>
        [code, ...aliases].includes(String(attribute.attributeCode || '').toLowerCase()) ||
        [name.toLowerCase(), ...aliases].includes(String(attribute.attributeName || '').trim().toLowerCase()))
      const previous = index < 0 ? null : definitions[index]
      const definition = {
        ...(previous || {}),
        id: previous?.id ?? null,
        attributeCode: previous?.attributeCode || code,
        attributeName: name,
        inputType,
        required: true,
        displayOrder,
        active: true,
        delete: false,
      }
      if (index < 0) definitions.push(definition)
      else definitions[index] = definition
      return definition
    }

    const sizeAttribute = upsertDefinition('size', 'Size', 'TEXT', 0)
    const shadeAttribute = upsertDefinition('shade', 'Shade', 'COLOR', 1, ['color'])
    const finishAttribute = supportsFinish && finishes.length
      ? upsertDefinition('finish', 'Finish', 'SELECT', 2, ['finishtype', 'texture'])
      : null

    const sizeKey = variantAttributeKey(sizeAttribute)
    const shadeKey = variantAttributeKey(shadeAttribute)
    const finishKey = finishAttribute ? variantAttributeKey(finishAttribute) : null

    const sizeOptions = sizes.map((optionValue, index) => ({
      optionValue,
      optionLabel: '',
      colorCode: '',
      imageUrl: '',
      imageFile: null,
      imagePreview: '',
      displayOrder: index,
      active: true,
    }))
    const shadeOptions = shades.map((option, index) => ({
      ...option,
      optionLabel: '',
      displayOrder: index,
      active: true,
    }))
    const finishOptionsList = finishes.map((optionValue, index) => ({
      optionValue,
      optionLabel: '',
      colorCode: '',
      imageUrl: '',
      imageFile: null,
      imagePreview: '',
      displayOrder: index,
      active: true,
    }))

    const combinations = sizes.flatMap(size => shades.flatMap(shade =>
      finishes.length && finishAttribute
        ? finishes.map(finish => ({
          label: `${size} / ${shade.optionValue} / ${finish}`,
          optionValues: [
            {
              subcategoryAttributeId: sizeAttribute.id,
              attributeCode: sizeAttribute.attributeCode,
              optionValue: size,
            },
            {
              subcategoryAttributeId: shadeAttribute.id,
              attributeCode: shadeAttribute.attributeCode,
              optionValue: shade.optionValue,
            },
            {
              subcategoryAttributeId: finishAttribute.id,
              attributeCode: finishAttribute.attributeCode,
              optionValue: finish,
            },
          ],
        }))
        : [{
          label: `${size} / ${shade.optionValue}`,
          optionValues: [
            {
              subcategoryAttributeId: sizeAttribute.id,
              attributeCode: sizeAttribute.attributeCode,
              optionValue: size,
            },
            {
              subcategoryAttributeId: shadeAttribute.id,
              attributeCode: shadeAttribute.attributeCode,
              optionValue: shade.optionValue,
            },
          ],
        }]
    ))
    const combinationKey = row => {
      const options = row.optionValues || []
      if (!options.length) return String(row.l || '').trim().toLowerCase()
      return options.map(option => {
        const attribute = option.subcategoryAttributeId != null
          ? `id:${option.subcategoryAttributeId}`
          : `code:${String(option.attributeCode || '').toLowerCase()}`
        return `${attribute}:${String(option.optionValue || '').trim().toLowerCase()}`
      }).sort().join('|')
    }
    const previousDefault = f.rows[f.def] || {}
    const previousDefaultKey = combinationKey(previousDefault)
    const rows = combinations.map(combination => {
      const previous = f.rows.find(row => {
        const oldOptions = row.optionValues || []
        if (!oldOptions.length) {
          return String(row.l || '').trim().toLowerCase() === combination.label.toLowerCase()
        }
        return oldOptions.length === combination.optionValues.length &&
          oldOptions.every(old => combination.optionValues.some(value =>
            ((old.subcategoryAttributeId != null && value.subcategoryAttributeId != null)
              ? Number(old.subcategoryAttributeId) === Number(value.subcategoryAttributeId)
              : String(old.attributeCode || '').toLowerCase() === String(value.attributeCode || '').toLowerCase()) &&
            String(old.optionValue || '').trim().toLowerCase() === value.optionValue.toLowerCase()))
      })
      return previous
        ? { ...previous, l: combination.label, optionValues: combination.optionValues }
        : {
          l: combination.label,
          sku: '',
          price: '',
          old: '',
          stock: '0',
          active: true,
          availableForSale: true,
          optionValues: combination.optionValues,
        }
    })
    const defaultIndex = rows.findIndex(row =>
      (previousDefault.id != null && Number(row.id) === Number(previousDefault.id)) ||
      combinationKey(row) === previousDefaultKey ||
      (!(previousDefault.optionValues || []).length &&
        String(row.l || '').trim().toLowerCase() === String(previousDefault.l || '').trim().toLowerCase()))

    setAllVariantAttributes(definitions)
    setVariantAttributes(definitions.filter(attribute => attribute.active !== false && !attribute.delete))
    const selectedKeys = finishKey ? [sizeKey, shadeKey, finishKey] : [sizeKey, shadeKey]
    setSelectedAttributeIds(selectedKeys)
    setAttributeOptions(current => ({
      ...current,
      [sizeKey]: sizeOptions,
      [shadeKey]: shadeOptions,
      ...(finishKey ? { [finishKey]: finishOptionsList } : {}),
    }))
    setF(current => ({
      ...current,
      rows,
      def: defaultIndex >= 0 ? defaultIndex : 0,
    }))
    setUseVariantAttributes(true)
    setGuidedVariantMode(true)
    setVariantsGenerated(true)
    setHasGeneratedCombinations(true)
    notify(`${rows.length} variant combination${rows.length === 1 ? '' : 's'} generated.`)
  }

  const pick = key => async e => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    if (key === 'img') {
      const file = files[0]
      if (file.size > 5 * 1024 * 1024) {
        notify('Main image must be 5 MB or smaller.')
        e.target.value = ''
        return
      }

      const preview = await readImg(file)
      setImageFiles(x => ({ ...x, img: file }))
      setF(x => ({ ...x, img: preview }))
      return
    }

    const validFiles = files.filter(file => file.size <= 5 * 1024 * 1024)

    if (validFiles.length !== files.length) {
      notify('Some images were skipped because they exceed 5 MB.')
    }

    const previews = await Promise.all(validFiles.map(readImg))
    setImageFiles(x => ({ ...x, back: [...x.back, ...validFiles] }))
    setGalleryPreviews(x => [...x, ...previews])
  }

  const submit = async e => {
    e?.preventDefault?.()

    if (busy) return

    setEr({})

    const errors = {}
    const selectedCategory = categories.find(category => String(category.id) === String(f.cat))
    const selectedSubcategory = subcategories.find(subcategory => String(subcategory.id) === String(f.sub))
    const retainedSubcategoryId = editing &&
      String(editing.subcategoryId || '') === String(f.sub)
      ? editing.subcategoryId
      : null

    const p = {
  ...f,
  name: cleanText(f.name),
  desc: cleanText(f.desc),
  about: cleanText(f.about),
  features: (Array.isArray(f.features) ? f.features : [])
    .map((feature, index) => ({
      featureText: cleanText(feature.featureText),
      displayOrder: index,
    }))
    .filter(feature => feature.featureText),
}

    errors.name = rules.text(p.name, 3, 'Product name')
    errors.desc = rules.text(p.desc, 20, 'Description')

    if (!/^\d+$/.test(String(f.cat || '')) || !selectedCategory) {
      errors.cat = 'Select a category from the list.'
    }
    if (f.sub && !selectedSubcategory && !retainedSubcategoryId) {
      errors.sub = 'Select a subcategory from the list.'
    }
  

    const rows = f.rows.map(row => ({
      ...row,
      l: cleanText(row.l),
      price: String(row.price || '').trim(),
      old: String(row.old || '').trim(),
    }))

    const showVariantPricing = !useVariantAttributes || variantsGenerated
    const rowErrors = variantMode && showVariantPricing ? rows.map(row => {
      const item = {}
      if (!row.l) item.l = 'Enter a variant name.'
      if (!row.price || Number(row.price) <= 0) item.price = 'Enter a valid price.'
      if (!row.old || Number(row.old) <= 0) item.old = 'Enter a valid MRP.'
      if (row.old && Number(row.old) < Number(row.price)) item.old = 'MRP must be at least the selling price.'
      if (row.stock === '' || Number(row.stock) < 0) item.stock = 'Enter a valid stock quantity.'
      return item
    }) : []

    if (rowErrors.some(x => Object.keys(x).length)) errors.rows = rowErrors

    if (variantMode && showVariantPricing && !rows.length) errors.rows = [{ l: 'Add at least one variant.' }]

    if (variantMode && useVariantAttributes && !variantsGenerated) {
      errors.attributes = 'Generate the attribute combinations before adding the product.'
    }

    if (variantMode && !guidedVariantMode) {
      const missingRequired = (hasRequiredVariantAttributes && !useVariantAttributes) ||
        (useVariantAttributes && variantAttributes.some(attribute =>
          attribute.required && !selectedAttributeIds.includes(variantAttributeKey(attribute))))
      if (missingRequired) errors.attributes = 'Select all required variant attributes.'
    }

    if (!variantMode) {
      if (!simplePrice || Number(simplePrice) <= 0) errors.simplePrice = 'Enter a valid selling price.'
      if (!simpleMrp || Number(simpleMrp) <= 0) errors.simpleMrp = 'Enter a valid MRP.'
      if (simpleMrp && Number(simpleMrp) < Number(simplePrice)) errors.simpleMrp = 'MRP must be at least the selling price.'
      if (f.stock === '' || !Number.isFinite(Number(f.stock)) || Number(f.stock) < 0) {
        errors.stock = 'Enter a valid stock quantity.'
      }
    }

    if (f.returnable && (!f.returnWindowDays || Number(f.returnWindowDays) < 1)) {
      errors.returnWindowDays = 'Enter a valid return window.'
    }

    if (
      f.customerMinLimit &&
      f.customerMaxLimit &&
      Number(f.customerMinLimit) > Number(f.customerMaxLimit)
    ) {
      errors.customerMaxLimit = 'Maximum quantity must be greater than or equal to minimum quantity.'
    }

    if (
      f.merchantMinLimit &&
      f.merchantMaxLimit &&
      Number(f.merchantMinLimit) > Number(f.merchantMaxLimit)
    ) {
      errors.merchantMaxLimit = 'Maximum quantity must be greater than or equal to minimum quantity.'
    }

    if (!editing && !imageFiles.img) {
      errors.img = 'Please upload a main product image.'
    }

    Object.keys(errors).forEach(key => {
      if (!errors[key]) delete errors[key]
    })

    if (Object.keys(errors).length) {
      setEr(errors)
      notify('Please check the highlighted fields.')
      return
    }

    setBusy(true)

    try {
      if (!selectedCategory) throw new Error('Select a category from the list.')

      const uploadedImages = []

      if (imageFiles.img) {
        const uploaded = await uploadProductImageApi(imageFiles.img)

        uploadedImages.push({
          imageUrl: uploaded.url,
          imageLabel: 'Main',
          imageType: 'MAIN',
          displayOrder: 0,
        })
      } else {
        const existingMain = existingImages.find(x => x.imageType === 'MAIN')

        if (existingMain) {
          uploadedImages.push({
            imageUrl: existingMain.imageUrl,
            imageLabel: existingMain.imageLabel || 'Main',
            imageType: 'MAIN',
            displayOrder: 0,
          })
        }
      }

      const galleryFiles = imageFiles.back || []

      for (const file of galleryFiles) {
        const uploaded = await uploadProductImageApi(file)

        uploadedImages.push({
          imageUrl: uploaded.url,
          imageLabel: 'Gallery',
          imageType: 'GALLERY',
          displayOrder: uploadedImages.length,
        })
      }

      if (!galleryFiles.length) {
        existingImages
          .filter(x => x.imageType !== 'MAIN')
          .forEach(image => uploadedImages.push({
            imageUrl: image.imageUrl,
            imageLabel: image.imageLabel || 'Gallery',
            imageType: 'GALLERY',
            displayOrder: uploadedImages.length,
          }))
      }

      const submittedAttributeOptions = []
      if (variantMode && useVariantAttributes) {
        for (const attributeKey of selectedAttributeIds) {
          const attribute = variantAttributes.find(item =>
            variantAttributeKey(item) === String(attributeKey))
          if (!attribute) continue
          const options = attributeOptions[String(attributeKey)] || []
          for (let index = 0; index < options.length; index += 1) {
            const option = options[index]
            const optionValue = option.optionValue.trim()
            if (!optionValue) continue

            let imageUrl = option.imageUrl || null
            if (option.imageFile) {
              const uploaded = await uploadProductImageApi(option.imageFile)
              imageUrl = uploaded.url
            }

            submittedAttributeOptions.push({
              subcategoryAttributeId: attribute.id ?? null,
              attributeCode: attribute.attributeCode,
              optionValue,
              optionLabel: option.optionLabel.trim() || null,
              colorCode: option.colorCode.trim() || null,
              imageUrl,
              displayOrder: index,
              active: true,
            })
          }
        }
      }

      const productSku = variantMode
        ? null
        : (simpleSku.trim() ? simpleSku.trim().slice(0, 80) : generateSku(p.name))
      if (!variantMode && !simpleSku.trim()) setSimpleSku(productSku)

      const request = {
        categoryId: Number(selectedCategory.id),
        subcategoryId: selectedSubcategory
          ? Number(selectedSubcategory.id)
          : retainedSubcategoryId || null,
        brandId: null,
        name: p.name,
about: p.about || null,
description: p.desc,
features: p.features,

        howToUse: cleanText(f.howToUse) || null,
        precautions: cleanText(f.precautions) || null,
        storageInstructions: cleanText(f.storageInstructions) || null,
        productFaqs: (Array.isArray(f.productFaqs) ? f.productFaqs : [])
          .map(faq => ({
            question: cleanText(faq.question),
            answer: cleanText(faq.answer),
          }))
          .filter(faq => faq.question && faq.answer),
        suitableFor: f.suitableFor || 'All skin types',
        shelfLifeMonths: f.shelfLifeMonths ? Number(f.shelfLifeMonths) : 24,
        countryOfOrigin: f.countryOfOrigin || 'India',

        ingredients: f.ingredients.trim() || null,
        manufacturedBy: f.manufacturedBy.trim() || null,
        marketedBy: f.marketedBy.trim() || null,
        manufacturingPlace: f.manufacturingPlace.trim() || null,
        productLength: f.productLength ? Number(f.productLength) : null,
        productWidth: f.productWidth ? Number(f.productWidth) : null,
        productHeight: f.productHeight ? Number(f.productHeight) : null,
        dimensionUnit: f.dimensionUnit || 'cm',
        productWeight: f.productWeight ? Number(f.productWeight) : null,
        weightUnit: f.weightUnit || 'g',
        hsnCode: f.hsnCode.trim() || null,

        codAvailable: Boolean(f.codAvailable),
        returnable: Boolean(f.returnable),
        returnWindowDays: f.returnable && f.returnWindowDays ? Number(f.returnWindowDays) : 0,
        freeDelivery: Boolean(f.freeDelivery),
        replaceable: Boolean(f.replaceable),
replacementWindowDays: f.replaceable
  ? Number(f.replacementWindowDays || 7)
  : 0,
        active: Boolean(f.active),
        availableForSale: !f.outOfStock,
        customerMinOrderQuantity: f.customerMinLimit ? Number(f.customerMinLimit) : 1,
        customerMaxOrderQuantity: f.customerMaxLimit ? Number(f.customerMaxLimit) : 5,
        merchantMinOrderQuantity: f.merchantMinLimit ? Number(f.merchantMinLimit) : 10,
        merchantMaxOrderQuantity: f.merchantMaxLimit ? Number(f.merchantMaxLimit) : null,

        hasVariants: Boolean(variantMode),
        sku: productSku,
        sellingPrice: variantMode ? null : Number(simplePrice),
        mrp: variantMode ? null : Number(simpleMrp),
        stockQuantity: variantMode ? null : Number(f.stock),

        attributeOptions: submittedAttributeOptions,
        variantAttributes: f.sub
          ? allVariantAttributes.map(attribute => ({
            id: attribute.id ?? null,
            attributeCode: attribute.attributeCode,
            attributeName: attribute.attributeName,
            inputType: attribute.inputType,
            required: Boolean(attribute.required),
            displayOrder: Number(attribute.displayOrder) || 0,
            active: attribute.active !== false && !attribute.delete,
            delete: Boolean(attribute.delete),
          }))
          : [],

        variants: variantMode ? rows.map((row, index) => ({
          id: row.id || null,
          sku: row.sku?.trim() ? row.sku.trim().slice(0, 80) : generateSku(p.name, row.l || `VAR-${index + 1}`),
          variantName: row.l,
          netQuantity: (() => {
            const match = row.l.match(/^\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)\s*$/)
            return match && Number(match[1]) > 0 ? Number(match[1]) : null
          })(),
          quantityUnit: (() => {
            const match = row.l.match(/^\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)\s*$/)
            return match && Number(match[1]) > 0 ? match[2] : null
          })(),
          sellingPrice: Number(row.price),
          mrp: Number(row.old),
          stockQuantity: Number(row.stock || 0),
          customerMinOrderQuantity: f.customerMinLimit ? Number(f.customerMinLimit) : 1,
          customerMaxOrderQuantity: f.customerMaxLimit ? Number(f.customerMaxLimit) : 5,
          merchantMinOrderQuantity: f.merchantMinLimit ? Number(f.merchantMinLimit) : 10,
          merchantMaxOrderQuantity: f.merchantMaxLimit ? Number(f.merchantMaxLimit) : null,
          defaultVariant: index === f.def,
          active: row.active ?? true,
          availableForSale: row.availableForSale ?? true,
          optionValues: useVariantAttributes ? (row.optionValues || []).map(option => ({
            subcategoryAttributeId: option.subcategoryAttributeId ?? null,
            attributeCode: option.attributeCode || '',
            optionValue: option.optionValue,
          })) : [],
        })) : [],

        images: uploadedImages,

        specifications: f.specs
          .filter(s => s.name.trim() && s.value.trim())
          .map((s, index) => ({
            specificationName: s.name.trim(),
            specificationValue: s.value.trim(),
            displayOrder: index,
          })),
      }

      if (editing) {
        await updateCatalogueProductApi(editing.id, request)
      } else {
        await createCatalogueProductApi(request)
      }

      notify(`${p.name} ${editing ? 'updated' : 'added'} successfully${!f.active ? ' and disabled' : f.outOfStock ? ' and marked out of stock' : ''}.`)
      go(productBase)
    } catch (e) {
      notify(e.message || 'Could not add product')
    } finally {
      setBusy(false)
    }
  }

  const rowErr = (i, k) => er.rows && er.rows[i] && er.rows[i][k]

  const inp =
    'mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40'

  if (editLoading) {
    return (
      <div className="py-12 text-center text-sm text-gray-500">
        Loading product...
      </div>
    )
  }

  if (id && id !== 'new' && !editing) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-red-600">Could not load this product.</p>
        <Link to={productBase} className="mt-3 inline-block text-sm text-primary">
          Back to products
        </Link>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={submit} className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {editing ? 'Edit product' : 'Add product'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Add product information, pricing, stock and images.
          </p>
        </div>
        <Link to={productBase} className="text-sm font-medium text-primary">
          Back to products
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">

          <BasicInfoSection
            f={f}
            set={set}
            setF={setF}
            er={er}
            categoryLoaded={categoryLoaded}
            categories={categories}
            categoryLoadError={categoryLoadError}
            subcategories={subcategories}
            subcategoriesLoading={subcategoriesLoading}
            subcategoryLoadError={subcategoryLoadError}
            setUseVariantAttributes={setUseVariantAttributes}
            setSelectedAttributeIds={setSelectedAttributeIds}
            setAttributeOptions={setAttributeOptions}
          />

          <DescriptionSection
            f={f}
            set={set}
            er={er}
            inp={inp}
          />

          <OrderLimitsSection
            f={f}
            set={set}
            er={er}
          />

          <DeliveryAndReturnsSection
            f={f}
            set={set}
            setF={setF}
            er={er}
            inp={inp}
          />

          <AdditionalSpecsSection
            f={f}
            setF={setF}
            inp={inp}
          />

          <ProductKnowledgeSection
            f={f}
            setF={setF}
            inp={inp}
          />

          <ManufacturerDetailsSection
            f={f}
            set={set}
            er={er}
          />

          <ProductTypeSection
            variantMode={variantMode}
            useVariantAttributes={useVariantAttributes}
            selectProductType={selectProductType}
            simpleSku={simpleSku}
            setSimpleSku={setSimpleSku}
            simpleMrp={simpleMrp}
            setSimpleMrp={setSimpleMrp}
            simplePrice={simplePrice}
            setSimplePrice={setSimplePrice}
            er={er}
          />

          {variantMode && guidedVariantMode && (
            <GuidedVariantsSection
              er={er}
              variantAttributesLoadError={variantAttributesLoadError}
              variantAttributesLoading={variantAttributesLoading}
              sizeValues={sizeValues}
              updateSizeValue={updateSizeValue}
              removeSizeValue={removeSizeValue}
              addSizeValue={addSizeValue}
              subvariantValues={subvariantValues}
              updateSubvariantValue={updateSubvariantValue}
              removeSubvariantValue={removeSubvariantValue}
              pickSubvariantImage={pickSubvariantImage}
              addSubvariantValue={addSubvariantValue}
              generateSubvariantCombinations={generateSubvariantCombinations}
              variantsGenerated={variantsGenerated}
              f={f}
              inp={inp}
              setGuidedVariantMode={setGuidedVariantMode}
              supportsFinish={supportsFinish}
              selectedSubcategoryName={selectedSubcategoryName}
              addPresetShades={addPresetShades}
              finishValues={finishValues}
              updateFinishValue={updateFinishValue}
              removeFinishValue={removeFinishValue}
              addFinishValue={addFinishValue}
              assetUrl={assetUrl}
            />
          )}

          {variantMode && useVariantAttributes && !guidedVariantMode && (
            <AttributeMatrixSection
              er={er}
              variantAttributesLoadError={variantAttributesLoadError}
              variantAttributeConfigError={variantAttributeConfigError}
              f={f}
              canManageVariantAttributes={canManageVariantAttributes}
              variantAttributeConfigOpen={variantAttributeConfigOpen}
              setVariantAttributeConfigOpen={setVariantAttributeConfigOpen}
              variantAttributesLoading={variantAttributesLoading}
              variantAttributes={variantAttributes}
              allVariantAttributes={allVariantAttributes}
              variantAttributeKey={variantAttributeKey}
              updateVariantAttribute={updateVariantAttribute}
              deleteVariantAttribute={deleteVariantAttribute}
              newVariantAttribute={newVariantAttribute}
              setNewVariantAttribute={setNewVariantAttribute}
              addVariantAttribute={addVariantAttribute}
              selectedAttributeIds={selectedAttributeIds}
              setSelectedAttributeIds={setSelectedAttributeIds}
              setVariantsGenerated={setVariantsGenerated}
              setF={setF}
              belongsToVariantAttribute={belongsToVariantAttribute}
              attributeOptions={attributeOptions}
              updateAttributeOption={updateAttributeOption}
              setAttributeOptionsFor={setAttributeOptionsFor}
              pickAttributeOptionImage={pickAttributeOptionImage}
              addAttributeOption={addAttributeOption}
              generateVariantCombinations={generateVariantCombinations}
              inp={inp}
            />
          )}

          {variantMode && (!useVariantAttributes || variantsGenerated || hasGeneratedCombinations) && (
            <CombinationPricingTable
              useVariantAttributes={useVariantAttributes}
              hasGeneratedCombinations={hasGeneratedCombinations}
              variantsGenerated={variantsGenerated}
              f={f}
              setF={setF}
              subvariantValues={subvariantValues}
              setRow={setRow}
              er={er}
              inp={inp}
              assetUrl={assetUrl}
            />
          )}
        </div>

        <div className="space-y-5">
          <InventoryAndStatusSection
            variantMode={variantMode}
            useVariantAttributes={useVariantAttributes}
            f={f}
            set={set}
            setF={setF}
            er={er}
            editing={editing}
          />

          <MediaAndPlacementSection
            f={f}
            setF={setF}
            pick={pick}
            galleryPreviews={galleryPreviews}
            existingImages={existingImages}
            setExistingImages={setExistingImages}
            setImageFiles={setImageFiles}
            setPreviewImage={setPreviewImage}
            isNew={isNew}
            er={er}
            assetUrl={assetUrl}
          />

          <Btn
            type="button"
            onClick={submit}
            disabled={busy}
            className="w-full py-3"
          >
            {busy ? 'Processing image...' : editing ? 'Save changes' : 'Add product'}
          </Btn>
        </div>
      </div>

      {previewImage && (
        <div
          className="fixed inset-0 z-[100] flex justify-end bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-label="Product image gallery"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setPreviewImage(null)
          }}
        >
          <div className="flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl sm:flex-row">
            <div className="flex min-h-0 flex-1 flex-col bg-gray-950">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
                <div>
                  <p className="text-sm font-semibold">Image preview</p>
                  <p className="text-xs text-gray-400">{previewImage.label}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="rounded-lg px-3 py-1.5 text-sm text-white hover:bg-white/10"
                >
                  Close ✕
                </button>
              </div>

              <div className="flex min-h-0 flex-1 items-center justify-center p-4">
                <img
                  src={previewImage.src}
                  alt={previewImage.label}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>

            <aside className="w-full shrink-0 border-l border-gray-200 bg-white sm:w-28">
              <div className="border-b px-3 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 sm:text-center">
                Gallery
              </div>

              <div className="flex gap-2 overflow-x-auto p-3 sm:h-[calc(100%-45px)] sm:flex-col sm:overflow-y-auto">
                {existingImages.map((image, index) => (
                  <button
                    type="button"
                    key={image.id || image.imageUrl}
                    onClick={() => setPreviewImage({
                      src: assetUrl(image.imageUrl),
                      label: image.imageLabel || `Saved image ${index + 1}`,
                      index,
                      source: 'saved',
                    })}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${previewImage.src === assetUrl(image.imageUrl)
                        ? 'border-primary'
                        : 'border-gray-200'
                      }`}
                  >
                    <img
                      src={assetUrl(image.imageUrl)}
                      alt={`Gallery ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}

                {galleryPreviews.map((src, index) => (
                  <button
                    type="button"
                    key={`${src}-${index}`}
                    onClick={() => setPreviewImage({
                      src,
                      label: `New gallery image ${index + 1}`,
                      index,
                      source: 'new',
                    })}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${previewImage.src === src ? 'border-primary' : 'border-gray-200'
                      }`}
                  >
                    <img
                      src={src}
                      alt={`Gallery ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </aside>
          </div>
        </div>
      )}
    </form>
  )
}
