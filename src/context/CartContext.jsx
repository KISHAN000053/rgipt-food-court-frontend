import React, { createContext, useState, useEffect } from 'react'
import { readSavedCart, writeSavedCart } from '../utils/cartStorage.js'

export const CartContext = createContext()

// A cart line's identity is menuItemId + variantId + forProductName. Quarter and Half
// of the same pizza are different lines; "Egg for Burrito" and "Egg for Fries" are also
// different lines even though they're the same add-on, since they're meant for
// different dishes and shouldn't get merged into one quantity.
const lineKey = (menuItemId, variantId, forProductName) => `${menuItemId}::${variantId || ''}::${forProductName || ''}`

export const CartProvider = ({ children }) => {
  const [restored] = useState(() => readSavedCart())
  const [items, setItems] = useState(restored.items)
  const [persistenceWarning, setPersistenceWarning] = useState(!restored.storageAvailable)

  useEffect(() => {
    if (!restored.storageAvailable) return
    setPersistenceWarning(!writeSavedCart(items))
  }, [items, restored.storageAvailable])

  // item: { _id, shopId, shopName, name, price, variantId?, variantName?, isAddon?, forProductName? }
  // qty: how many to add in this call (default 1, used by the add-ons picker to add several at once)
  const addItem = (item, qty = 1) => {
    setItems((prev) => {
      const key = lineKey(item._id, item.variantId, item.forProductName)
      const existing = prev.find(i => lineKey(i.menuItemId, i.variantId, i.forProductName) === key)
      if (existing) {
        return prev.map(i => lineKey(i.menuItemId, i.variantId, i.forProductName) === key ? { ...i, quantity: i.quantity + qty } : i)
      }
      return [...prev, {
        menuItemId: item._id,
        variantId: item.variantId || undefined,
        variantName: item.variantName || undefined,
        isAddon: item.isAddon || undefined,
        forProductName: item.forProductName || undefined,
        shopId: item.shopId,
        shopName: item.shopName,
        name: item.name,
        price: item.price,
        quantity: qty
      }]
    })
  }

  const removeItem = (menuItemId, variantId, forProductName) => {
    const key = lineKey(menuItemId, variantId, forProductName)
    setItems(prev => prev.filter(i => lineKey(i.menuItemId, i.variantId, i.forProductName) !== key))
  }

  const updateQty = (menuItemId, qty, variantId, forProductName) => {
    if (qty < 1) {
      removeItem(menuItemId, variantId, forProductName)
      return
    }
    const key = lineKey(menuItemId, variantId, forProductName)
    setItems(prev => prev.map(i => lineKey(i.menuItemId, i.variantId, i.forProductName) === key ? { ...i, quantity: qty } : i))
  }

  const clearCart = () => setItems([])

  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0)
  const total = Math.round(items.reduce((acc, item) => acc + (item.price * item.quantity), 0) * 100) / 100

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clearCart, itemCount, total }}>
      {(restored.recovered || persistenceWarning) && (
        <div role="status" className="bg-amber-100 text-amber-950 px-4 py-2 text-sm text-center">
          {restored.recovered && <div>Some saved cart data was invalid and could not be restored. Valid items were kept; please review your cart.</div>}
          {persistenceWarning && <div>Cart storage is unavailable. Changes may not be saved when you leave this page.</div>}
        </div>
      )}
      {children}
    </CartContext.Provider>
  )
}
