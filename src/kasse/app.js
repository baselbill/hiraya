import './kasse.css'
import rawMenu from 'kasse:menu'
import { buildCatalog, money } from './menu.js'
import { loadOrders, saveOrders, nextSeq, zurichDay, zurichTime, loadShifts, saveShifts } from './store.js'
import { enqueueOrder, enqueueCorrection, enqueueShift, enqueueMove, querySheet, endpointReady, flushQueue, queueLength, unlock, getSession, setSession, setBossPin, clearBossPin } from './sync.js'
import { viewportChange } from './viewport.js'
import { sourceField } from './source.js'
import { priceLines, sumPriced } from './price.js'
import { payBackView, leaveChargeFields } from './pay.js'
import { needsClearConfirm, freshTicket, CLEAR_LABEL, CLEAR_ASK, CLEAR_CANCEL, CLEAR_YES, PARK_LABEL, PARK_ASK, PARK_DELETE, PARK_BACK, RESUME_LABEL, canPark, waitingCount, storeCharged } from './ticket.js'
import { amountDue, roundingText, ROUNDING_LABEL, amountToRefund, changeFrom } from './cash.js'
import { summarize, voids, rangeFor, addDays, report, searchReceipts, groupByDate, sheetToOrders, currentPay, vatKey, csvDocument, attachRounding } from './books.js'

const catalog = buildCatalog(rawMenu)
const PICKUP = ['asap', '+15', '+30', '+45']
const WIDE_QUERY = '(min-width: 768px)'

const UI = {
  en: {
    title: 'Till', pinWrong: 'Wrong passcode', pinShort: 'Use more than 4 digits', pinLocked: 'Locked for 15 minutes', pinOffline: 'Till is offline', preview: 'Preview · no SumUp',
    till: 'Till', open: 'Open', today: 'Today', lock: 'Lock',
    walkin: 'Walk-in', phone: 'Phone', asap: 'ASAP',
    dinein: 'Dine in', takeout: 'Takeout', delivery: 'Delivery',
    vat: 'VAT', discounts: 'Discounts', search: 'Search dishes', fav: 'Favourite',
    details: 'Details', orderDetails: 'Order details', lineTitle: 'Item', lineNote: 'Note for this item',
    shift: 'Shift', receipts: 'Receipts', reports: 'Reports',
    openDay: 'Open the day', startingCash: 'Starting cash', cashIn: 'Cash in', cashOut: 'Cash out',
    reasonShort: 'Reason', counted: 'Counted drawer', expected: 'Expected cash', difference: 'Difference',
    closeDay: 'Close the day', dayClosed: 'This day is closed.',
    dayLocked: 'This day is closed. No boss PIN is set, so it stays locked.',
    bossNeed: 'This day is closed. Enter the boss PIN.', bossWrong: 'That boss PIN was not accepted.',
    gross: 'Gross', refunds: 'Refunds', net: 'Net', voids: 'Refunds and voids',
    noMoves: 'No cash moves.', noVoids: 'No refunds, cancellations or payment changes.',
    sheetOffline: 'The sheet could not be read.', loading: 'Loading…',
    todayR: 'Today', yesterday: 'Yesterday', thisWeek: 'This week', lastWeek: 'Last week',
    thisMonth: 'This month', lastMonth: 'Last month', custom: 'Custom',
    byPay: 'By payment', byType: 'By type', byItem: 'By item', byHour: 'By hour', byDay: 'By day',
    qty: 'Qty', revenue: 'Revenue', exportReport: 'Export report', exportReceipts: 'Export receipts',
    all: 'All', item: 'Item', hour: 'Hour',
    '+15': '+15 min', '+30': '+30 min', '+45': '+45 min',
    customer: 'Name or phone', note: 'Note', empty: 'Nothing selected yet.',
    cart: 'List', menu: 'Menu', save: 'Charge', openOrders: 'Open orders',
    card: 'Card', twint: 'TWINT', cash: 'Cash', changeDue: 'Change', noChange: 'No change',
    confirm: 'Confirm', newSale: 'New sale', wrongPay: 'Wrong payment type', changePay: 'Change payment',
    reasonWrong: 'Tapped the wrong button', reasonSwitch: 'Customer switched', reasonOther: 'Other',
    reasonHint: 'Reason', oldMethod: 'Was', newMethod: 'Now', refund: 'Refund',
    sumupEnter: 'Enter', sumupNow: 'in SumUp now', methods: 'By method',
    noneOpen: 'No open orders.', back: 'Back', sumup: 'Type into SumUp',
    notePrefix: 'Note', pickup: 'Pickup', paid: 'Mark paid', cancel: 'Cancel',
    orders: 'Orders', openStat: 'Open', paidStat: 'Paid', sales: 'Sales',
    csv: 'Export CSV', close: 'Close',
    noItems: 'No dishes.', spicy: 'spicy', nr: 'No.', notFound: 'Order not found.',
    less: 'less', more: 'more', local: 'Local', synced: 'Synced', waiting: 'waiting',
  },
  de: {
    title: 'Kasse', pinWrong: 'Falscher Code', pinShort: 'Mehr als 4 Ziffern', pinLocked: '15 Minuten gesperrt', pinOffline: 'Kasse ist offline', preview: 'Vorschau · kein SumUp',
    till: 'Kasse', open: 'Offen', today: 'Heute', lock: 'Sperren',
    walkin: 'Vor Ort', phone: 'Telefon', asap: 'Sofort',
    dinein: 'Hier essen', takeout: 'Mitnehmen', delivery: 'Lieferung',
    vat: 'MwSt', discounts: 'Rabatte', search: 'Gerichte suchen', fav: 'Favorit',
    details: 'Angaben', orderDetails: 'Angaben zur Bestellung', lineTitle: 'Position', lineNote: 'Notiz zur Position',
    shift: 'Schicht', receipts: 'Belege', reports: 'Bericht',
    openDay: 'Tag öffnen', startingCash: 'Wechselgeld', cashIn: 'Einlage', cashOut: 'Entnahme',
    reasonShort: 'Grund', counted: 'Gezählte Kasse', expected: 'Soll-Kasse', difference: 'Differenz',
    closeDay: 'Tag abschliessen', dayClosed: 'Dieser Tag ist abgeschlossen.',
    dayLocked: 'Dieser Tag ist abgeschlossen. Es ist kein Chef-PIN gesetzt, deshalb bleibt er zu.',
    bossNeed: 'Dieser Tag ist abgeschlossen. Chef-PIN eingeben.', bossWrong: 'Der Chef-PIN stimmt nicht.',
    gross: 'Brutto', refunds: 'Rückerstattungen', net: 'Netto', voids: 'Rückerstattungen und Stornos',
    noMoves: 'Keine Kassenbewegungen.', noVoids: 'Keine Rückerstattungen, Stornos oder Zahlungsänderungen.',
    sheetOffline: 'Die Tabelle konnte nicht gelesen werden.', loading: 'Laden…',
    todayR: 'Heute', yesterday: 'Gestern', thisWeek: 'Diese Woche', lastWeek: 'Letzte Woche',
    thisMonth: 'Dieser Monat', lastMonth: 'Letzter Monat', custom: 'Eigen',
    byPay: 'Nach Zahlung', byType: 'Nach Art', byItem: 'Nach Gericht', byHour: 'Nach Stunde', byDay: 'Nach Tag',
    qty: 'Zahl', revenue: 'Umsatz', exportReport: 'Bericht exportieren', exportReceipts: 'Belege exportieren',
    all: 'Alle', item: 'Gericht', hour: 'Stunde',
    '+15': '+15 Min', '+30': '+30 Min', '+45': '+45 Min',
    customer: 'Name oder Telefon', note: 'Notiz', empty: 'Noch nichts gewählt.',
    cart: 'Liste', menu: 'Karte', save: 'Kassieren', openOrders: 'Offene Bestellungen',
    card: 'Karte', twint: 'TWINT', cash: 'Bar', changeDue: 'Rückgeld', noChange: 'Kein Rückgeld',
    confirm: 'Bestätigen', newSale: 'Neue Bestellung', wrongPay: 'Falsche Zahlungsart', changePay: 'Zahlung ändern',
    reasonWrong: 'Falsche Taste', reasonSwitch: 'Gast hat gewechselt', reasonOther: 'Anderes',
    reasonHint: 'Grund', oldMethod: 'Bisher', newMethod: 'Neu', refund: 'Rückerstattung',
    sumupEnter: 'Jetzt', sumupNow: 'in SumUp eingeben', methods: 'Nach Art',
    noneOpen: 'Keine offenen Bestellungen.', back: 'Zurück', sumup: 'In SumUp eingeben',
    notePrefix: 'Notiz', pickup: 'Abholung', paid: 'Bezahlt', cancel: 'Stornieren',
    orders: 'Bestellungen', openStat: 'Offen', paidStat: 'Bezahlt', sales: 'Umsatz',
    csv: 'CSV exportieren', close: 'Schliessen',
    noItems: 'Keine Gerichte.', spicy: 'scharf', nr: 'Nr.', notFound: 'Bestellung nicht gefunden.',
    less: 'weniger', more: 'mehr', local: 'Nur hier', synced: 'Synchron', waiting: 'warten',
  },
}

function loadLang() {
  try {
    const stored = localStorage.getItem('hiraya-kasse-lang')
    if (stored === 'de' || stored === 'en') return stored
  } catch { /* private mode */ }
  return 'en'
}

function t(key) {
  return (UI[state.lang] || UI.en)[key] || UI.en[key] || key
}

const state = {
  lang: loadLang(),
  unlocked: Boolean(getSession()),
  pin: '',
  pinError: '',
  section: catalog[0]?.name || '',
  view: 'order',
  cartOpen: true,
  service: '',
  query: '',
  orderDiscount: null,
  orderFixed: '',
  detailsOpen: false,
  lineEdit: null,
  clearAsk: false,
  parkId: '',
  shifts: loadShifts(),
  shiftCash: '100',
  moveAmount: '',
  moveReason: '',
  counted: '',
  receiptQuery: '',
  receiptMethod: '',
  receiptService: '',
  reportPreset: 'today',
  reportFrom: '',
  reportTo: '',
  sheetData: null,
  sheetError: '',
  bossPrompt: null,
  pendingBoss: null,
  customer: '',
  pickup: 'asap',
  note: '',
  lines: [],
  orders: loadOrders(),
  openId: null,
  sizeFor: null,
  payMethod: '',
  tender: 0,
  reason: '',
  reasonNote: '',
  reasonFor: '',
  wrongUntil: 0,
}

const app = document.getElementById('app')
let suppressClick = false
let revealLineId = null

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
}

function text(de, en) {
  if (state.lang === 'en' && en) return en
  return de || en || ''
}

function sectionLabel(section) {
  return text(section.name, section.en)
}

function sizeLabel(size) {
  return text(size.labelDe, size.labelEn)
}

function isDrink(item) {
  return item?.section === 'Getränke'
}

function shownSize(item, size) {
  if (isDrink(item)) return ''
  return sizeLabel(size)
}

