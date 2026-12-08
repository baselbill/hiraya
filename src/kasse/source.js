// Older till orders stored a source of walk-in or phone.
// New orders leave it blank. The sheet still accepts the old values.

export function sourceField(type) {
  if (type === 'phone') return 'phone'
  if (type === 'walkin' || type === 'walk-in') return 'walk-in'
  return ''
}
