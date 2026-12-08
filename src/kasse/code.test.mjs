import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { toPayload } from './sync.js'

const source = fs.readFileSync(new URL('../../kasse-7a6466ec/apps-script/Code.gs', import.meta.url), 'utf8')
const script = new Function(`${source}\nreturn { validateOrder_, orderCells_, lineCells_, ORDER_HEADERS, LINE_HEADERS };`)()

function round2(n) {
  return Math.round(Number(n) * 100) / 100
}

function order(extra = {}, lineExtra = {}) {
  const charged = 11
  const net = round2(charged / 1.026)
  const vat = round2(charged - net)
  return {
    order_id: 'abc-12345',
    order_no: '4',
    created_at: '2026-12-08T12:00:00.000Z',
    date: '2026-12-08',
    time: '13:00:00',
    status: 'paid',
    payment_method: 'cash',
    service: 'takeout',
    item_count: 1,
    total_chf: charged,
    discount_chf: 0,
    vat_chf: vat,
    net_chf: net,
    lines: [{
      item_id: 'Dynamite Roll',
      item: 'Dynamite Roll',
      qty: 1,
      unit_price_chf: 11,
      line_total_chf: charged,
      charged_chf: charged,
      discount_chf: 0,
      order_type: 'takeout',
      vat_rate: 0.026,
      vat_chf: vat,
      net_chf: net,
      ...lineExtra,
    }],
    ...extra,
  }
}

test('new columns are appended and older orders still pass', () => {
  assert.equal(script.ORDER_HEADERS.at(-1), 'cash_rounding_chf')
  assert.equal(script.ORDER_HEADERS.at(-2), 'net_chf')
  assert.equal(script.LINE_HEADERS.at(-1), 'note')
  assert.equal(script.LINE_HEADERS.at(-2), 'charged_chf')
  const legacy = order()
  delete legacy.service
  delete legacy.vat_chf
  delete legacy.net_chf
  delete legacy.discount_chf
  legacy.lines[0] = {
    item_id: 'Dynamite Roll',
    item: 'Dynamite Roll',
    qty: 1,
    unit_price_chf: 11,
    line_total_chf: 11,
    charged_chf: 11,
  }
  assert.equal(script.validateOrder_(legacy), '')
  const cells = script.orderCells_(legacy)
  assert.equal(cells.length, script.ORDER_HEADERS.length)
  assert.equal(cells.at(-1), 0)
  const line = script.lineCells_(legacy, legacy.lines[0], 0)
  assert.equal(line.length, script.LINE_HEADERS.length)
  assert.equal(line.at(-1), '')
  assert.equal(line.at(-2), 11)
})

test('a line note with umlauts and cash rounding are stored at the end', () => {
  const note = 'Bitte ohne Wasabi, extra Ingwer, Käse nicht und Sojasauce für den Gast am Fenster.'
  assert.ok(note.length >= 70 && note.length <= 90)
  const body = order({ cash_rounding_chf: -0.02 }, { note })
  assert.equal(script.validateOrder_(body), '')
  const cells = script.orderCells_(body)
  assert.equal(cells.at(-1), -0.02)
  assert.equal(script.lineCells_(body, body.lines[0], 0).at(-1), note)
  body.lines[0].note = 'x'.repeat(201)
  assert.equal(script.validateOrder_(body), 'line note too long')
})

test('an unpaid parked order still passes the current script', () => {
  const body = order({ status: 'open', payment_method: '', cash_rounding_chf: 0 })
  assert.equal(script.validateOrder_(body), '')
  assert.equal(script.orderCells_(body).at(-1), 0)
})

test('the client payload sends the line note without changing the bill', () => {
  const note = 'Bitte ohne Wasabi, extra Ingwer, Käse nicht und Sojasauce für den Gast am Fenster.'
  const payload = toPayload({
    id: 'abc-12345',
    seq: 4,
    createdAt: '2026-12-08T12:00:00.000Z',
    service: 'takeout',
    status: 'paid',
    paymentMethod: 'cash',
    total: 10.02,
    cashRounding: -0.02,
    tender: 10,
    changeDue: 0,
    lines: [{
      key: 'Dynamite Roll',
      name: 'Dynamite Roll',
      qty: 1,
      unit: 11,
      note,
      chargedChf: 10.02,
      menuChf: 11,
      discountChf: 0.98,
      vatRate: 0.026,
      vatChf: 0.25,
      netChf: 9.77,
    }],
  })
  assert.equal(payload.lines[0].note, note)
  assert.equal(payload.cash_rounding_chf, -0.02)
  assert.equal(payload.total_chf, 10.02)
})
