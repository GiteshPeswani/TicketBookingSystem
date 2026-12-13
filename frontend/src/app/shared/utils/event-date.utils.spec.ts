import { formatEventDate, hasStarted, isSoldOut } from './event-date.utils';

describe('event-date utils', () => {
  it('treats UTC string without Z as UTC and formats in fixed time zone', () => {
    const formatted = formatEventDate('2027-06-15T18:30:00', 'UTC');
    expect(formatted).toContain('2027');
    expect(formatted).toContain('18:30');
  });

  it('hasStarted treats exact now boundary as started', () => {
    const now = new Date('2027-06-15T18:30:00Z');
    expect(hasStarted('2027-06-15T18:30:00', now)).toBeTrue();
    expect(hasStarted('2027-06-15T18:29:59', now)).toBeTrue();
    expect(hasStarted('2027-06-15T18:30:01', now)).toBeFalse();
  });

  it('isSoldOut returns true when seatsAvailable is 0 or less', () => {
    expect(isSoldOut({ seatsAvailable: 0 })).toBeTrue();
    expect(isSoldOut({ seatsAvailable: 1 })).toBeFalse();
  });
});
