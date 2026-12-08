// Day totals, drawer maths, and report ranges. No browser and no sheet.

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export function vatKey(rate) {
  const n = Number(rate)
  if (Math.abs(n - 0.081) < 0.0001) return '0.081'
  if (Math.abs(n - 0.026) < 0.0001) return '0.026'
  return ''
}

export function csvDocument(text) {
  const body = String(text ?? '').replace(/^\uFEFF/, '')
  return `\uFEFF${body}`
}

export function addDays(iso, days) {
  const [y, m, d] = String(iso).split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function rangeFor(preset, today) {
  if (preset === 'yesterday') {
    const day = addDays(today, -1)
    return { from: day, to: day }
  }
  if (preset === 'this-week' || preset === 'last-week') {
    const weekday = new Date(today + 'T00:00:00Z').getUTCDay()
    const sinceMonday = (weekday + 6) % 7
    const start = addDays(today, preset === 'last-week' ? -sinceMonday - 7 : -sinceMonday)
    return { from: start, to: addDays(start, 6) }
  }
  if (preset === 'this-month' || preset === 'last-month') {
    const [y, m] = today.split('-').map(Number)
    const year = preset === 'last-month' && m === 1 ? y - 1 : y
    const month = preset === 'last-month' ? (m === 1 ? 12 : m - 1) : m
    const from = `${year}-${String(month).padStart(2, '0')}-01`
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
    return { from, to: `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}` }
  }
  return { from: today, to: today }
}

export function closedDayDecision({ closed, bossConfigured, pinMatches }) {
  if (!closed) return 'ok'
  if (!bossConfigured) return 'day-locked'
  return pinMatches ? 'ok' : 'boss-pin'
}

const PAY = ['card', 'twint', 'cash']

export function currentPay(order) {
  const rows = (order?.corrections || []).filter(row => PAY.includes(row.newMethod || row.new_method))
  if (rows.length) return rows[rows.length - 1].newMethod || rows[rows.length - 1].new_method
  return order?.paymentMethod || order?.payment_method || ''
}

function cashInDrawer(order) {
  if (order?.cashPaid != null && order.cashPaid !== '') return round2(order.cashPaid)
  const rounding = order?.cashRounding != null && order.cashRounding !== '' ? round2(order.cashRounding) : 0
  return round2(Number(order?.total || 0) + rounding)
}

function roundingOf(order) {
  if (order?.cashRounding == null || order.cashRounding === '') return 0
  return round2(order.cashRounding)
}

export function attachRounding(sheetOrders, localOrders) {
  const local = new Map()
  for (const order of localOrders || []) {
    if (order?.cashRounding == null || order.cashRounding === '') continue
    local.set(order.id, order)
  }
  return (sheetOrders || []).map(order => {
    const saved = local.get(order.id)
    if (!saved) return order
    return { ...order, cashPaid: saved.cashPaid, cashRounding: saved.cashRounding }
  })
}

function methodAtVoid(order) {
  const row = (order.corrections || []).find(item => {
    const next = item.newMethod || item.new_method
    return next === 'refunded' || next === 'cancelled'
  })
  if (row) return row.oldMethod || row.old_method || currentPay(order)
  return currentPay(order)
}

export function expectedCash({ starting = 0, cashSales = 0, cashRefunds = 0, cashIn = 0, cashOut = 0 }) {
  return round2(Number(starting) + Number(cashSales) - Number(cashRefunds) + Number(cashIn) - Number(cashOut))
}

export function summarize(orders, moves = [], starting = 0) {
  const list = orders || []
  const sold = list.filter(order => order.status === 'paid' || order.status === 'refunded')
  const paid = list.filter(order => order.status === 'paid')
  const refunded = list.filter(order => order.status === 'refunded')
  const discountOf = order => Number(order.discountChf || order.discount_chf || 0)
  const gross = round2(sold.reduce((sum, order) => sum + Number(order.total || 0) + discountOf(order), 0))
  const refunds = round2(refunded.reduce((sum, order) => sum + Number(order.total || 0), 0))
  const discounts = round2(sold.reduce((sum, order) => sum + discountOf(order), 0))
  const byMethod = { card: 0, twint: 0, cash: 0 }
  const byService = { 'dine-in': 0, takeout: 0, delivery: 0 }
  for (const order of paid) {
    const method = currentPay(order)
    if (byMethod[method] != null) byMethod[method] = round2(byMethod[method] + Number(order.total || 0))
    if (byService[order.service] != null) byService[order.service] = round2(byService[order.service] + Number(order.total || 0))
  }
  const cashPaidOrders = paid.filter(order => currentPay(order) === 'cash')
  const cashSales = round2(cashPaidOrders.reduce((sum, order) => sum + cashInDrawer(order), 0))
  const cashRefunds = round2(refunded.filter(order => methodAtVoid(order) === 'cash').reduce((sum, order) => sum + cashInDrawer(order), 0))
  const rounding = round2(cashPaidOrders.reduce((sum, order) => sum + roundingOf(order), 0))
  const cashIn = round2((moves || []).filter(move => move.direction === 'in').reduce((sum, move) => sum + Number(move.amount || 0), 0))
  const cashOut = round2((moves || []).filter(move => move.direction === 'out').reduce((sum, move) => sum + Number(move.amount || 0), 0))
  const vat = { '0.081': { net: 0, vat: 0 }, '0.026': { net: 0, vat: 0 } }
  for (const order of paid) {
    const lines = order.lines || []
    if (lines.some(line => line.vatChf != null || line.vat_chf != null)) {
      for (const line of lines) {
        const key = vatKey(line.vatRate != null ? line.vatRate : line.vat_rate)
        if (!key) continue
        vat[key].vat = round2(vat[key].vat + Number(line.vatChf != null ? line.vatChf : line.vat_chf || 0))
        vat[key].net = round2(vat[key].net + Number(line.netChf != null ? line.netChf : line.net_chf || 0))
      }
    } else if (order.service === 'dine-in' || order.service === 'takeout' || order.service === 'delivery') {
      const key = order.service === 'dine-in' ? '0.081' : '0.026'
      vat[key].vat = round2(vat[key].vat + Number(order.vatChf || order.vat_chf || 0))
      vat[key].net = round2(vat[key].net + Number(order.netChf || order.net_chf || 0))
    }
  }
  return {
    orders: paid.length,
    gross,
    refunds,
    discounts,
    net: round2(gross - discounts - refunds),
    byMethod,
    byService,
    cashSales,
    cashRefunds,
    rounding,
    cashIn,
    cashOut,
    expected: expectedCash({ starting, cashSales, cashRefunds, cashIn, cashOut }),
    vat,
  }
}

export function voids(orders) {
  const rows = []
  for (const order of orders || []) {
    for (const change of order.corrections || []) {
      const next = change.newMethod || change.new_method
      const kind = next === 'refunded' ? 'refund' : next === 'cancelled' ? 'cancel' : PAY.includes(next) ? 'correction' : ''
      if (!kind) continue
      rows.push({
        at: change.at || change.created_at || '',
        kind,
        seq: order.seq || order.order_no || '',
        reason: change.reason || '',
        note: change.note || '',
        amount: Number(change.amount != null ? change.amount : change.amount_chf || 0),
      })
    }
  }
  return rows.sort((a, b) => String(b.at).localeCompare(String(a.at)))
}

export function hourOf(iso) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Zurich',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export function report(orders, { from, to }) {
  const inRange = (orders || []).filter(order => order.day >= from && order.day <= to)
  const paid = inRange.filter(order => order.status === 'paid')
  const totals = summarize(inRange)
  const items = new Map()
  const hours = {}
  const days = {}
  for (const order of inRange) {
    if (order.status !== 'paid' && order.status !== 'refunded') continue
    const discount = Number(order.discountChf || order.discount_chf || 0)
    const total = Number(order.total || 0)
    const day = days[order.day] || (days[order.day] = { orders: 0, gross: 0, discounts: 0, refunds: 0, net: 0 })
    day.gross = round2(day.gross + total + discount)
    day.discounts = round2(day.discounts + discount)
    if (order.status === 'paid') day.orders += 1
    else day.refunds = round2(day.refunds + total)
  }
  for (const order of paid) {
    const hour = hourOf(order.createdAt || order.created_at)
    if (hour) hours[hour] = round2((hours[hour] || 0) + Number(order.total || 0))
    for (const line of order.lines || []) {
      const name = line.name || line.item || ''
      const hit = items.get(name) || { name, qty: 0, revenue: 0 }
      hit.qty += Number(line.qty) || 0
      hit.revenue = round2(hit.revenue + Number(line.chargedChf != null ? line.chargedChf : line.charged_chf != null ? line.charged_chf : (Number(line.unit || line.unit_price_chf) || 0) * (Number(line.qty) || 0)))
      items.set(name, hit)
    }
  }
  for (const day of Object.values(days)) day.net = round2(day.gross - day.discounts - day.refunds)
  return {
    ...totals,
    items: [...items.values()].sort((a, b) => b.revenue - a.revenue || b.qty - a.qty),
    hours,
    days: Object.entries(days).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([day, row]) => ({ day, ...row })),
  }
}