function lineSize(line) {
  return text(line.sizeDe || line.size || '', line.sizeEn || '')
}

function langToggle() {
  return `<div class="lang" role="group" aria-label="EN DE">
    <button type="button" data-lang="en" aria-pressed="${state.lang === 'en'}">EN</button>
    <span class="bar" aria-hidden="true">|</span>
    <button type="button" data-lang="de" aria-pressed="${state.lang === 'de'}">DE</button>
  </div>`
}

function setLang(lang) {
  state.lang = lang
  try { localStorage.setItem('hiraya-kasse-lang', lang) } catch { /* ignore */ }
  document.documentElement.lang = lang
  render()
}

function lineKey(item, size) {
  return item.key + '|' + size.id
}

function addLine(item, size) {
  const id = lineKey(item, size)
  const hit = state.lines.find(l => l.id === id)
  if (hit) hit.qty += 1
  else state.lines.push({
    id, key: item.key, name: item.name, section: item.section,
    sizeDe: isDrink(item) ? '' : size.labelDe,
    sizeEn: isDrink(item) ? '' : size.labelEn,
    unit: size.price, qty: 1,
  })
  state.cartOpen = true
  revealLineId = id
  render()
}

function totalOf(lines) {
  return lines.reduce((sum, l) => sum + l.unit * l.qty, 0)
}

const PRESETS = [{ name: '10%', percent: 10 }, { name: '15%', percent: 15 }]
const FAV_KEY = 'hiraya-kasse-favs'

function vatRate(service) {
  if (service === 'dine-in') return 0.081
  if (service === 'takeout' || service === 'delivery') return 0.026
  return 0
}

function rateLabel(rate) {
  if (Math.abs(rate - 0.081) < 0.0001) return '8.1%'
  if (Math.abs(rate - 0.026) < 0.0001) return '2.6%'
  return ''
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100
}

function favSet() {
  try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]')) } catch { return new Set() }
}

function visibleItems(section) {
  const q = state.query.trim().toLowerCase()
  const favs = favSet()
  let items = q ? catalog.flatMap(group => group.items || []) : (section?.items || [])
  if (q) items = items.filter(item => [item.name, item.descDe, item.descEn, item.key].join(' ').toLowerCase().includes(q))
  return [...items].sort((a, b) => {
    const af = favs.has(a.key) ? 0 : 1
    const bf = favs.has(b.key) ? 0 : 1
    if (af !== bf) return af - bf
    return Number(b.pick) - Number(a.pick)
  })
}

function pricedLines() {
  return priceLines(state.lines, {
    orderPercent: state.orderDiscount?.percent || 0,
    orderAmount: state.orderFixed,
    rate: vatRate(state.service),
  })
}

function payableSummary(rows = pricedLines()) {
  return { ...sumPriced(rows), rate: vatRate(state.service) }
}

function discountRecords(rows) {
  const records = []
  const percent = state.orderDiscount?.percent
  if (percent === 10 || percent === 15) {
    const base = round2(rows.reduce((sum, row) => sum + (row.menu - row.lineDiscount), 0))
    records.push({
      name: state.orderDiscount.name,
      percent,
      amountChf: round2(base * percent / 100),
      scope: 'order',
    })
  }
  for (const row of rows) {
    if (!row.line.discount?.percent) continue
    records.push({
      name: row.line.discount.name,
      percent: row.line.discount.percent,
      amountChf: row.lineDiscount,
      scope: 'line',
      lineId: row.line.id,
    })
  }
  return records
}

function todayOrders() {
  const day = zurichDay()
  return state.orders.filter(o => o.day === day && o.status !== 'cancelled')
}

function render() {
  document.documentElement.lang = state.lang
  const scroll = document.querySelector('.items')?.scrollTop || 0
  const lineScroll = document.querySelector('.lines')?.scrollTop || 0
  const reveal = revealLineId
  revealLineId = null
  app.innerHTML = state.unlocked ? shell() : pinScreen()
  const items = document.querySelector('.items')
  if (items) items.scrollTop = scroll
  const lines = document.querySelector('.lines')
  if (lines && !reveal) lines.scrollTop = lineScroll
  bind()
  if (reveal) revealLine(reveal)
}

function revealLine(id) {
  const box = document.querySelector('.lines')
  const el = box?.querySelector(`[data-line-id="${CSS.escape(id)}"]`)
  if (!box || !el) return
  const top = el.offsetTop
  const bottom = top + el.offsetHeight
  if (top < box.scrollTop) box.scrollTop = top
  else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight
}

function pinScreen() {
  const slots = Math.max(6, state.pin.length)
  const dots = Array.from({ length: slots }, (_, i) => `<i class="${i < state.pin.length ? 'on' : ''}"></i>`).join('')
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']
    .map(k => `<button type="button" data-digit="${k}" class="${k === 'del' || k === 'ok' ? 'ghost' : ''}">${k === 'del' ? '⌫' : k === 'ok' ? 'OK' : k}</button>`)
    .join('')
  return `<div class="pin">
    ${langToggle()}
    <div class="mark" aria-hidden="true"><span>平</span><span>屋</span></div>
    <h1>${esc(t('title'))}</h1>
    <div class="dots" aria-label="Passcode">${dots}</div>
    <div class="err">${esc(state.pinError)}</div>
    <div class="keys">${keys}</div>
  </div>`
}

function shell() {
  const wide = window.matchMedia(WIDE_QUERY).matches
  return `<div class="shell">
    <header class="top">
      <div class="brand"><div class="mark" aria-hidden="true"><span>平</span><span>屋</span></div><strong>Hira<em>ya</em></strong></div>
      <span class="preview-tag">${esc(t('preview'))}</span>
      <span class="sync" data-sync>${esc(syncLabel())}</span>
      ${langToggle()}
      <div class="navs">
        <button type="button" class="nav" data-view="order" aria-pressed="${state.view === 'order'}">${esc(t('till'))}</button>
        <button type="button" class="nav" data-view="open" aria-pressed="${state.view === 'open'}">${esc(t('open'))}${waitingCount(state.orders, state.parkId) ? `<span class="count">${waitingCount(state.orders, state.parkId)}</span>` : ''}</button>
        <button type="button" class="nav" data-view="today" aria-pressed="${state.view === 'today'}">${esc(t('today'))}</button>
        <button type="button" class="nav" data-view="shift" aria-pressed="${state.view === 'shift'}">${esc(t('shift'))}</button>
        <button type="button" class="nav" data-view="receipts" aria-pressed="${state.view === 'receipts'}">${esc(t('receipts'))}</button>
        <button type="button" class="nav" data-view="reports" aria-pressed="${state.view === 'reports'}">${esc(t('reports'))}</button>
        <button type="button" class="nav" data-lock>${esc(t('lock'))}</button>
      </div>
    </header>
    <div class="stage ${state.view === 'order' ? 'order' : ''} ${state.view === 'order' && wide ? 'wide' : ''}">
      ${stageBody(wide)}
      ${state.view === 'order' && state.detailsOpen ? detailsSheet() : ''}
      ${state.view === 'order' && state.lineEdit ? lineSheet() : ''}
    </div>
    ${state.sizeFor ? sizeSheet() : ''}
    ${state.bossPrompt ? bossSheet() : ''}
    ${state.clearAsk ? clearAsk() : ''}
  </div>`
}

function orderView(wide) {
  const section = catalog.find(s => s.id === state.section) || catalog[0]
  const cards = visibleItems(section).map(itemCard).join('')
  const tabs = catalog.map(s => `<button type="button" data-section="${esc(s.id)}" aria-pressed="${s.id === section?.id}">${esc(sectionLabel(s))}</button>`).join('')
  const collapsed = !wide && !state.cartOpen
  return `<div class="items"><label class="search"><input data-search placeholder="${esc(t('search'))}" value="${esc(state.query)}" /></label>${cards || `<p>${esc(t('noItems'))}</p>`}</div>
    <nav class="tabs" aria-label="${esc(t('till'))}">${tabs}</nav>
    <aside class="ticket ${collapsed ? 'collapsed' : ''}">${ticketInner(wide)}</aside>`
}

function itemCard(item) {
  const [first, ...rest] = item.sizes
  const badges = [
    item.pick ? '<span class="badge">★ Gher</span>' : '',
    item.veg ? `<span class="badge v">${esc(item.veg)}</span>` : '',
    item.spicy ? `<span class="badge hot">${esc(t('spicy'))}</span>` : '',
  ].join('')
  const desc = text(item.descDe, item.descEn)
  const note = text(item.noteDe, item.noteEn)
  const chips = rest.map(s => {
    const label = shownSize(item, s)
    return `<button type="button" class="chip" data-size="${esc(item.key)}" data-size-id="${s.id}">${esc(label ? label + ' ' : '')}${money(s.price)}</button>`
  }).join('')
  const mainLabel = shownSize(item, first)
  const fav = favSet().has(item.key)
  return `<article class="item ${item.pick ? 'pick' : ''} ${fav ? 'fav' : ''}" data-item="${esc(item.key)}">
    <div class="nm"><span>${esc(item.name)}</span><button type="button" class="star" data-fav="${esc(item.key)}" aria-pressed="${fav}" aria-label="${esc(t('fav'))}">★</button></div>
    ${badges ? `<div class="meta">${badges}</div>` : ''}
    ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
    ${note ? `<div class="note">${esc(note)}</div>` : ''}
    <div class="price-row">
      <button type="button" class="add-main" data-add="${esc(item.key)}" data-size-id="${first.id}">${esc(mainLabel ? mainLabel + ' · ' : '')}${money(first.price)}</button>
      ${chips}
    </div>
  </article>`
}

function lineExtra(line) {
  const bits = []
  if (lineSize(line)) bits.push(lineSize(line))
  if (line.discount?.percent) bits.push('− ' + line.discount.percent + '%')
  if ((line.note || '').trim()) bits.push(line.note.trim())
  return bits.join(' · ')
}

function discountLabel(amount) {
  return '− ' + money(amount)
}

function detailsSummary() {
  const bits = []
  if (state.service === 'takeout' || state.service === 'delivery') {
    if (state.pickup && state.pickup !== 'asap') bits.push(t(state.pickup))
    if (state.customer.trim()) bits.push(state.customer.trim())
  }
  if (state.orderDiscount) bits.push('− ' + state.orderDiscount.name)
  if (Number(state.orderFixed) > 0) bits.push(discountLabel(state.orderFixed))
  if (state.note.trim()) bits.push(t('note'))
  return bits.length ? `${t('details')} · ${bits.join(' · ')}` : t('details')
}

