import { test } from 'node:test'
import assert from 'node:assert/strict'
import { needsClearConfirm, freshTicket, CLEAR_LABEL, CLEAR_ASK, canPark, waitingCount, storeCharged, PARK_LABEL } from './ticket.js'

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

test('parking needs lines and charging keeps the same order', () => {
  assert.equal(canPark([]), false)
  assert.equal(canPark([{ id: 'a' }]), true)
  assert.equal(PARK_LABEL, 'Parken / Park')
  const open = [
    { id: 'a', status: 'open', seq: 1, day: '2026-12-08', createdAt: 't1', total: 11 },
    { id: 'b', status: 'open', seq: 2, day: '2026-12-08', createdAt: 't2', total: 22 },
  ]
  assert.equal(waitingCount(open, 'a'), 1)
  const paid = { id: 'new', status: 'paid', seq: 9, day: '2026-12-09', createdAt: 't9', total: 10.02 }
  const next = storeCharged(open, 'a', paid)
  assert.equal(next.length, 2)
  assert.equal(next[0].id, 'a')
  assert.equal(next[0].seq, 1)
  assert.equal(next[0].status, 'paid')
  assert.equal(next[0].total, 10.02)
  assert.equal(next[1].status, 'open')
  assert.equal(waitingCount(next), 1)
})
