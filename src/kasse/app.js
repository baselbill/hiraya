import './kasse.css'
import rawMenu from 'kasse:menu'
import { buildCatalog, money } from './menu.js'
import { loadOrders, saveOrders, nextSeq, zurichDay, zurichTime } from './store.js'
import { enqueueOrder, enqueueCorrection, endpointReady, flushQueue, queueLength, unlock, getSession, setSession } from './sync.js'
import { viewportChange } from './viewport.js'
import { sourceField } from './source.js'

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
  detailsOpen: false,
  lineEdit: null,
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
  const rate = vatRate(state.service)
  const orderPct = state.orderDiscount?.percent || 0
  return state.lines.map(line => {
    const menu = round2(line.unit * line.qty)
    const linePct = line.discount?.percent || 0
    const charged = round2(menu * (1 - linePct / 100) * (1 - orderPct / 100))
    const net = rate ? round2(charged / (1 + rate)) : charged
    const vat = round2(charged - net)
    return { line, menu, charged, discount: round2(menu - charged), net, vat, rate }
  })
}

function payableSummary(rows = pricedLines()) {
  return rows.reduce((sum, row) => ({
    charged: round2(sum.charged + row.charged),
    discount: round2(sum.discount + row.discount),
    vat: round2(sum.vat + row.vat),
    net: round2(sum.net + row.net),
    rate: row.rate,
  }), { charged: 0, discount: 0, vat: 0, net: 0, rate: vatRate(state.service) })
}