function ticketInner(wide) {
  const rows = pricedLines()
  const lines = rows.map(row => `<div class="line" data-line-id="${esc(row.line.id)}">
    <button type="button" class="line-main" data-line-open="${esc(row.line.id)}">
      <span class="who">${esc(row.line.name)}</span>
      <span class="sz">${esc(lineExtra(row.line))}</span>
      <span class="amt">${money(row.charged)}</span>
    </button>
    <div class="qty">
      <button type="button" data-qty="${esc(row.line.id)}" data-dir="-1" aria-label="${esc(t('less'))}">−</button>
      <span>${row.line.qty}</span>
      <button type="button" data-qty="${esc(row.line.id)}" data-dir="1" aria-label="${esc(t('more'))}">+</button>
    </div>
  </div>`).join('')
  const services = [['dine-in', 'dinein'], ['takeout', 'takeout'], ['delivery', 'delivery']]
    .map(([id, key]) => `<button type="button" data-service="${id}" aria-pressed="${state.service === id}">${esc(t(key))}</button>`).join('')
  const priced = payableSummary(rows)
  const meta = [
    state.service ? `${t('vat')} ${rateLabel(priced.rate)} ${money(priced.vat)}` : '',
    priced.discount > 0 ? `${t('discounts')} ${discountLabel(priced.discount)}` : '',
  ].filter(Boolean).join(' · ')
  const metaLine = `<div class="vat-line" data-ticket-meta>${esc(meta)}</div>`
  return `<header>
      <div class="modes service">${services}</div>
      <div class="ticket-tools">
        <button type="button" class="park-order" data-park ${canPark(state.lines) ? '' : 'disabled'}>${esc(PARK_LABEL)}</button>
        <button type="button" class="clear-order" data-clear>${esc(CLEAR_LABEL)}</button>
        <button type="button" class="details-chip" data-details>${esc(detailsSummary())}</button>
      </div>
    </header>
    <div class="lines">${lines || `<div class="empty">${esc(t('empty'))}</div>`}</div>
    <div class="foot">
      ${wide ? '' : `<button type="button" class="wide-btn ghost" data-cart style="background:#faf3e2;color:#1a1410">${state.cartOpen ? esc(t('menu')) : esc(t('cart'))}</button>`}
      <div><div class="total">${money(priced.charged)}</div>${metaLine}</div>
      <button type="button" class="save" data-save ${state.lines.length && state.service ? '' : 'disabled'}>${esc(t('save'))}</button>
    </div>`
}

function clearAsk() {
  const parked = state.clearAsk === 'parked'
  const actions = parked
    ? `<button type="button" class="wide-btn ghost" data-clear-cancel>${esc(CLEAR_CANCEL)}</button>
       <button type="button" class="wide-btn ghost" data-park-back>${esc(PARK_BACK)}</button>
       <button type="button" class="wide-btn ink" data-park-delete>${esc(PARK_DELETE)}</button>`
    : `<button type="button" class="wide-btn ghost" data-clear-cancel>${esc(CLEAR_CANCEL)}</button>
       <button type="button" class="wide-btn ink" data-clear-yes>${esc(CLEAR_YES)}</button>`
  return `<div class="boss-sheet" role="dialog" aria-modal="true">
    <div class="sheet-card clear-ask">
      <h2>${esc(parked ? PARK_ASK : CLEAR_ASK)}</h2>
      <div class="clear-actions${parked ? ' parked' : ''}">${actions}</div>
    </div>
  </div>`
}

function detailsSheet() {
  const away = state.service === 'takeout' || state.service === 'delivery'
  const presets = PRESETS.map(preset => `<button type="button" data-order-off="${preset.percent}" aria-pressed="${state.orderDiscount?.percent === preset.percent}">${esc(preset.name)}</button>`).join('')
  const when = PICKUP.map(id => `<button type="button" data-pickup="${id}" aria-pressed="${state.pickup === id}">${esc(t(id))}</button>`).join('')
  const awayFields = away ? `<div class="when">${when}</div><input data-customer placeholder="${esc(t('customer'))}" value="${esc(state.customer)}" />` : ''
  return `<div class="drawer" data-sheet="details">
    <div class="sheet-card">
      <div class="sheet-head"><h2>${esc(t('orderDetails'))}</h2><button type="button" data-close-details>${esc(t('close'))}</button></div>
      <div class="modes presets">${presets}</div>
      <input data-order-chf inputmode="decimal" placeholder="${esc(t('discounts'))} CHF" value="${esc(state.orderFixed)}" />
      ${awayFields}
      <textarea data-note placeholder="${esc(t('note'))}" rows="2">${esc(state.note)}</textarea>
    </div>
  </div>`
}

function lineSheet() {
  const line = state.lines.find(item => item.id === state.lineEdit)
  if (!line) return ''
  const presets = PRESETS.map(preset => `<button type="button" data-line-off="${esc(line.id)}" data-percent="${preset.percent}" aria-pressed="${line.discount?.percent === preset.percent}">${esc(preset.name)}</button>`).join('')
  return `<div class="drawer" data-sheet="line">
    <div class="sheet-card">
      <div class="sheet-head"><h2>${esc(line.name)}</h2><button type="button" data-close-line>${esc(t('close'))}</button></div>
      <div class="modes presets">${presets}</div>
      <textarea data-line-note placeholder="${esc(t('lineNote'))}" rows="2">${esc(line.note || '')}</textarea>
    </div>
  </div>`
}

function stageBody(wide) {
  if (state.view === 'order') return orderView(wide)
  if (state.view === 'open') return openView()
  if (state.view === 'detail') return detailView()
  if (state.view === 'charge') return chargeView()
  if (state.view === 'cash') return cashView()
  if (state.view === 'payconfirm') return payConfirmView()
  if (state.view === 'done') return doneView()
  if (state.view === 'paychange') return payChangeView()
  if (state.view === 'reason') return reasonView()
  if (state.view === 'shift') return shiftView()
  if (state.view === 'receipts') return receiptsView()
  if (state.view === 'reports') return reportsView()
  return todayView()
}

const NOTES = [10, 20, 50, 100, 200, 1000]
const METHODS = ['card', 'twint', 'cash']

function channelLabel(order) {
  if (order?.service === 'dine-in') return t('dinein')
  if (order?.service === 'takeout') return t('takeout')
  if (order?.service === 'delivery') return t('delivery')
  if (order?.type === 'phone') return t('phone')
  if (order?.type === 'walkin' || order?.type === 'walk-in') return t('walkin')
  return ''
}

function methodLabel(method) {
  if (method === 'card') return t('card')
  if (method === 'twint') return t('twint')
  if (method === 'cash') return t('cash')
  return method || ''
}

function currentMethod(order) {
  const rows = (order?.corrections || []).filter(row => METHODS.includes(row.newMethod))
  if (rows.length) return rows[rows.length - 1].newMethod
  return order?.paymentMethod || ''
}

function cashNotes(total) {
  return NOTES.filter(note => note + 0.001 >= total).slice(0, 3)
}

function payScreen(inner) {
  return `<div class="pay-screen">${inner}</div>`
}

function chargeView() {
  const rows = pricedLines()
  const priced = payableSummary(rows)
  const list = rows.map(row => `<div class="pay-line"><div><b>${esc(row.line.name)}</b><div>${esc(lineExtra(row.line))} · × ${row.line.qty}</div></div><b>${money(row.charged)}</b></div>`).join('')
  const off = priced.discount > 0 ? `<div class="hint">${esc(t('discounts'))} ${discountLabel(priced.discount)}</div>` : ''
  const buttons = METHODS.map(method => `<button type="button" class="pay-${method}" data-pay="${method}">${esc(t(method))}</button>`).join('')
  return payScreen(`<button type="button" class="wide-btn ghost pay-back" data-back-order>${esc(t('back'))}</button><div class="hint">${esc(t('save'))}</div><div class="pay-lines">${list}</div>${off}<div class="sum">${money(priced.charged)}</div><div class="pay-methods">${buttons}</div>`)
}

function cashView() {
  const bill = amountDue(payableSummary().charged, 'cash')
  const notes = cashNotes(bill.due).map(note => `<button type="button" data-cash="${note}" aria-pressed="${state.tender === note}">${money(note)}</button>`).join('')
  const change = state.tender ? changeFrom(state.tender, bill.due) : null
  const changeText = change == null ? '' : change <= 0 ? t('noChange') : `${t('changeDue')} ${money(change)}`
  const honest = bill.rounding ? `<div class="hint">${money(bill.exact)}</div><div class="rounding">${esc(roundingText(bill.rounding))}</div>` : ''
  return payScreen(`<button type="button" class="wide-btn ghost" data-view="charge">${esc(t('back'))}</button>${honest}<div class="sum">${money(bill.due)}</div><div class="pay-methods">${notes}</div><div class="hint">${esc(changeText)}</div><button type="button" class="save" data-cash-continue ${state.tender ? '' : 'disabled'}>${esc(t('confirm'))}</button>`)
}

function payConfirmView() {
  const correcting = state.reasonFor === 'change'
  const order = state.orders.find(item => item.id === state.openId)
  const exact = correcting ? order?.total || 0 : payableSummary().charged
  const bill = correcting ? { due: exact, rounding: 0 } : amountDue(exact, state.payMethod)
  const heading = `${methodLabel(state.payMethod).toUpperCase()}, ${money(bill.due)}`
  const roundLine = bill.rounding ? `<div class="rounding">${esc(roundingText(bill.rounding))}</div>` : ''
  const sumup = !correcting && state.payMethod === 'card' ? `<div class="hint">${esc(t('sumupEnter'))} ${money(bill.due)} ${esc(t('sumupNow'))}</div>` : ''
  const cashChange = !correcting && state.payMethod === 'cash' ? `<div class="hint">${state.tender - bill.due > 0 ? `${esc(t('changeDue'))} ${money(changeFrom(state.tender, bill.due))}` : esc(t('noChange'))}</div>` : ''
  const compare = correcting ? `<div class="hint">${esc(t('oldMethod'))}: ${esc(methodLabel(currentMethod(order)))}</div><div class="hint">${esc(t('newMethod'))}: ${esc(methodLabel(state.payMethod))}</div><div class="hint">${money(exact)}</div>` : ''
  return payScreen(`<button type="button" class="wide-btn ghost" data-back-pay>${esc(t('back'))}</button><div class="sum">${esc(heading)}</div>${roundLine}${sumup}${cashChange}${compare}<button type="button" class="save" data-pay-confirm>${esc(t('confirm'))}</button>`)
}

function doneView() {
  const wrong = Date.now() < state.wrongUntil
  return payScreen(`<div class="sum">${esc(t('paid'))}</div><button type="button" class="save" data-new-sale>${esc(t('newSale'))}</button>${wrong ? `<button type="button" class="wide-btn ink" data-wrong-pay>${esc(t('wrongPay'))}</button>` : ''}`)
}

function payChangeView() {
  const order = state.orders.find(item => item.id === state.openId)
  if (!order) return `<div class="detail"><p>${esc(t('notFound'))}</p></div>`
  const buttons = METHODS.filter(method => method !== currentMethod(order)).map(method => `<button type="button" class="pay-${method}" data-new-method="${method}">${esc(t(method))}</button>`).join('')
  return payScreen(`<button type="button" class="wide-btn ghost" data-view="detail">${esc(t('back'))}</button><div class="hint">${esc(t('changePay'))}</div><div class="sum">${money(order.total)}</div><div class="hint">${esc(methodLabel(currentMethod(order)))}</div><div class="pay-methods">${buttons}</div>`)
}

