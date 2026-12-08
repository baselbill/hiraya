// Where Back goes during a charge. Leaving the first screen returns to the
// open ticket and does not save or sync. Later screens step back one screen.

export function payBackView({ view, payMethod = '', reasonFor = '' } = {}) {
  if (view === 'cash') return 'charge'
  if (view === 'reason') return reasonFor === 'change' ? 'paychange' : 'charge'
  if (view === 'payconfirm') {
    if (reasonFor === 'change') return 'reason'
    return payMethod === 'cash' ? 'cash' : 'charge'
  }
  return 'order'
}

export function leaveChargeFields() {
  return { view: 'order', payMethod: '', tender: 0, reason: '', reasonNote: '', reasonFor: '' }
}