export function searchReceipts(orders, { q = '', method = '', service = '' } = {}) {
  const query = String(q || '').trim().toLowerCase()
  return (orders || []).filter(order => {
    if (method && currentPay(order) !== method) return false
    if (service && order.service !== service) return false
    if (!query) return true
    const amount = Number(order.total || 0).toFixed(2)
    const hay = [order.seq, order.order_no, amount, order.customer, order.total].join(' ').toLowerCase()
    return hay.includes(query)
  })
}

export function groupByDate(orders) {
  const groups = new Map()
  for (const order of orders || []) {
    const day = order.day || ''
    if (!groups.has(day)) groups.set(day, [])
    groups.get(day).push(order)
  }
  return [...groups.entries()].sort((a, b) => a[0] < b[0] ? 1 : -1)
}

export function sheetToOrders(payload) {
  const lines = payload?.lines || []
  const corrections = payload?.corrections || []
  return (payload?.orders || []).map(row => ({
    id: String(row.order_id || ''),
    day: String(row.date || '').slice(0, 10),
    seq: row.order_no || '',
    createdAt: row.created_at || '',
    customer: row.customer || '',
    status: row.status || '',
    total: Number(row.total_chf) || 0,
    discountChf: Number(row.discount_chf) || 0,
    vatChf: Number(row.vat_chf) || 0,
    netChf: Number(row.net_chf) || 0,
    paymentMethod: row.payment_method || '',
    service: row.service || '',
    type: row.type || '',
    note: row.note || '',
    cashRounding: row.cash_rounding_chf != null && row.cash_rounding_chf !== '' ? Number(row.cash_rounding_chf) : 0,
    lines: lines.filter(line => String(line.order_id) === String(row.order_id)).map(line => ({
      name: line.item || '',
      qty: Number(line.qty) || 0,
      unit: Number(line.unit_price_chf) || 0,
      chargedChf: line.charged_chf != null && line.charged_chf !== '' ? Number(line.charged_chf) : Number(line.line_total_chf) || 0,
      vatRate: Number(line.vat_rate) || 0,
      vatChf: Number(line.vat_chf) || 0,
      netChf: Number(line.net_chf) || 0,
      discountChf: Number(line.discount_chf) || 0,
      size: line.size || '',
      note: line.note || '',
    })),
    corrections: corrections.filter(change => String(change.order_id) === String(row.order_id)).map(change => ({
      at: change.created_at || '',
      oldMethod: change.old_method || '',
      newMethod: change.new_method || '',
      amount: Number(change.amount_chf) || 0,
      reason: change.reason || '',
      note: change.note || '',
    })),
  }))
}