function reasonView() {
  const choices = [
    ['wrong-button', 'reasonWrong'],
    ['customer-switched', 'reasonSwitch'],
    ['other', 'reasonOther'],
  ].map(([id, key]) => `<button type="button" data-reason="${id}" aria-pressed="${state.reason === id}">${esc(t(key))}</button>`).join('')
  const note = state.reason === 'other' ? `<textarea data-reason-note placeholder="${esc(t('reasonHint'))}" rows="2">${esc(state.reasonNote)}</textarea>` : ''
  const ready = state.reason && (state.reason !== 'other' || state.reasonNote.trim())
  return payScreen(`<button type="button" class="wide-btn ghost" data-back-pay>${esc(t('back'))}</button><div class="hint">${esc(t('reasonHint'))}</div><div class="pay-methods reasons">${choices}</div>${note}<button type="button" class="save" data-reason-continue ${ready ? '' : 'disabled'}>${esc(t('confirm'))}</button>`)
}

function openView() {
  const open = state.orders.filter(o => o.status === 'open' && o.id !== state.parkId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const rows = open.map(o => `<button type="button" class="order-row" data-resume="${esc(o.id)}">
    <span>${esc(t('nr'))} ${o.seq} · ${esc(zurichTime(o.createdAt))}${o.customer ? ` · ${esc(o.customer)}` : ''}${channelLabel(o) ? ` · ${esc(channelLabel(o))}` : ''}</span>
    <span>${money(o.total)}</span>
  </button>`).join('')
  return `<div class="list-view"><h2>${esc(t('openOrders'))}</h2>${rows || `<p>${esc(t('noneOpen'))}</p>`}</div>`
}

function detailView() {
  const o = state.orders.find(x => x.id === state.openId)
  if (!o) return `<div class="detail"><p>${esc(t('notFound'))}</p></div>`
  const lines = o.lines.map(l => `<div class="line"><div><div class="who">${esc(l.name)}</div><div class="sz">${esc(lineSize(l) ? lineSize(l) + ' × ' : '× ')}${l.qty}${l.discount ? ` · ${esc(l.discount.name)}` : ''}${l.note ? ` · ${esc(l.note)}` : ''}</div></div><strong>${money(l.chargedChf != null ? l.chargedChf : l.unit * l.qty)}</strong></div>`).join('')
  return `<div class="detail">
    <button type="button" class="wide-btn ghost" data-view="open">${esc(t('back'))}</button>
    <div class="hint">${esc(t('nr'))} ${o.seq} · ${esc(o.day)} ${zurichTime(o.createdAt)}${channelLabel(o) ? ` · ${esc(channelLabel(o))}` : ''}</div>
    <div class="hint">${esc(t('sumup'))}</div>
    <div class="sum">${money(o.total)}</div>
    ${o.cashRounding ? `<div class="rounding">${esc(roundingText(o.cashRounding))}</div>` : ''}
    ${o.customer ? `<div>${esc(o.customer)}</div>` : ''}
    ${o.note ? `<div>${esc(t('notePrefix'))}: ${esc(o.note)}</div>` : ''}
    <div class="hint">${esc(t('pickup'))}: ${esc(t(o.pickup) || o.pickup)}</div>
    <div class="lines">${lines}</div>
    <div class="actions">
      ${o.status === 'open' ? `<button type="button" class="wide-btn" data-resume="${esc(o.id)}">${esc(RESUME_LABEL)}</button>` : ''}
      ${o.status === 'paid' ? `<button type="button" class="wide-btn" data-change-pay="${esc(o.id)}">${esc(t('changePay'))}</button><button type="button" class="wide-btn ink" data-refund="${esc(o.id)}">${esc(t('refund'))}</button>` : ''}
      ${o.status !== 'cancelled' && o.status !== 'refunded' ? `<button type="button" class="wide-btn ink" data-cancel="${esc(o.id)}">${esc(t('cancel'))}</button>` : ''}
    </div>
  </div>`
}

function todayView() {
  const day = zurichDay()
  const all = state.orders.filter(o => o.day === day)
  const open = all.filter(o => o.status === 'open')
  const paid = all.filter(o => o.status === 'paid')
  const sales = paid.reduce((s, o) => s + o.total, 0)
  const byMethod = { card: 0, twint: 0, cash: 0 }
  for (const order of paid) {
    const method = currentMethod(order)
    if (byMethod[method] != null) byMethod[method] += order.total
  }
  const rows = all.map(o => `<button type="button" class="order-row" data-open="${esc(o.id)}">
    <span>${esc(t('nr'))} ${o.seq} · ${esc(methodLabel(currentMethod(o)) || o.status)} · ${zurichTime(o.createdAt)}</span>
    <span>${money(o.total)}</span>
  </button>`).join('')
  return `<div class="today">
    <h2>${esc(t('today'))} · ${esc(day)}</h2>
    <div class="stats">
      <div class="stat"><span>${esc(t('orders'))}</span><b>${all.filter(o => o.status !== 'cancelled' && o.status !== 'refunded').length}</b></div>
      <div class="stat"><span>${esc(t('openStat'))}</span><b>${open.length}</b></div>
      <div class="stat"><span>${esc(t('paidStat'))}</span><b>${paid.length}</b></div>
      <div class="stat"><span>${esc(t('sales'))}</span><b>${money(sales)}</b></div>
      <div class="stat"><span>${esc(t('card'))}</span><b>${money(byMethod.card)}</b></div>
      <div class="stat"><span>${esc(t('twint'))}</span><b>${money(byMethod.twint)}</b></div>
      <div class="stat"><span>${esc(t('cash'))}</span><b>${money(byMethod.cash)}</b></div>
      <div class="stat"><span>${esc(t('vat'))} 8.1%</span><b>${money(vatSplit(paid)['0.081'] || 0)}</b></div>
      <div class="stat"><span>${esc(t('vat'))} 2.6%</span><b>${money(vatSplit(paid)['0.026'] || 0)}</b></div>
      <div class="stat"><span>${esc(t('discounts'))}</span><b>${money(paid.reduce((sum, order) => sum + (order.discountChf || 0), 0))}</b></div>
      <div class="stat"><span>${esc(ROUNDING_LABEL)}</span><b>${money(paid.reduce((sum, order) => sum + (currentMethod(order) === 'cash' ? Number(order.cashRounding) || 0 : 0), 0))}</b></div>
    </div>
    ${rows}
    <div class="actions">
      <button type="button" class="wide-btn" data-csv>${esc(t('csv'))}</button>
    </div>
  </div>`
}

function todayShift() {
  return state.shifts.find(shift => shift.date === zurichDay()) || null
}

function dayIsClosed(day) {
  return state.shifts.some(shift => shift.date === day && shift.closedAt)
}

function ordersOn(day) {
  const local = state.orders.filter(order => order.day === day)
  const remote = sheetToOrders(state.sheetData || {}).filter(order => order.day === day && !local.some(item => item.id === order.id))
  return local.concat(remote)
}

function shiftTotals(shift) {
  const day = shift?.date || zurichDay()
  return summarize(ordersOn(day), shift?.moves || [], shift?.startingCash || 0)
}

function shiftPayload(shift, totals) {
  return {
    shift_id: shift.id,
    date: shift.date,
    started_at: shift.startedAt || '',
    closed_at: shift.closedAt || '',
    starting_cash: shift.startingCash || 0,
    cash_in: totals.cashIn,
    cash_out: totals.cashOut,
    cash_sales: totals.cashSales,
    cash_refunds: totals.cashRefunds,
    expected_cash: totals.expected,
    counted_cash: shift.countedCash || 0,
    difference: shift.difference || 0,
    gross: totals.gross,
    refunds_chf: totals.refunds,
    discounts_chf: totals.discounts,
    net: totals.net,
    card_chf: totals.byMethod.card,
    twint_chf: totals.byMethod.twint,
    cash_chf: totals.byMethod.cash,
    vat_81_net: totals.vat['0.081'].net,
    vat_81: totals.vat['0.081'].vat,
    vat_26_net: totals.vat['0.026'].net,
    vat_26: totals.vat['0.026'].vat,
  }
}

function bookStat(label, value) {
  return `<div class="stat"><span>${esc(label)}</span><b>${esc(value)}</b></div>`
}

function shiftView() {
  const shift = todayShift()
  if (!shift) {
    return `<div class="books"><h2>${esc(t('shift'))}</h2>
      <label>${esc(t('startingCash'))}</label>
      <input data-shift-cash inputmode="decimal" value="${esc(state.shiftCash)}" />
      <button type="button" class="save" data-open-day>${esc(t('openDay'))}</button></div>`
  }
  const totals = shiftTotals(shift)
  const counted = Number(state.counted)
  const difference = Number.isFinite(counted) && state.counted !== '' ? round2(counted - totals.expected) : null
  const moves = (shift.moves || []).map(move => `<div class="pay-line"><div>${esc(move.direction === 'in' ? t('cashIn') : t('cashOut'))} · ${esc(move.reason)}</div><b>${money(move.amount)}</b></div>`).join('')
  const voidRows = voids(ordersOn(shift.date)).map(row => `<div class="pay-line"><div>${esc(zurichTime(row.at))} · ${esc(row.kind)} · ${esc(row.reason)} ${esc(row.note)}</div><b>${money(row.amount)}</b></div>`).join('')
  const closed = shift.closedAt ? `<p>${esc(t('dayClosed'))}</p>` : `
    <div class="filters">
      <input data-move-amount inputmode="decimal" placeholder="CHF" value="${esc(state.moveAmount)}" />
      <input data-move-reason placeholder="${esc(t('reasonShort'))}" value="${esc(state.moveReason)}" />
      <button type="button" data-cash-in>${esc(t('cashIn'))}</button>
      <button type="button" data-cash-out>${esc(t('cashOut'))}</button>
    </div>`
  return `<div class="books"><h2>${esc(t('shift'))} · ${esc(shift.date)}</h2>
    ${closed}
    ${moves || `<p>${esc(t('noMoves'))}</p>`}
    <div class="stats">
      ${bookStat(t('startingCash'), money(shift.startingCash))}
      ${bookStat(t('expected'), money(totals.expected))}
      ${bookStat(t('gross'), money(totals.gross))}
      ${bookStat(t('refunds'), money(totals.refunds))}
      ${bookStat(t('discounts'), money(totals.discounts))}
      ${bookStat(t('net'), money(totals.net))}
      ${bookStat(t('card'), money(totals.byMethod.card))}
      ${bookStat(t('twint'), money(totals.byMethod.twint))}
      ${bookStat(t('cash'), money(totals.byMethod.cash))}
      ${bookStat(ROUNDING_LABEL, money(totals.rounding))}
      ${bookStat(`${t('vat')} 8.1%`, `${money(totals.vat['0.081'].net)} / ${money(totals.vat['0.081'].vat)}`)}
      ${bookStat(`${t('vat')} 2.6%`, `${money(totals.vat['0.026'].net)} / ${money(totals.vat['0.026'].vat)}`)}
    </div>
    <h2>${esc(t('voids'))}</h2>
    ${voidRows || `<p>${esc(t('noVoids'))}</p>`}
    ${shift.closedAt ? `<p>${esc(t('counted'))} ${money(shift.countedCash)} · ${esc(t('difference'))} ${money(shift.difference)}</p>` : `
      <label>${esc(t('counted'))}</label>
      <input data-counted inputmode="decimal" value="${esc(state.counted)}" />
      <p data-diff>${esc(t('difference'))}: ${difference == null ? '—' : money(difference)}</p>
      <button type="button" class="save" data-close-day ${state.counted === '' ? 'disabled' : ''}>${esc(t('closeDay'))}</button>`}
  </div>`
}

function receiptOrders() {
  return searchReceipts(sheetToOrders(state.sheetData || {}), {
    q: state.receiptQuery,
    method: state.receiptMethod,
    service: state.receiptService,
  })
}

function receiptsView() {
  if (state.sheetError) return `<div class="books"><h2>${esc(t('receipts'))}</h2><p>${esc(t('sheetOffline'))}</p></div>`
  if (!state.sheetData) return `<div class="books"><h2>${esc(t('receipts'))}</h2><p>${esc(t('loading'))}</p></div>`
  const methods = ['', 'card', 'twint', 'cash'].map(method => `<button type="button" data-receipt-method="${method}" aria-pressed="${state.receiptMethod === method}">${esc(method ? t(method) : t('all'))}</button>`).join('')
  const services = ['', 'dine-in', 'takeout', 'delivery'].map(service => `<button type="button" data-receipt-service="${service}" aria-pressed="${state.receiptService === service}">${esc(service ? t(service === 'dine-in' ? 'dinein' : service) : t('all'))}</button>`).join('')
  const openRaw = receiptOrders().find(order => order.id === state.receiptId)
  const open = openRaw ? attachRounding([openRaw], state.orders)[0] : null
  const detail = open ? `<div class="detail-card">
      <button type="button" data-receipt-close>${esc(t('close'))}</button>
      <h2>${esc(t('nr'))} ${esc(open.seq)} · ${money(open.total)}</h2>
      ${open.cashRounding ? `<p class="rounding">${esc(roundingText(open.cashRounding))}</p>` : ''}
      <p>${esc(channelLabel(open))} · ${esc(methodLabel(currentPay(open)))}</p>
      ${open.customer ? `<p>${esc(open.customer)}</p>` : ''}
      ${(open.lines || []).map(line => `<div class="pay-line"><div>${esc(line.name)} · × ${line.qty}${line.note ? `<div class="note-line">${esc(line.note)}</div>` : ''}</div><b>${money(line.chargedChf)}</b></div>`).join('')}
      <p>${esc(t('discounts'))} ${money(open.discountChf)} · ${esc(t('vat'))} ${money(open.vatChf)}</p>
      ${(open.corrections || []).map(change => `<p>${esc(zurichTime(change.at))} ${esc(change.oldMethod)} → ${esc(change.newMethod)} ${esc(change.reason)} ${esc(change.note)}</p>`).join('')}
    </div>` : ''
  const groups = groupByDate(receiptOrders()).map(([day, rows]) => `<section><h2>${esc(day)}</h2>${rows.map(order => `<button type="button" class="order-row" data-receipt="${esc(order.id)}"><span>${esc(t('nr'))} ${esc(order.seq)} · ${esc(order.customer)} · ${esc(methodLabel(currentPay(order)))}</span><span>${money(order.total)}</span></button>`).join('')}</section>`).join('')
  return `<div class="books"><h2>${esc(t('receipts'))}</h2>
    <input data-receipt-q placeholder="${esc(t('search'))}" value="${esc(state.receiptQuery)}" />
    <div class="filters">${methods}</div>
    <div class="filters">${services}</div>
    <button type="button" data-export-receipts>${esc(t('exportReceipts'))}</button>
    <div data-receipt-results>${detail || groups || `<p>${esc(t('noItems'))}</p>`}</div>
  </div>`
}

function activeRange() {
  if (state.reportPreset === 'custom' && state.reportFrom && state.reportTo) return { from: state.reportFrom, to: state.reportTo }
  return rangeFor(state.reportPreset, zurichDay())
}

function reportsView() {
  if (state.sheetError) return `<div class="books"><h2>${esc(t('reports'))}</h2><p>${esc(t('sheetOffline'))}</p></div>`
  if (!state.sheetData) return `<div class="books"><h2>${esc(t('reports'))}</h2><p>${esc(t('loading'))}</p></div>`
  const presets = [['today', 'todayR'], ['yesterday', 'yesterday'], ['this-week', 'thisWeek'], ['last-week', 'lastWeek'], ['this-month', 'thisMonth'], ['last-month', 'lastMonth'], ['custom', 'custom']]
  const buttons = presets.map(([id, key]) => `<button type="button" data-preset="${id}" aria-pressed="${state.reportPreset === id}">${esc(t(key))}</button>`).join('')
  const custom = state.reportPreset === 'custom' ? `<div class="filters"><input data-report-from type="date" value="${esc(state.reportFrom)}" /><input data-report-to type="date" value="${esc(state.reportTo)}" /></div>` : ''
  const range = activeRange()
  const summed = report(attachRounding(sheetToOrders(state.sheetData), state.orders), range)
  const hours = Object.entries(summed.hours).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([hour, total]) => `<div class="pay-line"><div>${esc(hour)}</div><b>${money(total)}</b></div>`).join('')
  return `<div class="books"><h2>${esc(t('reports'))}</h2>
    <div class="filters">${buttons}</div>
    ${custom}
    <p>${esc(range.from)} – ${esc(range.to)}</p>
    <div class="stats">
      ${bookStat(t('orders'), String(summed.orders))}
      ${bookStat(t('gross'), money(summed.gross))}
      ${bookStat(t('discounts'), money(summed.discounts))}
      ${bookStat(t('refunds'), money(summed.refunds))}
      ${bookStat(t('net'), money(summed.net))}
      ${bookStat(ROUNDING_LABEL, money(summed.rounding))}
      ${bookStat(`${t('vat')} 8.1%`, `${money(summed.vat['0.081'].net)} / ${money(summed.vat['0.081'].vat)}`)}
      ${bookStat(`${t('vat')} 2.6%`, `${money(summed.vat['0.026'].net)} / ${money(summed.vat['0.026'].vat)}`)}
    </div>
    <h2>${esc(t('byPay'))}</h2>
    ${bookStat(t('card'), money(summed.byMethod.card))}${bookStat(t('twint'), money(summed.byMethod.twint))}${bookStat(t('cash'), money(summed.byMethod.cash))}
    <h2>${esc(t('byType'))}</h2>
    ${bookStat(t('dinein'), money(summed.byService['dine-in']))}${bookStat(t('takeout'), money(summed.byService.takeout))}${bookStat(t('delivery'), money(summed.byService.delivery))}
    <h2>${esc(t('byItem'))}</h2>
    ${summed.items.map(item => `<div class="pay-line"><div>${esc(item.name)} · ${item.qty}</div><b>${money(item.revenue)}</b></div>`).join('') || `<p>${esc(t('noItems'))}</p>`}
    <h2>${esc(t('byHour'))}</h2>
    ${hours || `<p>${esc(t('noItems'))}</p>`}
    <h2>${esc(t('byDay'))}</h2>
    ${summed.days.map(day => `<div class="pay-line"><div>${esc(day.day)} · ${day.orders}</div><b>${money(day.net)}</b></div>`).join('')}
    <button type="button" data-export-report>${esc(t('exportReport'))}</button>
  </div>`
}

