import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addDays, rangeFor, closedDayDecision, expectedCash, summarize, voids, report, searchReceipts, groupByDate, round2, vatKey, csvDocument, attachRounding, sheetToOrders,
} from './books.js'

const sale = (extra) => ({
  id: '1', day: '2026-12-08', seq: 4, status: 'paid', total: 20, discountChf: 2,
  service: 'dine-in', paymentMethod: 'cash', createdAt: '2026-12-08T11:00:00.000Z',
  lines: [{ name: 'Miso', qty: 2, chargedChf: 20, vatRate: 0.081, vatChf: 1.5, netChf: 18.5 }],
  corrections: [], customer: 'Ada 079', ...extra,
})

test('drawer cash follows starting cash, sales, refunds and moves', () => {
  assert.equal(expectedCash({ starting: 100, cashSales: 20, cashRefunds: 5, cashIn: 10, cashOut: 3 }), 122)
})

test('a closed day stays locked until a boss PIN is configured and matches', () => {
  assert.equal(closedDayDecision({ closed: false, bossConfigured: false, pinMatches: false }), 'ok')
  assert.equal(closedDayDecision({ closed: true, bossConfigured: false, pinMatches: true }), 'day-locked')
  assert.equal(closedDayDecision({ closed: true, bossConfigured: true, pinMatches: false }), 'boss-pin')
  assert.equal(closedDayDecision({ closed: true, bossConfigured: true, pinMatches: true }), 'ok')
})

test('summary separates gross, refunds, discounts, methods and VAT', () => {
  const refund = sale({
    id: '2', seq: 5, status: 'refunded', total: 10, paymentMethod: 'card', service: 'takeout', discountChf: 0,
    lines: [], corrections: [{ newMethod: 'refunded', oldMethod: 'cash', amount: 10, reason: 'other', note: 'wait', at: '2026-12-08T12:00:00.000Z' }],
  })
  const totals = summarize([sale(), refund], [{ direction: 'in', amount: 10 }, { direction: 'out', amount: 4 }], 100)
  assert.equal(totals.gross, 32)
  assert.equal(totals.net, round2(totals.gross - totals.discounts - totals.refunds))
  assert.equal(totals.refunds, 10)
  assert.equal(totals.net, 20)
  assert.equal(totals.discounts, 2)
  assert.equal(totals.byMethod.cash, 20)
  assert.equal(totals.cashRefunds, 10)
  assert.equal(totals.expected, 116)
  assert.equal(totals.vat['0.081'].vat, 1.5)
  assert.equal(voids([refund])[0].kind, 'refund')
})

test('report ranges use Monday weeks and calendar months', () => {
  assert.deepEqual(rangeFor('today', '2026-12-08'), { from: '2026-12-08', to: '2026-12-08' })
  assert.deepEqual(rangeFor('yesterday', '2026-12-08'), { from: '2026-12-07', to: '2026-12-07' })
  assert.deepEqual(rangeFor('this-week', '2026-12-08'), { from: '2026-12-07', to: '2026-12-13' })
  assert.deepEqual(rangeFor('last-week', '2026-12-08'), { from: '2026-11-30', to: '2026-12-06' })
  assert.deepEqual(rangeFor('this-month', '2026-12-08'), { from: '2026-12-01', to: '2026-12-31' })
  assert.deepEqual(rangeFor('last-month', '2026-12-08'), { from: '2026-11-01', to: '2026-11-30' })
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
})

test('receipt search matches number, amount and name, then groups by date', () => {
  const orders = [sale(), sale({ id: '9', day: '2026-12-07', seq: 9, customer: 'Bea', total: 8, paymentMethod: 'card' })]
  assert.equal(searchReceipts(orders, { q: '079' }).length, 1)
  assert.equal(searchReceipts(orders, { q: '20.00' })[0].seq, 4)
  assert.equal(searchReceipts(orders, { method: 'card' })[0].id, '9')
  assert.deepEqual(groupByDate(orders).map(group => group[0]), ['2026-12-08', '2026-12-07'])
  const summed = report(orders, { from: '2026-12-01', to: '2026-12-31' })
  assert.equal(summed.items[0].name, 'Miso')
  assert.equal(summed.items[0].qty, 4)
  assert.equal(summed.days.length, 2)
  const dayNet = round2(summed.days.reduce((sum, day) => sum + day.net, 0))
  assert.equal(dayNet, summed.net)
})

