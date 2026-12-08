// The on-screen keyboard fires resize and visualViewport events.
// Rebuilding the till or resizing the page in that moment blurs the field
// and the keyboard closes. Only refit once typing has finished, and only
// rebuild when the wide/narrow layout actually changes.

export function viewportChange({ editing, wide, wasWide }) {
  if (editing) return { fit: false, render: false }
  return { fit: true, render: wide !== wasWide }
}
