import test from 'node:test';
import assert from 'node:assert/strict';
import { moscowToday, normalizePhone, validPreferredDate } from './validation.js';

test('normalizes Russian phone numbers with either 7 or 8 prefix', () => {
  assert.equal(normalizePhone('+7 (999) 123-45-67'), '+79991234567');
  assert.equal(normalizePhone('8 (999) 123-45-67'), '+79991234567');
  assert.equal(normalizePhone('999 123-45-67'), null);
  assert.equal(normalizePhone('+7 999 123 45 6'), null);
});

test('accepts an empty date and valid dates on or after Moscow today', () => {
  const today = moscowToday(new Date('2026-12-27T00:00:00.000Z'));
  assert.equal(validPreferredDate('', today), true);
  assert.equal(validPreferredDate(today, today), true);
  assert.equal(validPreferredDate('2026-02-30', today), false);
  assert.equal(validPreferredDate('2026-12-26', '2026-12-27'), false);
  assert.equal(validPreferredDate('27.12.2026', today), false);
});