function discountRecords(rows) {
  const records = []
  if (state.orderDiscount) {
    const amount = round2(rows.reduce((sum, row) => {
      const linePct = row.line.discount?.percent || 0
      const afterLine = row.menu * (1 - linePct / 100)
      return sum + (afterLine - row.charged)
    }, 0))
    records.push({ name: state.orderDiscount.name, percent: state.orderDiscount.percent, amountChf: amount, scope: 'order' })
  }
  for (const row of rows) {
    if (!row.line.discount) continue
    records.push({
      name: row.line.discount.name,
      percent: row.line.discount.percent,
      amountChf: round2(row.menu * row.line.discount.percent / 100),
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
  const reveal = revealLineId
  revealLineId = null
  app.innerHTML = state.unlocked ? shell() : pinScreen()
  const items = document.querySelector('.items')
  if (items) items.scrollTop = scroll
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
        <button type="button" class="nav" data-view="open" aria-pressed="${state.view === 'open'}">${esc(t('open'))}</button>
        <button type="button" class="nav" data-view="today" aria-pressed="${state.view === 'today'}">${esc(t('today'))}</button>
        <button type="button" class="nav" data-lock>${esc(t('lock'))}</button>
      </div>
    </header>
    <div class="stage ${state.view === 'order' ? 'order' : ''} ${state.view === 'order' && wide ? 'wide' : ''}">
      ${stageBody(wide)}
      ${state.view === 'order' && state.detailsOpen ? detailsSheet() : ''}
      ${state.view === 'order' && state.lineEdit ? lineSheet() : ''}
    </div>
    ${state.sizeFor ? sizeSheet() : ''}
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
  return [lineSize(line), line.discount?.name, state.orderDiscount?.name, (line.note || '').trim()].filter(Boolean).join(' · ')
}

function detailsSummary() {
  const bits = []
  if (state.service === 'takeout' || state.service === 'delivery') {
    if (state.pickup && state.pickup !== 'asap') bits.push(t(state.pickup))
    if (state.customer.trim()) bits.push(state.customer.trim())
  }
  if (state.orderDiscount) bits.push(state.orderDiscount.name)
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
    priced.discount > 0 ? `${t('discounts')} ${money(priced.discount)}` : '',
  ].filter(Boolean).join(' · ')
  return `<header>
      <div class="modes service">${services}</div>
      <button type="button" class="details-chip" data-details>${esc(detailsSummary())}</button>
    </header>
    <div class="lines">${lines || `<div class="empty">${esc(t('empty'))}</div>`}</div>
    <div class="foot">
      ${wide ? '' : `<button type="button" class="wide-btn ghost" data-cart style="background:#faf3e2;color:#1a1410">${state.cartOpen ? esc(t('menu')) : esc(t('cart'))}</button>`}
      <div><div class="total">${money(priced.charged)}</div>${meta ? `<div class="vat-line">${esc(meta)}</div>` : ''}</div>
      <button type="button" class="save" data-save ${state.lines.length && state.service ? '' : 'disabled'}>${esc(t('save'))}</button>
    </div>`
}

function detailsSheet() {
  const away = state.service === 'takeout' || state.service === 'delivery'
  const presets = PRESETS.map(preset => `<button type="button" data-order-off="${preset.percent}" aria-pressed="${state.orderDiscount?.percent === preset.percent}">${esc(preset.name)}</button>`).join('')
  const when = PICKUP.map(id => `<button type="button" data-pickup="${id}" aria-pressed="${state.pickup === id}">${esc(t(id))}</button>`).join('')
  const awayFields = away ? `<div class="when">${when}</div><input data-customer placeholder="${esc(t('customer'))}" value="${esc(state.customer)}" />` : ''
  return `<div class="sheet" data-sheet="details">
    <div class="sheet-card">
      <div class="sheet-head"><h2>${esc(t('orderDetails'))}</h2><button type="button" data-close-details>${esc(t('close'))}</button></div>
      <div class="modes presets">${presets}</div>
      ${awayFields}
      <textarea data-note placeholder="${esc(t('note'))}" rows="2">${esc(state.note)}</textarea>
    </div>
  </div>`
}

function lineSheet() {
  const line = state.lines.find(item => item.id === state.lineEdit)
  if (!line) return ''
  const presets = PRESETS.map(preset => `<button type="button" data-line-off="${esc(line.id)}" data-percent="${preset.percent}" aria-pressed="${line.discount?.percent === preset.percent}">${esc(preset.name)}</button>`).join('')
  return `<div class="sheet" data-sheet="line">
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
  const list = rows.map(row => `<div class="pay-line"><div><b>${esc(row.line.name)}</b><div>${esc(lineExtra(row.line))} · × ${row.line.qty}</div></div><b>${money(row.charged)}</b></div>`).join('')
  const total = money(payableSummary(rows).charged)
  const buttons = METHODS.map(method => `<button type="button" class="pay-${method}" data-pay="${method}">${esc(t(method))}</button>`).join('')
  return payScreen(`<div class="hint">${esc(t('save'))}</div><div class="pay-lines">${list}</div><div class="sum">${total}</div><div class="pay-methods">${buttons}</div>`)
}

function cashView() {
  const total = payableSummary().charged
  const notes = cashNotes(total).map(note => `<button type="button" data-cash="${note}" aria-pressed="${state.tender === note}">${money(note)}</button>`).join('')
  const change = state.tender ? Math.round((state.tender - total) * 100) / 100 : null
  const changeText = change == null ? '' : change <= 0 ? t('noChange') : `${t('changeDue')} ${money(change)}`
  return payScreen(`<button type="button" class="wide-btn ghost" data-view="charge">${esc(t('back'))}</button><div class="sum">${money(total)}</div><div class="pay-methods">${notes}</div><div class="hint">${esc(changeText)}</div><button type="button" class="save" data-cash-continue ${state.tender ? '' : 'disabled'}>${esc(t('confirm'))}</button>`)
}

function payConfirmView() {
  const correcting = state.reasonFor === 'change'
  const order = state.orders.find(item => item.id === state.openId)
  const total = correcting ? order?.total || 0 : payableSummary().charged
  const heading = `${methodLabel(state.payMethod).toUpperCase()}, ${money(total)}`
  const sumup = !correcting && state.payMethod === 'card' ? `<div class="hint">${esc(t('sumupEnter'))} ${money(total)} ${esc(t('sumupNow'))}</div>` : ''
  const cashChange = !correcting && state.payMethod === 'cash' ? `<div class="hint">${state.tender - total > 0 ? `${esc(t('changeDue'))} ${money(state.tender - total)}` : esc(t('noChange'))}</div>` : ''
  const compare = correcting ? `<div class="hint">${esc(t('oldMethod'))}: ${esc(methodLabel(currentMethod(order)))}</div><div class="hint">${esc(t('newMethod'))}: ${esc(methodLabel(state.payMethod))}</div><div class="hint">${money(total)}</div>` : ''
  return payScreen(`<button type="button" class="wide-btn ghost" data-back-pay>${esc(t('back'))}</button><div class="sum">${esc(heading)}</div>${sumup}${cashChange}${compare}<button type="button" class="save" data-pay-confirm>${esc(t('confirm'))}</button>`)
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
  const open = state.orders.filter(o => o.status === 'open').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const rows = open.map(o => `<button type="button" class="order-row" data-open="${esc(o.id)}">
    <span>${esc(t('nr'))} ${o.seq}${channelLabel(o) ? ` · ${esc(channelLabel(o))}` : ''} · ${zurichTime(o.createdAt)}</span>
    <span>${money(o.total)}</span>
  </button>`).join('')
  return `<div class="list-view"><h2>${esc(t('openOrders'))}</h2>${rows || `<p>${esc(t('noneOpen'))}</p>`}</div>`
}

function detailView() {
  const o = state.orders.find(x => x.id === state.openId)
  if (!o) return `<div class="detail"><p>${esc(t('notFound'))}</p></div>`
  const lines = o.lines.map(l => `<div class="line"><div><div class="who">${esc(l.name)}</div><div class="sz">${esc(lineSize(l) ? lineSize(l) + ' × ' : '× ')}${l.qty}${l.discount ? ` · ${esc(l.discount.name)}` : ''}</div></div><strong>${money(l.chargedChf != null ? l.chargedChf : l.unit * l.qty)}</strong></div>`).join('')
  return `<div class="detail">
    <button type="button" class="wide-btn ghost" data-view="open">${esc(t('back'))}</button>
    <div class="hint">${esc(t('nr'))} ${o.seq} · ${esc(o.day)} ${zurichTime(o.createdAt)}${channelLabel(o) ? ` · ${esc(channelLabel(o))}` : ''}</div>
    <div class="hint">${esc(t('sumup'))}</div>
    <div class="sum">${money(o.total)}</div>
    ${o.customer ? `<div>${esc(o.customer)}</div>` : ''}
    ${o.note ? `<div>${esc(t('notePrefix'))}: ${esc(o.note)}</div>` : ''}
    <div class="hint">${esc(t('pickup'))}: ${esc(t(o.pickup) || o.pickup)}</div>
    <div class="lines">${lines}</div>
    <div class="actions">
      ${o.status === 'open' ? `<button type="button" class="wide-btn" data-paid="${esc(o.id)}">${esc(t('paid'))}</button>` : ''}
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
    </div>
    ${rows}
    <div class="actions">
      <button type="button" class="wide-btn" data-csv>${esc(t('csv'))}</button>
    </div>
  </div>`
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
    render()
  }))
  app.querySelector('[data-lock]')?.addEventListener('click', () => {
    setSession('')
    state.unlocked = false
    state.pin = ''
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
    const pos = e.target.selectionStart
    render()
    const input = app.querySelector('[data-search]')
    if (input) { input.focus(); input.setSelectionRange(pos, pos) }
  })
  app.querySelectorAll('[data-pickup]').forEach(btn => btn.addEventListener('click', () => { state.pickup = btn.dataset.pickup; render() }))
  app.querySelector('[data-customer]')?.addEventListener('input', (e) => { state.customer = e.target.value })
  app.querySelector('[data-note]')?.addEventListener('input', (e) => { state.note = e.target.value })
  app.querySelector('[data-cart]')?.addEventListener('click', () => { state.cartOpen = !state.cartOpen; render() })
  app.querySelector('[data-save]')?.addEventListener('click', beginCharge)
  app.querySelectorAll('[data-pay]').forEach(btn => btn.addEventListener('click', () => {
    state.payMethod = btn.dataset.pay
    state.reasonFor = ''
    if (state.payMethod === 'cash') { state.tender = 0; state.view = 'cash' }
    else { state.tender = totalOf(state.lines); state.view = 'payconfirm' }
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
  app.querySelector('[data-back-pay]')?.addEventListener('click', () => {
    state.view = state.reasonFor === 'change' && state.view === 'payconfirm' ? 'reason' : state.view === 'reason' ? 'paychange' : state.payMethod === 'cash' ? 'cash' : 'charge'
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
      if (line.vatRate == null) continue
      const key = Math.abs(line.vatRate - 0.081) < 0.0001 ? '0.081' : '0.026'
      split[key] = round2((split[key] || 0) + (line.vatChf || 0))
    }
  }
  return split
}

function finishCharge() {
  if (!state.service) return
  const rows = pricedLines()
  const summary = payableSummary(rows)
  const total = summary.charged
  const tender = state.payMethod === 'cash' ? state.tender : total
  const day = zurichDay()
  const order = {
    id: crypto.randomUUID(),
    day,
    seq: nextSeq(state.orders, day),
    createdAt: new Date().toISOString(),
    paidAt: new Date().toISOString(),
    type: '',
    status: 'paid',
    paymentMethod: state.payMethod,
    service: state.service,
    tender,
    changeDue: Math.round((tender - total) * 100) / 100,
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
  state.orders.unshift(order)
  saveOrders(state.orders)
  state.lines = []
  state.customer = ''
  state.note = ''
  state.pickup = 'asap'
  state.orderDiscount = null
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
  flushQueue().then(paintSync).catch(paintSync)
  state.view = 'today'
  render()
}

function applyStatus(status) {
  const order = state.orders.find(item => item.id === state.openId)
  if (!order || !state.reason || (state.reason === 'other' && !state.reasonNote.trim())) return
  order.status = status
  if (status === 'cancelled') order.cancelledAt = new Date().toISOString()
  const row = {
    at: new Date().toISOString(),
    oldMethod: currentMethod(order),
    newMethod: status,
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
  rememberSync(order)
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
  const csv = ['order_id,order_no,created_at,date,time,type,customer,pickup_time,note,status,paid_at,cancelled_at,order_total_chf,line_no,section,item,size,qty,unit_price_chf,line_total_chf,service,discount_chf,charged_chf,vat_rate,vat_chf,net_chf']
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
      ].map(csvEscape).join(','))
    })
  }
  const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8' })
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
