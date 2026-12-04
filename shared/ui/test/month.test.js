import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMonthKey, isMonthKey, shiftMonthKey } from '../src/month.js'

test('isMonthKey accepts only YYYY-MM with month 01-12', () => {
  for (const ok of ['2025-01', '2026-12', '0999-05']) assert.equal(isMonthKey(ok), true, ok)
  for (const bad of ['2025-13', '2025-00', '2025-1', '2025-1a', '25-12', '2025-12-01', '', 'abc', null, undefined, 202512]) {
    assert.equal(isMonthKey(bad), false, String(bad))
  }
})

test('formatMonthKey spells out the month', () => {
  assert.equal(formatMonthKey('2025-12'), 'December 2025')
  assert.equal(formatMonthKey('2026-01'), 'January 2026')
})

test('shiftMonthKey moves across years and clamps to the range', () => {
  const [min, max] = ['2025-05', '2026-12']
  assert.equal(shiftMonthKey('2025-12', 1, min, max), '2026-01')
  assert.equal(shiftMonthKey('2026-01', -1, min, max), '2025-12')
  assert.equal(shiftMonthKey('2026-01', 12, min, max), '2026-12')
  assert.equal(shiftMonthKey('2025-06', -12, min, max), '2025-05')
  assert.equal(shiftMonthKey('2026-11', 3, min, max), '2026-12')
})