function bossSheet() {
  const locked = state.bossPrompt?.error === 'day-locked'
  const message = locked ? t('dayLocked') : state.bossPrompt?.wrong ? t('bossWrong') : t('bossNeed')
  return `<div class="boss-sheet"><div class="sheet-card">
    <h2>${esc(t('dayClosed'))}</h2>
    <p>${esc(message)}</p>
    ${locked ? '' : `<input data-boss inputmode="numeric" autocomplete="off" />`}
    ${locked ? '' : `<button type="button" class="save" data-boss-ok>${esc(t('confirm'))}</button>`}
    <button type="button" data-boss-close>${esc(t('close'))}</button>
  </div></div>`
}

function sizeSheet() {
  const item = findItem(state.sizeFor)
  if (!item) return ''
  const choices = item.sizes.map(s => {
    const label = shownSize(item, s)
    const choice = label ? `${label} · ${money(s.price)}` : money(s.price)
    return `<button type="button" class="choice" data-size="${esc(item.key)}" data-size-id="${s.id}">${esc(choice)}</button>`
  }).join('')
  return `<div class="sheet" data-close-sheet><div class="panel" data-sheet>
    <h2>${esc(item.name)}</h2>
    ${choices}
    <button type="button" class="wide-btn ghost" data-close-sheet>${esc(t('close'))}</button>
  </div></div>`
}

function findItem(key) {
  for (const section of catalog) {
    const hit = section.items.find(i => i.key === key)
    if (hit) return hit
  }
  return null
}

