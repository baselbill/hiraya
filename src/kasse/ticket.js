// Clearing the open ticket. Saved orders, the sheet and Offen are untouched.

export const CLEAR_LABEL = 'Leeren / Clear'
export const CLEAR_ASK = 'Bestellung leeren? / Clear order?'
export const CLEAR_CANCEL = 'Abbrechen / Cancel'
export const CLEAR_YES = 'Leeren / Clear'

export function needsClearConfirm(lines) {
  return Array.isArray(lines) && lines.length > 0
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
