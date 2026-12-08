// Clearing the open ticket. Saved orders, the sheet and Offen are untouched.

export const CLEAR_LABEL = 'Leeren / Clear'
export const CLEAR_ASK = 'Bestellung leeren? / Clear order?'
export const CLEAR_CANCEL = 'Abbrechen / Cancel'
export const CLEAR_YES = 'Leeren / Clear'
export const PARK_LABEL = 'Parken / Park'
export const PARK_ASK = 'Aus Offen löschen oder zurücklegen? / Delete from Open or put back?'
export const PARK_DELETE = 'Löschen / Delete'
export const PARK_BACK = 'Zurücklegen / Put back'
export const RESUME_LABEL = 'Weiter / Resume'

export function needsClearConfirm(lines) {
  return Array.isArray(lines) && lines.length > 0
}

export function canPark(lines) {
  return Array.isArray(lines) && lines.length > 0
}

export function waitingCount(orders, activeId = '') {
  return (orders || []).filter(order => order.status === 'open' && order.id !== activeId).length
}

export function chargeIdentity(existing) {
  if (!existing || existing.status !== 'open') return null
  return { id: existing.id, day: existing.day, seq: existing.seq, createdAt: existing.createdAt }
}

export function storeCharged(orders, parkId, paid) {
  const list = orders || []
  const index = list.findIndex(order => order.id === parkId && order.status === 'open')
  if (index < 0) return [paid, ...list]
  const kept = chargeIdentity(list[index])
  const next = list.slice()
  next[index] = { ...paid, ...kept, status: 'paid' }
  return next
}

export function freshTicket() {
  return {
    lines: [],
    orderDiscount: null,
    orderFixed: '',
    note: '',
    customer: '',
    pickup: 'asap',
    service: '',
    detailsOpen: false,
    lineEdit: null,
    clearAsk: false,
  }
}
