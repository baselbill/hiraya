import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sourceField } from './source.js'

test('new orders send no source', () => {
  assert.equal(sourceField(''), '')
  assert.equal(sourceField(undefined), '')
  assert.equal(sourceField(null), '')
})

test('saved walk-in and phone orders keep their source', () => {
  assert.equal(sourceField('phone'), 'phone')
  assert.equal(sourceField('walkin'), 'walk-in')
  assert.equal(sourceField('walk-in'), 'walk-in')
})