function bind() {
  app.querySelectorAll('[data-lang]').forEach(btn => btn.addEventListener('click', () => setLang(btn.dataset.lang)))
  app.querySelectorAll('[data-digit]').forEach(btn => btn.addEventListener('click', () => onDigit(btn.dataset.digit)))
  app.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
    state.view = btn.dataset.view
    state.sizeFor = null
    if (state.view === 'receipts' || state.view === 'reports' || state.view === 'shift') loadBooks()
    render()
  }))
  app.querySelector('[data-lock]')?.addEventListener('click', () => {
    setSession('')
    clearBossPin()
    state.unlocked = false
    state.pin = ''
    state.bossPrompt = null
    state.pendingBoss = null
    render()
  })
  app.querySelectorAll('[data-section]').forEach(btn => btn.addEventListener('click', () => {
    state.section = btn.dataset.section
    render()
  }))
  app.querySelectorAll('[data-add]').forEach(btn => {
    const item = findItem(btn.dataset.add)
    const size = item?.sizes.find(s => s.id === btn.dataset.sizeId)
    btn.addEventListener('pointerdown', (e) => armLongPress(e, item))
    btn.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return }
      if (item && size) addLine(item, size)
    })
  })
  app.querySelectorAll('[data-size]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation()
    const item = findItem(btn.dataset.size)
    const size = item?.sizes.find(s => s.id === btn.dataset.sizeId)
    state.sizeFor = null
    if (item && size) addLine(item, size)
  }))
  app.querySelectorAll('[data-qty]').forEach(btn => btn.addEventListener('click', () => changeQty(btn.dataset.qty, Number(btn.dataset.dir))))
  app.querySelectorAll('[data-service]').forEach(btn => btn.addEventListener('click', () => { state.service = btn.dataset.service; render() }))
  app.querySelector('[data-details]')?.addEventListener('click', () => { state.detailsOpen = true; state.lineEdit = null; render() })
  app.querySelector('[data-close-details]')?.addEventListener('click', () => { state.detailsOpen = false; render() })
  app.querySelectorAll('[data-line-open]').forEach(btn => btn.addEventListener('click', () => { state.lineEdit = btn.dataset.lineOpen; state.detailsOpen = false; render() }))
  app.querySelector('[data-close-line]')?.addEventListener('click', () => { state.lineEdit = null; render() })
  app.querySelector('[data-line-note]')?.addEventListener('input', (e) => {
    const line = state.lines.find(item => item.id === state.lineEdit)
    if (line) line.note = e.target.value
  })
  app.querySelectorAll('[data-order-off]').forEach(btn => btn.addEventListener('click', () => {
    const percent = Number(btn.dataset.orderOff)
    state.orderDiscount = state.orderDiscount?.percent === percent ? null : PRESETS.find(preset => preset.percent === percent)
    render()
  }))
  app.querySelectorAll('[data-line-off]').forEach(btn => btn.addEventListener('click', () => {
    const line = state.lines.find(item => item.id === btn.dataset.lineOff)
    if (!line) return
    const percent = Number(btn.dataset.percent)
    line.discount = line.discount?.percent === percent ? null : PRESETS.find(preset => preset.percent === percent)
    render()
  }))
  app.querySelectorAll('[data-fav]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation()
    const favs = favSet()
    if (favs.has(btn.dataset.fav)) favs.delete(btn.dataset.fav)
    else favs.add(btn.dataset.fav)
    localStorage.setItem(FAV_KEY, JSON.stringify([...favs]))
    render()
  }))
  app.querySelector('[data-search]')?.addEventListener('input', (e) => {
    state.query = e.target.value
    if (!refreshMenuItems()) render()
  })
  app.querySelectorAll('[data-pickup]').forEach(btn => btn.addEventListener('click', () => { state.pickup = btn.dataset.pickup; render() }))
  app.querySelector('[data-customer]')?.addEventListener('input', (e) => { state.customer = e.target.value })
  app.querySelector('[data-note]')?.addEventListener('input', (e) => { state.note = e.target.value })
  app.querySelector('[data-cart]')?.addEventListener('click', () => { state.cartOpen = !state.cartOpen; render() })
  app.querySelector('[data-park]')?.addEventListener('click', parkTicket)
  app.querySelector('[data-clear]')?.addEventListener('click', requestClear)
  app.querySelector('[data-clear-cancel]')?.addEventListener('click', () => { state.clearAsk = false; render() })
  app.querySelector('[data-clear-yes]')?.addEventListener('click', applyClear)
  app.querySelector('[data-park-back]')?.addEventListener('click', putBackParked)
  app.querySelector('[data-park-delete]')?.addEventListener('click', deleteParked)
  app.querySelectorAll('[data-resume]').forEach(btn => btn.addEventListener('click', () => resumeParked(btn.dataset.resume)))
  app.querySelector('[data-save]')?.addEventListener('click', beginCharge)
  app.querySelectorAll('[data-pay]').forEach(btn => btn.addEventListener('click', () => {
    state.payMethod = btn.dataset.pay
    state.reasonFor = ''
    if (state.payMethod === 'cash') { state.tender = 0; state.view = 'cash' }
    else { state.tender = payableSummary().charged; state.view = 'payconfirm' }
    render()
  }))
  app.querySelectorAll('[data-cash]').forEach(btn => btn.addEventListener('click', () => {
    state.tender = Number(btn.dataset.cash)
    render()
  }))
  app.querySelector('[data-cash-continue]')?.addEventListener('click', () => { state.view = 'payconfirm'; render() })
  app.querySelector('[data-pay-confirm]')?.addEventListener('click', () => {
    if (state.reasonFor === 'change') applyCorrection()
    else if (state.reasonFor === 'cancel') applyStatus('cancelled')
    else if (state.reasonFor === 'refund') applyStatus('refunded')
    else finishCharge()
  })
  app.querySelector('[data-new-sale]')?.addEventListener('click', () => { state.view = 'order'; render() })
  app.querySelector('[data-wrong-pay]')?.addEventListener('click', () => { state.reasonFor = 'change'; state.view = 'paychange'; render() })
  app.querySelectorAll('[data-change-pay]').forEach(btn => btn.addEventListener('click', () => {
    state.openId = btn.dataset.changePay
    state.reasonFor = 'change'
    state.payMethod = ''
    state.view = 'paychange'
    render()
  }))
  app.querySelectorAll('[data-new-method]').forEach(btn => btn.addEventListener('click', () => {
    state.payMethod = btn.dataset.newMethod
    state.reason = ''
    state.reasonNote = ''
    state.reasonFor = 'change'
    state.view = 'reason'
    render()
  }))
  app.querySelectorAll('[data-reason]').forEach(btn => btn.addEventListener('click', () => { state.reason = btn.dataset.reason; render() }))
  app.querySelector('[data-reason-note]')?.addEventListener('input', (e) => {
    state.reasonNote = e.target.value
    const next = app.querySelector('[data-reason-continue]')
    if (next) next.disabled = !state.reasonNote.trim()
  })
  app.querySelector('[data-reason-continue]')?.addEventListener('click', () => {
    if (state.reasonFor === 'change') { state.view = 'payconfirm'; render() }
    else if (state.reasonFor === 'cancel') applyStatus('cancelled')
    else if (state.reasonFor === 'refund') applyStatus('refunded')
  })
  app.querySelector('[data-back-order]')?.addEventListener('click', leaveCharge)
  app.querySelector('[data-back-pay]')?.addEventListener('click', () => {
    state.view = payBackView({ view: state.view, payMethod: state.payMethod, reasonFor: state.reasonFor })
    render()
  })
  app.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => {
    state.openId = btn.dataset.open
    state.view = 'detail'
    render()
  }))
  app.querySelectorAll('[data-paid]').forEach(btn => btn.addEventListener('click', () => setStatus(btn.dataset.paid, 'paid')))
  app.querySelectorAll('[data-cancel]').forEach(btn => btn.addEventListener('click', () => {
    state.openId = btn.dataset.cancel
    state.reasonFor = 'cancel'
    state.reason = ''
    state.reasonNote = ''
    state.view = 'reason'
    render()
  }))
  app.querySelectorAll('[data-refund]').forEach(btn => btn.addEventListener('click', () => {
    state.openId = btn.dataset.refund
    state.reasonFor = 'refund'
    state.reason = ''
    state.reasonNote = ''
    state.view = 'reason'
    render()
  }))
  app.querySelector('[data-csv]')?.addEventListener('click', downloadCsv)
  app.querySelector('[data-open-day]')?.addEventListener('click', openDay)
  app.querySelector('[data-cash-in]')?.addEventListener('click', () => addMove('in'))
  app.querySelector('[data-cash-out]')?.addEventListener('click', () => addMove('out'))
  app.querySelector('[data-close-day]')?.addEventListener('click', closeDay)
  trackInput('[data-order-chf]', value => { state.orderFixed = value })
  trackInput('[data-shift-cash]', value => { state.shiftCash = value })
  trackInput('[data-move-amount]', value => { state.moveAmount = value })
  trackInput('[data-move-reason]', value => { state.moveReason = value })
  trackInput('[data-counted]', value => { state.counted = value })
  trackInput('[data-receipt-q]', value => { state.receiptQuery = value })
  app.querySelectorAll('[data-receipt-method]').forEach(btn => btn.addEventListener('click', () => { state.receiptMethod = btn.dataset.receiptMethod; render() }))
  app.querySelectorAll('[data-receipt-service]').forEach(btn => btn.addEventListener('click', () => { state.receiptService = btn.dataset.receiptService; render() }))
  app.querySelectorAll('[data-receipt]').forEach(btn => btn.addEventListener('click', () => { state.receiptId = btn.dataset.receipt; render() }))
  app.querySelector('[data-receipt-close]')?.addEventListener('click', () => { state.receiptId = ''; render() })
  app.querySelector('[data-export-receipts]')?.addEventListener('click', exportReceipts)
  app.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => {
    state.reportPreset = btn.dataset.preset
    if (state.reportPreset !== 'custom') loadBooks()
    render()
  }))
  app.querySelector('[data-report-from]')?.addEventListener('change', (e) => { state.reportFrom = e.target.value; loadBooks() })
  app.querySelector('[data-report-to]')?.addEventListener('change', (e) => { state.reportTo = e.target.value; loadBooks() })
  app.querySelector('[data-export-report]')?.addEventListener('click', exportReport)
  app.querySelector('[data-boss-ok]')?.addEventListener('click', () => {
    setBossPin(app.querySelector('[data-boss]')?.value || '')
    bossReady = true
    const run = state.pendingBoss
    state.bossPrompt = null
    state.pendingBoss = null
    if (run) run()
    bossReady = false
  })
  app.querySelector('[data-boss-close]')?.addEventListener('click', () => {
    state.bossPrompt = null
    state.pendingBoss = null
    render()
  })
  app.querySelectorAll('[data-close-sheet]').forEach(el => el.addEventListener('click', (e) => {
    if (e.target.closest('[data-sheet]') && !e.target.closest('button')) return
    state.sizeFor = null
    render()
  }))
}

let pressTimer = 0
function armLongPress(event, item) {
  if (!item || item.sizes.length < 2) return
  clearTimeout(pressTimer)
  pressTimer = setTimeout(() => {
    suppressClick = true
    state.sizeFor = item.key
    render()
    setTimeout(() => { suppressClick = false }, 500)
  }, 450)
  const up = () => { clearTimeout(pressTimer); event.target.removeEventListener('pointerup', up); event.target.removeEventListener('pointerleave', up) }
  event.target.addEventListener('pointerup', up)
  event.target.addEventListener('pointerleave', up)
}

function onDigit(key) {
  if (key === 'del') state.pin = state.pin.slice(0, -1)
  else if (key === 'ok') checkPin()
  else if (state.pin.length < 12) state.pin += key
  state.pinError = state.unlocked ? '' : state.pinError
  if (!state.unlocked) render()
}

async function checkPin() {
  if (state.pin.length <= 4) {
    state.pinError = t('pinShort')
    state.pin = ''
    render()
    return
  }
  const code = state.pin
  state.pin = ''
  state.pinError = ''
  render()
  const result = await unlock(code)
  if (result.ok) {
    state.unlocked = true
    state.pinError = ''
    render()
    flushQueue().then(paintSync).catch(paintSync)
    return
  }
  state.unlocked = false
  state.pinError = result.error === 'locked' ? t('pinLocked') : result.error === 'short' ? t('pinShort') : result.error === 'offline' ? t('pinOffline') : t('pinWrong')
  render()
}

function changeQty(id, dir) {
  const line = state.lines.find(l => l.id === id)
  if (!line) return
  line.qty += dir
  if (line.qty <= 0) state.lines = state.lines.filter(l => l.id !== id)
  render()
}

