import { test } from 'node:test'
import assert from 'node:assert/strict'
import { needsClearConfirm, freshTicket, CLEAR_LABEL, CLEAR_ASK } from './ticket.js'

test('clear asks only when the ticket has lines', () => {
  assert.equal(needsClearConfirm([]), false)
  assert.equal(needsClearConfirm(null), false)
  assert.equal(needsClearConfirm([{ id: 'a' }]), true)
})

test('a fresh ticket drops lines, discounts, notes and order type, not saved orders', () => {
  const next = freshTicket()
  assert.deepEqual(next.lines, [])
  assert.equal(next.orderDiscount, null)
  assert.equal(next.orderFixed, '')
  assert.equal(next.note, '')
  assert.equal(next.customer, '')
  assert.equal(next.service, '')
  assert.equal(next.pickup, 'asap')
  assert.equal(next.detailsOpen, false)
  assert.equal(next.lineEdit, null)
  assert.equal('orders' in next, false)
  assert.equal(CLEAR_LABEL, 'Leeren / Clear')
  assert.equal(CLEAR_ASK, 'Bestellung leeren? / Clear order?')
})
