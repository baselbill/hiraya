import { ENDPOINT_URL } from './config.js'
import { zurichDay } from './store.js'
import { sourceField } from './source.js'

const QUEUE_KEY = 'hiraya-kasse-sync-queue-v1'
const SESSION_KEY = 'hiraya-kasse-session'

export function getSession() {
  try { return sessionStorage.getItem(SESSION_KEY) || '' } catch { return '' }
}

export function setSession(session) {
  try {
    if (session) sessionStorage.setItem(SESSION_KEY, session)
    else sessionStorage.removeItem(SESSION_KEY)
  } catch { /* private mode */ }
}

export function endpointReady() {
  return Boolean(ENDPOINT_URL && getSession())
}

export async function unlock(passcode) {
  try {
    const data = await post({ action: 'unlock', passcode })
    if (data && data.ok && data.session) {
      setSession(data.session)
      return { ok: true, session: data.session }
    }
    return { ok: false, error: (data && data.error) || 'unauthorized' }
  } catch {
    return { ok: false, error: 'offline' }
  }
}

export function queueLength() {
  return loadQueue().length
}

let bossPinValue = ''

export function setBossPin(pin) {
  bossPinValue = String(pin || '')
}

export function clearBossPin() {
  bossPinValue = ''
}

export function enqueueCorrection(correction) {
  if (!ENDPOINT_URL) return
  const queue = loadQueue()
  queue.push(correction)
  saveQueue(queue)
}

export function enqueueShift(shift) {
  if (!ENDPOINT_URL) return
  const queue = loadQueue().filter(row => row.kind !== 'shift' || row.shift?.date !== shift.date)
  queue.push({ kind: 'shift', shift })
  saveQueue(queue)
}

export function enqueueMove(move) {
  if (!ENDPOINT_URL) return
  const queue = loadQueue()
  queue.push({ kind: 'cash-move', move })
  saveQueue(queue)
}

export async function querySheet(from, to) {
  if (!getSession()) return { ok: false, error: 'unauthorized' }
  try {
    return await post({ action: 'query', session: getSession(), query: { from, to } })
  } catch {
    return { ok: false, error: 'offline' }
  }
}

export function enqueueOrder(order) {
  if (!endpointReady()) return
  const payload = toPayload(order)
  const queue = loadQueue().filter(row => row.order_id !== payload.order_id)
  queue.push(payload)
  saveQueue(queue)
}

export async function flushQueue() {
  if (!endpointReady()) return { skipped: true, waiting: 0 }
  const queue = loadQueue()
  const remain = []
  for (let i = 0; i < queue.length; i++) {
    const posted = await postOrder(queue[i])
    if (posted && (posted.error === 'day-locked' || posted.error === 'boss-pin')) {
      remain.push(...queue.slice(i))
      saveQueue(remain)
      return { skipped: false, waiting: remain.length, error: posted.error, message: posted.message || '' }
    }
    if (!posted || posted.ok !== true) {
      remain.push(...queue.slice(i))
      break
    }
  }
  saveQueue(remain)
  return { skipped: false, waiting: remain.length }
}

// Apps Script answers the POST with a 302 to script.googleusercontent.com.
// A text/plain body is a simple request, so fetch follows that redirect.
// If the final response is opaque, the upsert already ran and is idempotent.
async function postOrder(row) {
  const body = { session: getSession() }
  if (bossPinValue) body.boss_pin = bossPinValue
  if (row.kind === 'shift') {
    body.action = 'shift'
    body.shift = row.shift
  } else if (row.kind === 'cash-move') {
    body.action = 'cash-move'
    body.move = row.move
  } else if (row.kind === 'correction') {
    body.action = 'correction'
    body.order = row
  } else {
    body.action = 'order'
    body.order = row
  }
  const data = await post(body)
  if (data && data.error === 'unauthorized') setSession('')
  return data
}

async function post(body) {
  const init = {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  }
  const res = await fetch(ENDPOINT_URL, init)
  if (res.type === 'opaque' || res.status === 0) {
    if (body.action === 'unlock' || body.action === 'query') return { ok: false, error: 'offline' }
    return { ok: true }
  }
  return await res.json().catch(() => null)
}

export function toPayload(order) {
  const when = zurichParts(order.createdAt)
  const lines = (order.lines || []).map((line, index) => {
    const qty = Number(line.qty) || 0
    const unit = round2(line.unit)
    return {
      order_id: order.id,
      order_no: String(order.seq),
      date: when.date,
      line_no: index + 1,
      section: line.section || '',
      item_id: line.key || '',
      item: line.name || '',
      size: line.sizeDe || line.size || '',
      qty,
      unit_price_chf: unit,
      menu_line_chf: line.menuChf != null ? round2(line.menuChf) : round2(unit * qty),
      discount_chf: round2(line.discountChf || 0),
      charged_chf: line.chargedChf != null ? round2(line.chargedChf) : round2(unit * qty),
      line_total_chf: line.chargedChf != null ? round2(line.chargedChf) : round2(unit * qty),
      order_type: line.orderType || order.service || '',
      vat_rate: line.vatRate || 0,
      vat_chf: round2(line.vatChf || 0),
      net_chf: line.netChf != null ? round2(line.netChf) : round2(unit * qty),
      note: String(line.note || '').trim().slice(0, 200),
    }
  })
  return {
    order_id: order.id,
    order_no: String(order.seq),
    created_at: order.createdAt,
    date: when.date,
    time: when.time,
    type: sourceField(order.type),
    service: order.service || '',
    discount_chf: round2(order.discountChf || 0),
    vat_chf: round2(order.vatChf || 0),
    net_chf: round2(order.netChf || 0),
    customer: order.customer || '',
    pickup_time: order.pickup || '',
    note: order.note || '',
    item_count: lines.length,
    total_chf: round2(lines.reduce((sum, line) => sum + line.charged_chf, 0)),
    status: order.status,
    payment_method: order.paymentMethod || '',
    tender_chf: round2(order.tender || order.total || 0),
    change_chf: round2(order.changeDue || 0),
    cash_rounding_chf: round2(order.cashRounding || 0),
    paid_at: order.paidAt || '',
    cancelled_at: order.cancelledAt || '',
    lang: order.lang || '',
    device: order.device || '',
    discounts: (order.discounts || []).map(discount => ({
      name: discount.name || '',
      percent: discount.percent,
      amount_chf: round2(discount.amountChf || 0),
      scope: discount.scope || '',
      line_id: discount.lineId || '',
    })),
    lines,
  }
}

function zurichParts(iso) {
  const date = new Date(iso)
  return {
    date: zurichDay(date),
    time: new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Zurich',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(date),
  }
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100
}

function loadQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function saveQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}