test('an unknown VAT rate is not filed as 2.6 percent', () => {
  assert.equal(vatKey(0), '')
  assert.equal(vatKey(0.081), '0.081')
  const totals = summarize([sale({
    lines: [{ vatRate: 0, vatChf: 3, netChf: 17 }],
  })])
  assert.equal(totals.vat['0.026'].vat, 0)
  assert.equal(totals.vat['0.081'].vat, 0)
})

test('cash rounding stays out of net and VAT and adjusts the drawer', () => {
  const cash = sale({
    total: 10.02, discountChf: 0, cashPaid: 10, cashRounding: -0.02,
    lines: [{ name: 'Miso', qty: 1, chargedChf: 10.02, vatRate: 0.081, vatChf: 0.75, netChf: 9.27 }],
  })
  const card = sale({
    id: '3', seq: 6, total: 10.03, discountChf: 0, paymentMethod: 'card',
    lines: [{ name: 'Tea', qty: 1, chargedChf: 10.03, vatRate: 0.026, vatChf: 0.25, netChf: 9.78 }],
  })
  const totals = summarize([cash, card])
  assert.equal(totals.net, 20.05)
  assert.equal(totals.byMethod.cash, 10.02)
  assert.equal(totals.byMethod.card, 10.03)
  assert.equal(totals.rounding, -0.02)
  assert.equal(totals.cashSales, 10)
  assert.equal(totals.expected, 10)
  assert.equal(totals.vat['0.081'].vat, 0.75)
  assert.equal(totals.vat['0.026'].vat, 0.25)
  const refunded = sale({
    id: '4', status: 'refunded', total: 10.07, discountChf: 0, cashPaid: 10.05, cashRounding: -0.02,
    corrections: [{ newMethod: 'refunded', oldMethod: 'cash', amount: 10.05 }],
    lines: [],
  })
  const after = summarize([cash, refunded])
  assert.equal(after.refunds, 10.07)
  assert.equal(after.cashRefunds, 10.05)
  assert.equal(after.rounding, -0.02)
  assert.equal(after.net, round2(after.gross - after.discounts - after.refunds))
  const summed = report([cash, card], { from: '2026-12-01', to: '2026-12-31' })
  const dayNet = round2(summed.days.reduce((sum, day) => sum + day.net, 0))
  assert.equal(dayNet, summed.net)
  const merged = attachRounding([{ id: '1', total: 10.02 }], [cash])
  assert.equal(merged[0].cashRounding, -0.02)
  assert.equal(merged[0].cashPaid, 10)
})

test('a parked order is not a sale until it is paid', () => {
  const parked = sale({ id: 'park', status: 'open', total: 30, discountChf: 0, paymentMethod: '', lines: [] })
  const paid = sale({ total: 10.02, discountChf: 0, cashPaid: 10, cashRounding: -0.02, lines: [{ name: 'Miso', qty: 1, chargedChf: 10.02, vatRate: 0.026, vatChf: 0.25, netChf: 9.77 }] })
  const totals = summarize([parked, paid])
  assert.equal(totals.orders, 1)
  assert.equal(totals.net, 10.02)
  assert.equal(totals.gross, 10.02)
  assert.equal(totals.cashSales, 10)
  assert.equal(totals.vat['0.026'].vat, 0.25)
})

test('a sheet order keeps the line note and cash rounding', () => {
  const orders = sheetToOrders({
    orders: [{
      order_id: 'abc-12345', date: '2026-12-08', order_no: '4', total_chf: '10.02',
      status: 'paid', payment_method: 'cash', service: 'takeout', discount_chf: '0',
      vat_chf: '0.25', net_chf: '9.77', cash_rounding_chf: '-0.02',
    }],
    lines: [{
      order_id: 'abc-12345', item: 'Miso', qty: '1', charged_chf: '10.02',
      vat_rate: '0.026', vat_chf: '0.25', net_chf: '9.77', note: 'Käse extra',
    }],
    corrections: [],
  })
  assert.equal(orders[0].lines[0].note, 'Käse extra')
  assert.equal(orders[0].cashRounding, -0.02)
  const totals = summarize(orders)
  assert.equal(totals.net, 10.02)
  assert.equal(totals.rounding, -0.02)
  assert.equal(totals.cashSales, 10)
  assert.equal(totals.vat['0.026'].vat, 0.25)
})

test('a CSV keeps German letters for Excel', () => {
  const file = csvDocument('name\nKäse,Zürich\n')
  assert.equal(file.charCodeAt(0), 0xfeff)
  assert.ok(file.includes('Käse'))
  assert.ok(file.includes('Zürich'))
})
