import { describe, expect, it } from 'vitest';
import {
  calculateDurationHours,
  estimatePrice,
  formatCurrency,
  formatDuration,
  formatTime12h,
  slotsOverlap,
} from '../utils/formatters';

describe('formatters & booking math', () => {
  it('detects overlapping slots matching backend interval logic', () => {
    expect(slotsOverlap('09:00', '11:00', '10:00', '12:00')).toBe(true);
    expect(slotsOverlap('09:00', '11:00', '11:00', '13:00')).toBe(false);
    expect(slotsOverlap('13:00', '15:00', '09:00', '11:00')).toBe(false);
    expect(slotsOverlap('09:00', '14:00', '10:00', '12:00')).toBe(true);
  });

  it('calculates duration and price rounded to nearest integer', () => {
    expect(calculateDurationHours('09:00', '11:30')).toBe(2.5);
    expect(formatDuration('09:00', '11:30')).toBe('2 hrs 30 min');
    expect(estimatePrice('09:00', '11:30', 3000)).toBe(7500);
    expect(estimatePrice('11:00', '09:00', 3000)).toBe(0);
  });

  it('formats 24h strings to readable 12h clock labels', () => {
    expect(formatTime12h('09:30')).toBe('9:30 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('17:45')).toBe('5:45 PM');
    expect(formatTime12h('00:15')).toBe('12:15 AM');
  });

  it('formats INR currency without decimals', () => {
    expect(formatCurrency(3500)).toContain('3,500');
  });
});
