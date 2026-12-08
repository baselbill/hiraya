// Swiss 5-rappen rounding for cash only. Card and TWINT stay on the exact bill.

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export const ROUNDING_LABEL = 'Rundung / Rounding'

export function roundCash(amount) {
  const cents = Math.round((Number(amount) || 0) * 100)
  if (cents <= 0) return { exact: round2(cents / 100), due: 0, rounding: 0 }
  const remainder = cents % 5
  const delta = remainder === 0 ? 0 : remainder <= 2 ? -remainder : 5 - remainder
  return { exact: cents / 100, due: (cents + delta) / 100, rounding: delta / 100 }
}

export function amountDue(total, method) {
  if (method === 'cash') return roundCash(total)
  const exact = round2(total)
  return { exact, due: exact, rounding: 0 }
}

export function roundingText(delta) {
  const n = round2(delta)
  if (!n) return ''
  const sign = n < 0 ? '-' : '+'
  return `${ROUNDING_LABEL}  ${sign}${Math.abs(n).toFixed(2)}`
}

export function changeFrom(tender, due) {
  return round2(Number(tender) - Number(due))
}

export function amountToRefund(order, method) {
  const exact = round2(order?.total)
  if (method === 'cash' && order?.cashPaid != null && order.cashPaid !== '') return round2(order.cashPaid)
  return exact
}