function requestClear() {
  if (state.parkId) {
    state.clearAsk = 'parked'
    render()
    return
  }
  if (!needsClearConfirm(state.lines)) {
    applyClear()
    return
  }
  state.clearAsk = 'plain'
  render()
}

function ticketSnapshot(existing) {
  const rows = pricedLines()
  const summary = payableSummary(rows)
  const day = existing?.day || zurichDay()
  return {
    id: existing?.id || crypto.randomUUID(),
    day,
    seq: existing?.seq || nextSeq(state.orders, day),
    createdAt: existing?.createdAt || new Date().toISOString(),
    paidAt: null,
    type: '',
    status: 'open',
    paymentMethod: '',
    service: state.service,
    tender: 0,
    cashPaid: null,
    cashRounding: 0,
    changeDue: 0,
    discountChf: summary.discount,
    vatChf: summary.vat,
    netChf: summary.net,
    discounts: discountRecords(rows),
    corrections: existing?.corrections || [],
    customer: state.customer.trim(),
    pickup: state.pickup,
    note: state.note.trim(),
    orderDiscount: state.orderDiscount,
    orderFixed: state.orderFixed,
    lines: rows.map(row => ({
      ...row.line,
      orderType: state.service,
      vatRate: row.rate,
      vatChf: row.vat,
      netChf: row.net,
      discountChf: row.discount,
      chargedChf: row.charged,
      menuChf: row.menu,
    })),
    total: summary.charged,
    lang: state.lang,
    device: deviceLabel(),
    cancelledAt: null,
    sync: 'local',
  }
}

function upsertOrder(order) {
  const index = state.orders.findIndex(item => item.id === order.id)
  if (index >= 0) state.orders[index] = order
  else state.orders.unshift(order)
  saveOrders(state.orders)
  rememberSync(order)
}

function parkTicket() {
  if (!canPark(state.lines)) return
  const existing = state.parkId ? state.orders.find(order => order.id === state.parkId && order.status === 'open') : null
  upsertOrder(ticketSnapshot(existing))
  state.parkId = ''
  applyClear()
}

function resumeParked(id) {
  const order = state.orders.find(item => item.id === id && item.status === 'open')
  if (!order) return
  if (state.parkId && state.parkId !== id && state.lines.length) {
    const current = state.orders.find(item => item.id === state.parkId && item.status === 'open')
    upsertOrder(ticketSnapshot(current))
  }
  state.lines = (order.lines || []).map(line => ({ ...line }))
  state.service = order.service || ''
  state.customer = order.customer || ''
  state.note = order.note || ''
  state.pickup = order.pickup || 'asap'
  state.orderDiscount = order.orderDiscount || null
  state.orderFixed = order.orderFixed || ''
  state.parkId = order.id
  state.detailsOpen = false
  state.lineEdit = null
  state.clearAsk = false
  state.view = 'order'
  render()
}

function putBackParked() {
  if (state.lines.length) {
    const existing = state.orders.find(order => order.id === state.parkId && order.status === 'open')
    upsertOrder(ticketSnapshot(existing))
  }
  state.parkId = ''
  applyClear()
}

function deleteParked() {
  const order = state.orders.find(item => item.id === state.parkId)
  if (order) {
    order.status = 'cancelled'
    order.cancelledAt = new Date().toISOString()
    saveOrders(state.orders)
    rememberSync(order)
  }
  state.parkId = ''
  applyClear()
}

function applyClear() {
  const next = freshTicket()
  state.lines = next.lines
  state.orderDiscount = next.orderDiscount
  state.orderFixed = next.orderFixed
  state.note = next.note
  state.customer = next.customer
  state.pickup = next.pickup
  state.service = next.service
  state.detailsOpen = next.detailsOpen
  state.lineEdit = next.lineEdit
  state.clearAsk = false
  render()
}

function leaveCharge() {
  const next = leaveChargeFields()
  state.view = next.view
  state.payMethod = next.payMethod
  state.tender = next.tender
  state.reason = next.reason
  state.reasonNote = next.reasonNote
  state.reasonFor = next.reasonFor
  render()
}

function beginCharge() {
  if (!state.lines.length || !state.service) return
  state.payMethod = ''
  state.tender = 0
  state.reason = ''
  state.reasonNote = ''
  state.reasonFor = ''
  state.view = 'charge'
  render()
}

function vatSplit(orders) {
  const split = {}
  for (const order of orders) {
    for (const line of order.lines || []) {
      const key = vatKey(line.vatRate)
      if (!key) continue
      split[key] = round2((split[key] || 0) + (line.vatChf || 0))
    }
  }
  return split
}

function finishCharge() {
  if (!state.service) return
  const rows = pricedLines()
  const summary = payableSummary(rows)
  const bill = amountDue(summary.charged, state.payMethod)
  const total = bill.exact
  const tender = state.payMethod === 'cash' ? state.tender : bill.due
  const day = zurichDay()
  const existing = state.parkId ? state.orders.find(item => item.id === state.parkId && item.status === 'open') : null
  const order = {
    id: existing?.id || crypto.randomUUID(),
    day: existing?.day || day,
    seq: existing?.seq || nextSeq(state.orders, day),
    createdAt: existing?.createdAt || new Date().toISOString(),
    paidAt: new Date().toISOString(),
    type: '',
    status: 'paid',
    paymentMethod: state.payMethod,
    service: state.service,
    tender,
    cashPaid: bill.due,
    cashRounding: bill.rounding,
    changeDue: changeFrom(tender, bill.due),
    discountChf: summary.discount,
    vatChf: summary.vat,
    netChf: summary.net,
    discounts: discountRecords(rows),
    corrections: [],
    customer: state.customer.trim(),
    pickup: state.pickup,
    note: state.note.trim(),
    lines: rows.map(row => ({
      ...row.line,
      orderType: state.service,
      vatRate: row.rate,
      vatChf: row.vat,
      netChf: row.net,
      discountChf: row.discount,
      chargedChf: row.charged,
      menuChf: row.menu,
    })),
    total,
    lang: state.lang,
    device: deviceLabel(),
    cancelledAt: null,
    sync: 'local',
  }
  state.orders = storeCharged(state.orders, state.parkId, order)
  state.parkId = ''
  saveOrders(state.orders)
  state.lines = []
  state.customer = ''
  state.note = ''
  state.pickup = 'asap'
  state.orderDiscount = null
  state.orderFixed = ''
  state.service = ''
  state.detailsOpen = false
  state.lineEdit = null
  state.openId = order.id
  state.wrongUntil = Date.now() + 30000
  state.view = 'done'
  render()
  setTimeout(() => { if (state.view === 'done') render() }, 30000)
  rememberSync(order)
}

function applyCorrection() {
  const order = state.orders.find(item => item.id === state.openId)
  if (!order || !state.payMethod) return
  if (!ensureBoss(order, () => applyCorrection())) return
  const snapshot = JSON.parse(JSON.stringify(order))
  const row = {
    at: new Date().toISOString(),
    oldMethod: currentMethod(order),
    newMethod: state.payMethod,
    amount: order.total,
    reason: state.reason,
    note: state.reason === 'other' ? state.reasonNote.trim() : '',
    device: deviceLabel(),
  }
  order.corrections = order.corrections || []
  order.corrections.push(row)
  saveOrders(state.orders)
  enqueueCorrection({
    kind: 'correction',
    order_id: order.id,
    created_at: row.at,
    date: order.day,
    old_method: row.oldMethod,
    new_method: row.newMethod,
    amount_chf: row.amount,
    reason: row.reason,
    note: row.note,
    device: row.device,
  })
  watchBoss(order, snapshot, () => applyCorrection())
  state.view = 'today'
  render()
}

function applyStatus(status) {
  const order = state.orders.find(item => item.id === state.openId)
  if (!order || !state.reason || (state.reason === 'other' && !state.reasonNote.trim())) return
  if (!ensureBoss(order, () => applyStatus(status))) return
  const snapshot = JSON.parse(JSON.stringify(order))
  const paidBack = amountToRefund(order, currentMethod(order))
  order.status = status
  if (status === 'cancelled') order.cancelledAt = new Date().toISOString()
  const row = {
    at: new Date().toISOString(),
    oldMethod: currentMethod(order),
    newMethod: status,
    amount: paidBack,
    reason: state.reason,
    note: state.reason === 'other' ? state.reasonNote.trim() : '',
    device: deviceLabel(),
  }
  order.corrections = order.corrections || []
  order.corrections.push(row)
  saveOrders(state.orders)
  enqueueCorrection({
    kind: 'correction',
    order_id: order.id,
    created_at: row.at,
    date: order.day,
    old_method: row.oldMethod,
    new_method: row.newMethod,
    amount_chf: row.amount,
    reason: row.reason,
    note: row.note,
    device: row.device,
  })
  enqueueOrder(order)
  watchBoss(order, snapshot, () => applyStatus(status))
  state.view = 'today'
  render()
}

function setStatus(id, status) {
  const order = state.orders.find(o => o.id === id)
  if (!order) return
  order.status = status
  order.paidAt = status === 'paid' ? new Date().toISOString() : order.paidAt
  order.cancelledAt = status === 'cancelled' ? new Date().toISOString() : order.cancelledAt
  saveOrders(state.orders)
  render()
  rememberSync(order)
}

function csvEscape(value) {
  const s = String(value ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function zurichClock(iso) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso))
}

