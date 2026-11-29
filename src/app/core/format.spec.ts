import { addDays, isoDate, label, money } from './format';

describe('format helpers', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-11-29', 3)).toBe('2026-12-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('formats dates as yyyy-mm-dd', () => {
    expect(isoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('formats rupees', () => {
    expect(money(2800)).toContain('2,800.00');
    expect(money(null)).toContain('0');
  });

  it('turns enum values into readable labels', () => {
    expect(label('PENDING_PAYMENT')).toBe('Pending payment');
    expect(label('UPI')).toBe('UPI');
    expect(label('NET_BANKING')).toBe('Net banking');
    expect(label(null)).toBe('');
  });
});
