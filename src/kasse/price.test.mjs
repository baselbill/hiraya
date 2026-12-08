import { test } from 'node:test'
import assert from 'node:assert/strict'
import { priceLines, sumPriced } from './price.js'

test('a 10% line discount and a CHF 5 order discount lower the total', () => {
  const rows = priceLines(
    [{ unit: 40, qty: 1, percent: 10 }, { unit: 20, qty: 1 }],
    { orderAmount: 5 },
  )
  const priced = sumPriced(rows)
  assert.equal(priced.menu, 60)
  assert.equal(priced.charged, 51)
  assert.ok(priced.charged < priced.menu)
  assert.equal(priced.discount, 9)
  assert.equal(priced.orderShare, 5)
})

test('an order discount is taken off the bill once, not once per line', () => {
  const rows = priceLines(
    [{ unit: 10, qty: 1 }, { unit: 10, qty: 1 }, { unit: 10, qty: 1 }],
    { orderAmount: 5 },
  )
  const priced = sumPriced(rows)
  assert.equal(priced.charged, 25)
  assert.equal(priced.orderShare, 5)
})

test('a percent discount reduces the line and the charge total', () => {
  const line = priceLines([{ unit: 11, qty: 1, percent: 10 }], { rate: 0.081 })
  assert.equal(line[0].charged, 9.9)
  assert.equal(line[0].discount, 1.1)
  assert.equal(line[0].vat, 0.74)
  const order = sumPriced(priceLines(
    [{ unit: 10, qty: 1 }, { unit: 10, qty: 1 }],
    { orderPercent: 10 },
  ))
  assert.equal(order.charged, 18)
  assert.ok(order.charged < order.menu)
})

test('a small order discount never makes a line more expensive', () => {
  const rows = priceLines(Array.from({ length: 8 }, () => ({ unit: 1, qty: 1 })), { orderAmount: 0.05 })
  const priced = sumPriced(rows)
  assert.equal(priced.charged, 7.95)
  assert.equal(priced.orderShare, 0.05)
  assert.ok(rows.every(row => row.charged <= row.menu))
  assert.ok(rows.every(row => row.orderShare >= 0))
})

test('a negative discount amount cannot raise the price', () => {
  const priced = sumPriced(priceLines([{ unit: 20, qty: 1 }], { orderAmount: -5, orderPercent: -10 }))
  assert.equal(priced.charged, 20)
})
