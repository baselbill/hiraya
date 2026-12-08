import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roundCash, amountDue, roundingText, changeFrom, amountToRefund, ROUNDING_LABEL } from './cash.js'

test('cash rounds to the nearest 5 rappen', () => {
  const cases = [
    [10.00, 10.00, 0],
    [10.01, 10.00, -0.01],
    [10.02, 10.00, -0.02],
    [10.03, 10.05, 0.02],
    [10.04, 10.05, 0.01],
    [10.05, 10.05, 0],
    [10.06, 10.05, -0.01],
    [10.07, 10.05, -0.02],
    [10.08, 10.10, 0.02],
    [10.09, 10.10, 0.01],
  ]
  for (const [exact, due, rounding] of cases) {
    assert.deepEqual(roundCash(exact), { exact, due, rounding })
  }
})

test('card and TWINT stay on the exact total', () => {
  assert.deepEqual(amountDue(10.02, 'card'), { exact: 10.02, due: 10.02, rounding: 0 })
  assert.deepEqual(amountDue(10.08, 'twint'), { exact: 10.08, due: 10.08, rounding: 0 })
  assert.equal(amountDue(10.02, 'cash').due, 10)
})

test('change and a cash refund use the rounded amount', () => {
  const bill = roundCash(10.02)
  assert.equal(changeFrom(10, bill.due), 0)
  assert.equal(changeFrom(20, roundCash(10.03).due), 9.95)
  assert.equal(changeFrom(20, roundCash(10.07).due), 9.95)
  assert.equal(changeFrom(20, roundCash(10.08).due), 9.9)
  const order = { total: 10.02, cashPaid: 10, paymentMethod: 'cash' }
  assert.equal(amountToRefund(order, 'cash'), 10)
  assert.equal(amountToRefund(order, 'card'), 10.02)
  assert.equal(roundingText(-0.02), `${ROUNDING_LABEL}  -0.02`)
  assert.equal(roundingText(0.02), `${ROUNDING_LABEL}  +0.02`)
  assert.equal(roundingText(0), '')
})
