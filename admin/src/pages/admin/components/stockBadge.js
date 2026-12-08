import {isLow, isOut} from '../../../utils/stock'
export const stockBadge = p => (isOut(p) ? 'Out of stock' : isLow(p) ? 'Low stock' : 'In stock')
