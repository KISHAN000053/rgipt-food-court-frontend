const CART_KEY = 'rgipt-cart'

const nonemptyString = value => typeof value === 'string' && value.trim().length > 0
const optionalString = value => value == null || typeof value === 'string'

// Preserve complete valid lines without coercing, rounding or repricing them.
// A damaged line is not safe to send through the existing cart calculations.
export function isSavedCartLine(line) {
  return line !== null && typeof line === 'object' && !Array.isArray(line) &&
    nonemptyString(line.menuItemId) && nonemptyString(line.shopId) &&
    nonemptyString(line.name) && typeof line.shopName === 'string' &&
    Number.isFinite(line.price) && line.price >= 0 &&
    Number.isSafeInteger(line.quantity) && line.quantity > 0 &&
    optionalString(line.variantId) && optionalString(line.variantName) &&
    optionalString(line.forProductName) &&
    (line.isAddon == null || typeof line.isAddon === 'boolean')
}

export function readSavedCart(storage) {
  let raw
  try {
    raw = (storage ?? globalThis.localStorage).getItem(CART_KEY)
  } catch {
    // Do not overwrite a cart we could not read, even if writes happen to work.
    return { items: [], recovered: false, storageAvailable: false }
  }
  if (raw === null) return { items: [], recovered: false, storageAvailable: true }
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return { items: [], recovered: true, storageAvailable: true }
    }
    const items = parsed.filter(isSavedCartLine)
    return { items, recovered: items.length !== parsed.length, storageAvailable: true }
  } catch {
    return { items: [], recovered: true, storageAvailable: true }
  }
}

export function writeSavedCart(items, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(CART_KEY, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}