function downloadCsv() {
  const day = zurichDay()
  const rows = state.orders.filter(o => o.day === day)
  const csv = ['order_id,order_no,created_at,date,time,type,customer,pickup_time,note,status,paid_at,cancelled_at,order_total_chf,line_no,section,item,size,qty,unit_price_chf,line_total_chf,service,discount_chf,charged_chf,vat_rate,vat_chf,net_chf,cash_paid_chf,cash_rounding_chf']
  for (const o of rows) {
    ;(o.lines || []).forEach((l, i) => {
      const qty = Number(l.qty) || 0
      const unit = Number(l.unit) || 0
      const lineTotal = Math.round(unit * qty * 100) / 100
      csv.push([
        o.id,
        o.seq,
        o.createdAt,
        o.day,
        zurichClock(o.createdAt),
        sourceField(o.type),
        o.customer || '',
        o.pickup || '',
        o.note || '',
        o.status || '',
        o.paidAt || '',
        o.cancelledAt || '',
        Number(o.total).toFixed(2),
        i + 1,
        l.section || '',
        l.name || '',
        l.sizeDe || l.size || '',
        qty,
        unit.toFixed(2),
        lineTotal.toFixed(2),
        o.service || '',
        Number(l.discountChf || 0).toFixed(2),
        Number(l.chargedChf != null ? l.chargedChf : lineTotal).toFixed(2),
        l.vatRate || '',
        Number(l.vatChf || 0).toFixed(2),
        Number(l.netChf != null ? l.netChf : lineTotal).toFixed(2),
        Number(o.cashPaid != null ? o.cashPaid : o.total).toFixed(2),
        Number(o.cashRounding || 0).toFixed(2),
      ].map(csvEscape).join(','))
    })
  }
  const blob = new Blob([csvDocument(csv.join('\n'))], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `hiraya-${day}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

function deviceLabel() {
  const ua = navigator.userAgent || ''
  if (/iPad|Tablet|Android/i.test(ua)) return 'tablet'
  if (/Mobile/i.test(ua)) return 'phone'
  return 'desktop'
}

function syncLabel() {
  if (!endpointReady()) return t('local')
  const waiting = queueLength()
  return waiting ? `${waiting} ${t('waiting')}` : t('synced')
}

let bossReady = false

function trackInput(selector, assign) {
  const el = app.querySelector(selector)
  el?.addEventListener('input', (e) => {
    assign(e.target.value)
    if (selector === '[data-order-chf]') paintTicketMoney()
    else if (selector === '[data-receipt-q]') refreshReceiptResults()
    else if (selector === '[data-counted]') paintDifference()
  })
}

function paintTicketMoney() {
  const rows = pricedLines()
  const priced = payableSummary(rows)
  for (const row of rows) {
    const amt = document.querySelector(`[data-line-id="${CSS.escape(row.line.id)}"] .amt`)
    if (amt) amt.textContent = money(row.charged)
  }
  const total = document.querySelector('.ticket .total')
  if (total) total.textContent = money(priced.charged)
  const meta = document.querySelector('[data-ticket-meta]')
  if (meta) {
    const bits = [
      state.service ? `${t('vat')} ${rateLabel(priced.rate)} ${money(priced.vat)}` : '',
      priced.discount > 0 ? `${t('discounts')} ${discountLabel(priced.discount)}` : '',
    ].filter(Boolean)
    meta.textContent = bits.join(' · ')
  }
  const chip = document.querySelector('[data-details]')
  if (chip) chip.textContent = detailsSummary()
}

function paintDifference() {
  const el = document.querySelector('[data-diff]')
  const shift = todayShift()
  if (!el || !shift) return
  const counted = Number(state.counted)
  const difference = state.counted !== '' && Number.isFinite(counted) ? round2(counted - shiftTotals(shift).expected) : null
  el.textContent = `${t('difference')}: ${difference == null ? '—' : money(difference)}`
}

function refreshMenuItems() {
  const section = catalog.find(s => s.id === state.section) || catalog[0]
  const box = document.querySelector('.items')
  const search = box?.querySelector('.search')
  if (!box || !search) return false
  ;[...box.children].forEach(child => { if (child !== search) child.remove() })
  const html = visibleItems(section).map(itemCard).join('') || `<p>${esc(t('noItems'))}</p>`
  box.insertAdjacentHTML('beforeend', html)
  bindMenuCards(box)
  return true
}

function bindMenuCards(root) {
  root.querySelectorAll('[data-add]').forEach(btn => {
    const item = findItem(btn.dataset.add)
    const size = item?.sizes.find(s => s.id === btn.dataset.sizeId)
    btn.addEventListener('pointerdown', (e) => armLongPress(e, item))
    btn.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return }
      if (item && size) addLine(item, size)
    })
  })
  root.querySelectorAll('[data-size]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation()
    const item = findItem(btn.dataset.size)
    const size = item?.sizes.find(s => s.id === btn.dataset.sizeId)
    state.sizeFor = null
    if (item && size) addLine(item, size)
  }))
  root.querySelectorAll('[data-fav]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation()
    const favs = favSet()
    if (favs.has(btn.dataset.fav)) favs.delete(btn.dataset.fav)
    else favs.add(btn.dataset.fav)
    localStorage.setItem(FAV_KEY, JSON.stringify([...favs]))
    render()
  }))
}

function refreshReceiptResults() {
  const box = document.querySelector('[data-receipt-results]')
  if (!box) return
  const open = receiptOrders().find(order => order.id === state.receiptId)
  const detail = open ? box.querySelector('.detail-card') : null
  if (detail) return
  const groups = groupByDate(receiptOrders()).map(([day, rows]) => `<section><h2>${esc(day)}</h2>${rows.map(order => `<button type="button" class="order-row" data-receipt="${esc(order.id)}"><span>${esc(t('nr'))} ${esc(order.seq)} · ${esc(order.customer)} · ${esc(methodLabel(currentPay(order)))}</span><span>${money(order.total)}</span></button>`).join('')}</section>`).join('')
  box.innerHTML = groups || `<p>${esc(t('noItems'))}</p>`
  box.querySelectorAll('[data-receipt]').forEach(btn => btn.addEventListener('click', () => { state.receiptId = btn.dataset.receipt; render() }))
}

function ensureBoss(order, run) {
  if (!dayIsClosed(order.day)) return true
  if (bossReady) return true
  state.bossPrompt = { error: 'boss-pin' }
  state.pendingBoss = run
  render()
  return false
}

function watchBoss(order, snapshot, again) {
  flushQueue().then(result => {
    paintSync()
    if (!result || (result.error !== 'day-locked' && result.error !== 'boss-pin')) return
    const current = state.orders.find(item => item.id === order.id)
    if (current) {
      Object.keys(current).forEach(key => delete current[key])
      Object.assign(current, snapshot)
    }
    saveOrders(state.orders)
    clearBossPin()
    state.bossPrompt = { error: result.error, wrong: result.error === 'boss-pin' }
    state.pendingBoss = result.error === 'boss-pin' ? again : null
    render()
  }).catch(paintSync)
}

function openDay() {
  if (todayShift()) return
  const starting = round2(state.shiftCash || 100)
  const shift = {
    id: crypto.randomUUID(),
    date: zurichDay(),
    startedAt: new Date().toISOString(),
    startingCash: Number.isFinite(starting) ? starting : 100,
    moves: [],
    closedAt: '',
    countedCash: null,
    difference: null,
  }
  state.shifts.unshift(shift)
  saveShifts(state.shifts)
  enqueueShift(shiftPayload(shift, shiftTotals(shift)))
  flushQueue().then(paintSync).catch(paintSync)
  render()
}

function addMove(direction) {
  const shift = todayShift()
  if (!shift || shift.closedAt) return
  const amount = round2(state.moveAmount)
  const reason = state.moveReason.trim()
  if (!Number.isFinite(amount) || amount <= 0 || !reason) return
  const move = { id: crypto.randomUUID(), at: new Date().toISOString(), direction, amount, reason }
  shift.moves.push(move)
  saveShifts(state.shifts)
  state.moveAmount = ''
  state.moveReason = ''
  enqueueMove({ move_id: move.id, date: shift.date, at: move.at, direction, amount_chf: amount, reason })
  flushQueue().then(paintSync).catch(paintSync)
  render()
}

function closeDay() {
  const shift = todayShift()
  if (!shift || shift.closedAt || state.counted === '') return
  const counted = round2(state.counted)
  const totals = shiftTotals(shift)
  shift.closedAt = new Date().toISOString()
  shift.countedCash = counted
  shift.difference = round2(counted - totals.expected)
  saveShifts(state.shifts)
  enqueueShift(shiftPayload(shift, totals))
  flushQueue().then(paintSync).catch(paintSync)
  render()
}

async function loadBooks() {
  const today = zurichDay()
  const range = state.view === 'reports' ? activeRange() : { from: addDays(today, -370), to: today }
  const data = await querySheet(range.from, range.to)
  if (!data || data.ok !== true || !Array.isArray(data.orders)) {
    state.sheetError = 'offline'
    state.sheetData = null
  } else {
    state.sheetError = ''
    state.sheetData = data
  }
  if (state.view === 'receipts' || state.view === 'reports' || state.view === 'shift') render()
}

function exportReceipts() {
  const rows = ['date,order_no,customer,service,method,total_chf,discount_chf,vat_chf,status']
  for (const order of receiptOrders()) {
    rows.push([order.day, order.seq, order.customer, order.service, currentPay(order), Number(order.total).toFixed(2), Number(order.discountChf).toFixed(2), Number(order.vatChf).toFixed(2), order.status].map(csvEscape).join(','))
  }
  downloadText(`hiraya-receipts-${zurichDay()}.csv`, rows.join('\n'))
}

function exportReport() {
  const summed = report(attachRounding(sheetToOrders(state.sheetData || {}), state.orders), activeRange())
  const rows = ['section,label,qty,amount_chf']
  rows.push(['total', 'orders', summed.orders, ''].join(','))
  rows.push(['total', 'gross', '', summed.gross.toFixed(2)].join(','))
  rows.push(['total', 'discounts', '', summed.discounts.toFixed(2)].join(','))
  rows.push(['total', 'refunds', '', summed.refunds.toFixed(2)].join(','))
  rows.push(['total', 'net', '', summed.net.toFixed(2)].join(','))
  rows.push(['total', 'rounding', '', summed.rounding.toFixed(2)].join(','))
  for (const item of summed.items) rows.push(['item', item.name, item.qty, item.revenue.toFixed(2)].map(csvEscape).join(','))
  for (const day of summed.days) rows.push(['day', day.day, day.orders, day.net.toFixed(2)].join(','))
  downloadText(`hiraya-report-${activeRange().from}.csv`, rows.join('\n'))
}

function downloadText(name, text) {
  const blob = new Blob([csvDocument(text)], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

function rememberSync(order) {
  enqueueOrder(order)
  flushQueue().then(paintSync).catch(paintSync)
}

function paintSync() {
  const el = document.querySelector('[data-sync]')
  if (el) el.textContent = syncLabel()
}

function fitScreen() {
  try {
    const vv = window.visualViewport
    const h = Math.round((vv && vv.height) || window.innerHeight)
    if (h > 0) document.documentElement.style.setProperty('--kasse-h', h + 'px')
    if (vv && vv.offsetTop) window.scrollTo(0, vv.offsetTop)
  } catch { /* the stylesheet fallback still fits the small viewport */ }
}

function textEditing() {
  const el = document.activeElement
  if (!el || el === document.body) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'
}

let layoutWide = window.matchMedia(WIDE_QUERY).matches

function onViewportChange() {
  const wide = window.matchMedia(WIDE_QUERY).matches
  const action = viewportChange({ editing: textEditing(), wide, wasWide: layoutWide })
  if (!action.fit && !action.render) return
  layoutWide = wide
  if (action.fit) fitScreen()
  if (action.render && state.unlocked) render()
}

function settleAfterEdit() {
  setTimeout(() => onViewportChange(), 80)
}

fitScreen()
window.addEventListener('resize', onViewportChange)
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', onViewportChange)
  window.visualViewport.addEventListener('scroll', onViewportChange)
}
document.addEventListener('focusout', settleAfterEdit)
window.addEventListener('online', () => { flushQueue().then(paintSync).catch(paintSync) })
setInterval(() => { flushQueue().then(paintSync).catch(paintSync) }, 60000)

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const reg of regs) {
      if (reg.scope.includes('/kasse-7a6466ec')) reg.unregister()
    }
  }).catch(() => {})
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}

render()
