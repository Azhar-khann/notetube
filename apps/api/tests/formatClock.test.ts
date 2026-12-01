import { describe, expect, it } from 'vitest';
import { formatClock } from '../shared/utils/formatClock';

describe('formatClock', () => {
  it('shows minutes and seconds under an hour', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(345)).toBe('5:45');
    expect(formatClock(3599.9)).toBe('59:59');
  });

  it('shows hours from an hour up, never minutes past 59', () => {
    expect(formatClock(3600)).toBe('1:00:00');
    expect(formatClock(15639)).toBe('4:20:39'); // the 4-hour SQL course, not "260:39"
  });
});
