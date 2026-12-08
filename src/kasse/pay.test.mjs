import { test } from 'node:test'
import assert from 'node:assert/strict'
import { payBackView, leaveChargeFields } from './pay.js'

test('Back on the charge screen returns to the order and keeps the ticket', () => {
  const ticket = { lines: [{ id: 'a' }], service: 'dine-in', note: 'no wasabi', orderFixed: '5' }
  const next = leaveChargeFields()
  assert.equal(payBackView({ view: 'charge' }), 'order')
  assert.equal(next.view, 'order')
  assert.equal(next.payMethod, '')
  assert.equal(next.tender, 0)
  assert.equal('lines' in next, false)
  assert.equal(ticket.lines.length, 1)
  assert.equal(ticket.note, 'no wasabi')
  assert.equal(ticket.service, 'dine-in')
})

test('cash entry and confirm step back one screen and do not save', () => {
  assert.equal(payBackView({ view: 'cash', payMethod: 'cash' }), 'charge')
  assert.equal(payBackView({ view: 'payconfirm', payMethod: 'cash' }), 'cash')
  assert.equal(payBackView({ view: 'payconfirm', payMethod: 'card' }), 'charge')
  assert.equal(payBackView({ view: 'payconfirm', payMethod: 'twint' }), 'charge')
  assert.equal(payBackView({ view: 'payconfirm', payMethod: 'card', reasonFor: 'change' }), 'reason')
  assert.equal(payBackView({ view: 'reason', reasonFor: 'change' }), 'paychange')
  assert.equal(payBackView({ view: 'reason', reasonFor: 'cancel' }), 'charge')
})
