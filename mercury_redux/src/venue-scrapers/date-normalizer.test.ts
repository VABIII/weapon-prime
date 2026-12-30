import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DateNormalizer } from './date-normalizer';

describe('DateNormalizer date ranges', () => {
  it('detects venue-style range strings', () => {
    assert.equal(DateNormalizer.isDateRangeString('February 3–4'), true);
    assert.equal(DateNormalizer.isDateRangeString('March 12-14'), true);
    assert.equal(DateNormalizer.isDateRangeString('April 29–May 3'), true);
    assert.equal(DateNormalizer.isDateRangeString('October 16, 2026'), false);
  });

  it('expands same-month ranges to one normalized date per day', () => {
    assert.equal(DateNormalizer.expandEventDates('February 3–4').length, 2);
    assert.equal(DateNormalizer.expandEventDates('February 19–21').length, 3);
    assert.equal(DateNormalizer.expandEventDates('April 6–11').length, 6);
    assert.equal(DateNormalizer.expandEventDates('March 12-14').length, 3);
  });

  it('expands cross-month ranges', () => {
    assert.equal(DateNormalizer.expandEventDates('April 29–May 3').length, 5);
  });

  it('returns normalized Month Day, Year for each expanded day', () => {
    const days = DateNormalizer.expandEventDates('February 3–4');
    for (const d of days) {
      assert.match(d, /^February \d+, \d{4}$/);
    }
  });

  it('leaves range strings unchanged in normalizeDate (no warn path)', () => {
    const raw = 'February 3–4';
    assert.equal(DateNormalizer.normalizeDate(raw), raw);
  });

  it('still normalizes single dates', () => {
    const out = DateNormalizer.normalizeDate('October 16, 2025');
    assert.equal(out, 'October 16, 2025');
  });
});