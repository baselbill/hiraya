import { test } from 'node:test'
import assert from 'node:assert/strict'
import { viewportChange } from './viewport.js'

test('a text field keeps the page still while the keyboard is open', () => {
  assert.deepEqual(viewportChange({ editing: true, wide: true, wasWide: true }), { fit: false, render: false })
  assert.deepEqual(viewportChange({ editing: true, wide: false, wasWide: true }), { fit: false, render: false })
})

test('closing the keyboard fits the screen without rebuilding the till', () => {
  assert.deepEqual(viewportChange({ editing: false, wide: true, wasWide: true }), { fit: true, render: false })
})

test('turning the tablet rebuilds only when the layout class changes', () => {
  assert.deepEqual(viewportChange({ editing: false, wide: false, wasWide: true }), { fit: true, render: true })
  assert.deepEqual(viewportChange({ editing: false, wide: true, wasWide: false }), { fit: true, render: true })
})
