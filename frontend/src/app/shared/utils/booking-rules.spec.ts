import { User } from '../../core/models/auth.models';
import { Event } from '../../core/models/event.models';
import { getBookState } from './booking-rules';

describe('getBookState', () => {
  const now = new Date('2027-06-01T12:00:00Z');
  const user: User = { id: 1, name: 'Alice', email: 'a@b.com', role: 'USER' };
  const admin: User = { id: 2, name: 'Admin', email: 'admin@b.com', role: 'ADMIN' };

  const baseEvent: Event = {
    id: 1,
    eventCode: 'EVT-1',
    name: 'Concert',
    venue: 'Arena',
    category: 'CONCERT',
    dateTime: '2027-06-05T18:00:00',
    ticketPrice: 500,
    seatsAvailable: 10,
  };

  it('returns started when eventDateTime <= now even if sold out', () => {
    const pastSoldOut = { ...baseEvent, dateTime: '2027-06-01T12:00:00', seatsAvailable: 0 };
    expect(getBookState(pastSoldOut, now, user)).toEqual({ canBook: false, reason: 'started' });
  });

  it('returns sold-out when seatsAvailable is 0', () => {
    const soldOut = { ...baseEvent, seatsAvailable: 0 };
    expect(getBookState(soldOut, now, user)).toEqual({ canBook: false, reason: 'sold-out' });
  });

  it('returns login-required when user is null', () => {
    expect(getBookState(baseEvent, now, null)).toEqual({
      canBook: false,
      reason: 'login-required',
    });
  });

  it('returns bookable for USER and ADMIN on future event with seats', () => {
    expect(getBookState(baseEvent, now, user)).toEqual({ canBook: true, reason: null });
    expect(getBookState(baseEvent, now, admin)).toEqual({ canBook: true, reason: null });
  });
});
