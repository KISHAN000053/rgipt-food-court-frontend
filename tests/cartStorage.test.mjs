import test from 'node:test'
import assert from 'node:assert/strict'
import { readSavedCart, writeSavedCart } from '../src/utils/cartStorage.js'

const valid = {
  menuItemId: 'test-item', shopId: 'test-shop', shopName: 'Test Shop',
  name: 'Synthetic snack', price: 12.75, quantity: 2,
  variantId: 'test-size', variantName: 'Small',
}
const storage = raw => ({ getItem: () => raw })
test('missing cart is not a recovery event', () => {
  assert.deepEqual(readSavedCart(storage(null)), {items: [], recovered: false, storageAvailable: true})
})
test('malformed and incompatible saved data cannot crash app startup', () => {
  for (const bad of ['{', '', 'null', '{}', '123', '"text"']) {
    assert.deepEqual(readSavedCart(storage(bad)), {items: [], recovered: true, storageAvailable: true})
  }
})
test('valid variant and add-on lines and exact prices survive restoration', () => {
  const rows = [valid, {...valid, variantId: 'test-large', price: 26.125},
    {...valid, menuItemId:'test-addon', isAddon:true, forProductName:'Synthetic snack (Small)',price:0}]
  assert.deepEqual(readSavedCart(storage(JSON.stringify(rows))), {
    items: rows, recovered: false, storageAvailable: true,
  })
})
test('mixed damaged rows retain valid rows unchanged and report recovery', () => {
  const rows = [null, valid, {...valid, price:'12.75'}, {...valid, quantity:'2'},
    {...valid, quantity:0}, {...valid, quantity:1.5}, {...valid, price:-2},
    {...valid, shopId:''}, {...valid, variantName:{}}, {...valid,name:null}]
  assert.deepEqual(readSavedCart(storage(JSON.stringify(rows))), {
    items:[valid],recovered:true,storageAvailable:true,
  })
})
test('blocked reads report unavailable instead of throwing or resetting the stored cart', () => {
  let writes=0
  const denied={getItem(){throw Error('denied')},setItem(){writes++}}
  assert.deepEqual(readSavedCart(denied), {items:[],recovered:false,storageAvailable:false})
  assert.equal(writes,0)
})
test('blocked writes are reported without throwing; successful writes preserve exact data', () => {
  assert.equal(writeSavedCart([valid], {setItem(){throw Error('quota')}}),false)
  let saved
  assert.equal(writeSavedCart([valid], {setItem(key,value){assert.equal(key,'rgipt-cart');saved=value}}),true)
  assert.deepEqual(JSON.parse(saved),[valid])
})
